import { buildCanopy } from './vessel-canopy.js'
import { buildEngines } from './vessel-engines.js'
import { buildSpine, interceptorWings } from './vessel-airframe.js'
import { buildWings } from './vessel-wings.js'
import { vesselFinishes } from './vessel-finishes.js'

// Preserve the original span and physical anchor points for all contrails.
const tips = {
    interceptor: [2.92, -.13, 1.62],
    glider: [4.12, -.02, 1.18],
    dart: [2.18, 0, .56]
}

// Group parts by finish in their nearest moving frame. Keep singleton meshes
// (e.g. an actuator or the nozzle leaves) addressable for animation.
function assemble(T, parent, solids, cutaways) {
    const batches = new Map()
    for (const part of parent.children) {
        if (part.isGroup) assemble(T, part, solids, cutaways)
        if (!solids.has(part.material)) continue
        if (!batches.has(part.material)) batches.set(part.material, [])
        batches.get(part.material).push(part)
    }
    for (const [material, parts] of batches) {
        const count = parts.reduce((sum, p) => sum + p.geometry.attributes.position.count, 0)
        const shade = new T.BufferAttribute(new Float32Array(count).fill(1), 1)
        if (parts.length === 1) {
            parts[0].geometry.setAttribute('vesselAO', shade)
            continue
        }
        const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3)
        const indices = []
        // Store exterior-only triangles last. Changing camera just shortens
        // an index range, with no extra material, pass or vertex upload.
        parts.sort((a, b) => Number(!!a.userData.exteriorOnly) - Number(!!b.userData.exteriorOnly))
        let offset = 0, interiorCount = null
        for (const mesh of parts) {
            if (mesh.userData.exteriorOnly) interiorCount ??= indices.length
            mesh.updateMatrix()
            const g = mesh.geometry
            g.applyMatrix4(mesh.matrix)
            positions.set(g.attributes.position.array, offset * 3)
            normals.set(g.attributes.normal.array, offset * 3)
            const num = g.index ? g.index.count : g.attributes.position.count
            for (let i = 0; i < num; i++) indices.push(offset + (g.index ? g.index.array[i] : i))
            offset += g.attributes.position.count
            parent.remove(mesh)
            g.dispose()
        }
        const geometry = new T.BufferGeometry()
        geometry.setIndex(indices)
        geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
        geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
        geometry.setAttribute('vesselAO', shade)
        if (interiorCount !== null) cutaways.push({ geometry, interiorCount })
        parent.add(new T.Mesh(geometry, material))
    }
}

// Approximate accessibility to the sky using opposing depth samples along
// a spherical spiral. Only static parts are baked, once during assembly.
// Recessed seams and the engine beds stay shaded as the light direction turns.
function bakeOcclusion(ship) {
    const surfaces = ship.children.filter(p => p.geometry?.attributes.vesselAO)
    const low = new Float32Array(96 * 96), high = new Float32Array(low.length)
    const samples = 12
    for (let n = 0; n < samples; n++) {
        const phi = n * 2.39996323
        const c = Math.cos(phi), s = Math.sin(phi)
        const h = (n + .5) / samples, r = Math.sqrt(1 - h * h)
        low.fill(Infinity)
        high.fill(-Infinity)
        for (let pass = 0; pass < 2; pass++) {
            for (const mesh of surfaces) {
                const attr = mesh.geometry.attributes
                const p = attr.position.array, shade = attr.vesselAO.array
                for (let i = 0, j = 0; i < p.length; i += 3, j++) {
                    const x = p[i], y = p[i + 1], z = p[i + 2]
                    const k = c*x + s*z
                    const u = Math.floor(48 + 9 * (s*x - c*z))
                    const v = Math.floor(48 + 9 * (h*k - r*y))
                    const cell = 96 * v + u, d = r*k + h*y
                    if (pass === 0) {
                        low[cell] = Math.min(low[cell], d)
                        high[cell] = Math.max(high[cell], d)
                    } else {
                        const enclosure = Math.min(high[cell] - d, d - low[cell])
                        shade[j] -= Math.min(1, Math.max(0, (enclosure - .035) * 15)) * .65 / samples
                    }
                }
            }
        }
    }
}

export function buildVessel(T, id) {
    const ship = new T.Group()
    ship.name = id
    const { mats, finish, illuminate } = vesselFinishes(T, id)
    buildSpine(T, ship, id, mats)
    const canopy = buildCanopy(T, ship, id, mats)
    const engines = buildEngines(T, ship, id, mats)
    const wings = id === 'interceptor' ? interceptorWings(T, ship, mats) : buildWings(T, ship, id, mats)
    const cutaways = []
    assemble(T, ship, new Set([mats.hull, mats.titanium, mats.brass, mats.black, mats.trim, mats.porcelain, mats.light]), cutaways)
    bakeOcclusion(ship)
    let inside = false
    ship.userData.setInterior = on => {
        if (inside === on) return
        inside = on
        for (const { geometry, interiorCount } of cutaways) {
            geometry.setDrawRange(0, on ? interiorCount : Infinity)
        }
    }
    const [x, y, z] = tips[id]
    const anchors = [[-x, y, z], [x, y, z]]
    const lamps = anchors.map(([x, y, z], i) => {
        const lamp = new T.Mesh(new T.SphereGeometry(.052, 10, 6), new T.MeshBasicMaterial({ color: i ? 0x7af0ff : 0xff7a5c }))
        lamp.position.set(x, y, z)
        ship.add(lamp)
        return lamp
    })
    ship.userData.hullId = id
    ship.userData.trim = mats.trim
    ship.userData.wingtips = anchors
    ship.userData.applyTrim = skin => {
        if (!skin) return
        finish(skin)
        lamps[0].material.color.setHex(skin.trailL ?? 0xff7a5c)
        lamps[1].material.color.setHex(skin.trailR ?? 0x7af0ff)
    }
    const state = { power: 0, flare: 0, time: 0, dt: 0, pitch: 0, roll: 0, reducedMotion: false, region: 'orbit' }
    ship.userData.thrust = (power, time, flare = 0, { reducedMotion = false, region = 'orbit', pitch = 0 } = {}) => {
        const dt = T.MathUtils.clamp(time - state.time, 0, .075)
        const motion = reducedMotion ? .26 : 1
        state.roll = T.MathUtils.damp(state.roll, T.MathUtils.clamp(ship.rotation.z * 1.6, -1, 1) * motion, 12, dt)
        state.pitch = T.MathUtils.damp(state.pitch, pitch * motion, 12, dt)
        state.power = T.MathUtils.clamp(power, 0, 1.8)
        state.flare = T.MathUtils.clamp(flare, 0, 1.5)
        state.reducedMotion = reducedMotion
        state.region = region
        state.time = time
        state.dt = dt
        wings(state)
        engines(state)
        canopy(state)
        illuminate(state)
        const pulse = reducedMotion ? .9 : .88 + .24 * Math.sin(time * 4.5)
        for (const lamp of lamps) lamp.scale.setScalar(pulse)
    }
    ship.userData.thrust(0, 0)
    return ship
}
