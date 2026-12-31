// First Radical Tier-2 Visual Region Commission: THE PORCELAIN EXPANSE
// Warm Bone (#F1EEE7) / Ink (#11110F) / Stone (#96958C) / Signal (#C7DA58) architectural gallery world.
// Designed for WebGPU + WebGL2 TSL parity with < 55 active draw calls including the vessel
// and zero idle draw calls while in Meridian Frontier (porcelainWorldGroup.visible = false).
import {
    Fn,
    abs,
    cameraPosition,
    clamp,
    cos,
    dot,
    exp,
    float,
    length,
    max,
    mix,
    normalWorld,
    positionLocal,
    positionWorld,
    pow,
    sin,
    smoothstep,
    time as tslTime,
    uniform,
    vec2,
    vec3,
    vec4
} from 'three/tsl'
import { mineralWash, resonanceWave } from './realm-materials.js'

function mergeGeometries(T, geos) {
    const parts = []
    let totalVerts = 0
    let hasUv = true
    for (const raw of geos) {
        const g = raw.index ? raw.toNonIndexed() : raw
        const pos = g.getAttribute('position')
        if (!pos) continue
        if (!g.getAttribute('normal')) g.computeVertexNormals()
        if (!g.getAttribute('uv')) hasUv = false
        totalVerts += pos.count
        parts.push(g)
    }
    const positions = new Float32Array(totalVerts * 3)
    const normals = new Float32Array(totalVerts * 3)
    const uvs = hasUv ? new Float32Array(totalVerts * 2) : null
    let vOff = 0
    for (const g of parts) {
        const pos = g.getAttribute('position')
        const norm = g.getAttribute('normal')
        positions.set(pos.array, vOff * 3)
        normals.set(norm.array, vOff * 3)
        if (uvs) uvs.set(g.getAttribute('uv').array, vOff * 2)
        vOff += pos.count
        g.dispose()
    }
    const merged = new T.BufferGeometry()
    merged.setAttribute('position', new T.BufferAttribute(positions, 3))
    merged.setAttribute('normal', new T.BufferAttribute(normals, 3))
    if (uvs) merged.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    return merged
}

// ===========================================================================
// MERIDIAN FRONTIER THRESHOLD ARCH (3 draw calls inside meridianWorldGroup)
// Unmistakable Ivory Aperture Gateway beckoning into The Porcelain Expanse
// ===========================================================================
export function createThresholdArch(T, parent, { pos, lookAt, brassMat }) {
    const group = new T.Group()
    group.position.copy(pos)
    if (lookAt) group.lookAt(lookAt)
    parent.add(group)

    // 1. Merged Matte Bone-Porcelain Monumental Aperture Gateway (1 draw call)
    const boneMat = new T.MeshStandardMaterial({
        color: 0xf1eee7,
        emissive: 0x302b22,
        emissiveIntensity: 0.34,
        roughness: 0.34,
        metalness: 0.1
    })
    const archParts = []
    for (const side of [-1, 1]) {
        const pier = new T.BoxGeometry(4.8, 44, 5.6)
        pier.translate(side * 16.5, 0, 0)
        archParts.push(pier)

        const innerStep = new T.BoxGeometry(1.6, 38, 6.8)
        innerStep.translate(side * 13.6, 0, 0)
        archParts.push(innerStep)

        const flute = new T.CylinderGeometry(1.1, 1.35, 46, 10)
        flute.translate(side * 19.2, 0, 0)
        archParts.push(flute)
    }
    const lintelTop = new T.BoxGeometry(40, 4.6, 6.4)
    lintelTop.translate(0, 22.8, 0)
    archParts.push(lintelTop)
    const lintelBot = new T.BoxGeometry(36, 3.2, 6.0)
    lintelBot.translate(0, -21.8, 0)
    archParts.push(lintelBot)
    const crownArc = new T.TorusGeometry(16.5, 1.35, 10, 36, Math.PI)
    crownArc.translate(0, 14.5, 0)
    archParts.push(crownArc)
    group.add(new T.Mesh(mergeGeometries(T, archParts), boneMat))

    // 2. Merged Champagne-Brass Aperture Inlay & Crown Plumb (1 draw call)
    const trimParts = []
    for (const side of [-1, 1]) {
        const slit = new T.BoxGeometry(0.45, 36, 7.1)
        slit.translate(side * 12.6, 0, 0)
        trimParts.push(slit)
    }
    const crestRing = new T.TorusGeometry(4.2, 0.24, 8, 32)
    crestRing.translate(0, 28.5, 0)
    trimParts.push(crestRing)
    const plumb = new T.OctahedronGeometry(1.25, 0)
    plumb.scale(0.7, 2.2, 0.7)
    plumb.translate(0, -27.5, 0)
    trimParts.push(plumb)
    group.add(new T.Mesh(mergeGeometries(T, trimParts), brassMat))

    // 3. TSL Sunlit Bone-Porcelain Portal Membrane (1 draw call)
    const veilMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false
    })
    const veilNode = Fn(() => {
        const p = positionLocal.xy
        const nx = p.x.div(12.2)
        const ny = p.y.div(19.5)
        const r = max(float(0.0001), nx.mul(nx).add(ny.mul(ny))).sqrt()
        const ripple = sin(r.mul(10.0).sub(tslTime.mul(2.4))).mul(0.5).add(0.5)
        const strata = sin(p.y.mul(0.55).add(tslTime.mul(0.9))).mul(0.5).add(0.5)
        const bone = vec3(0.955, 0.941, 0.908)
        const champ = vec3(0.89, 0.81, 0.64)
        const sig = vec3(0.78, 0.855, 0.345)
        const col = mix(mix(bone, champ, ripple.mul(0.32)), sig, pow(max(float(0.0001), strata), float(4.0)).mul(0.28))
        const edge = float(1.0).sub(smoothstep(float(0.68), float(1.02), r))
        const rimGlow = smoothstep(float(0.55), float(0.92), r).mul(float(1.0).sub(smoothstep(float(0.92), float(1.06), r)))
        const alpha = clamp(edge.mul(0.72).add(rimGlow.mul(0.65)), float(0.0), float(0.92))
        return vec4(col, alpha)
    })()
    veilMat.colorNode = veilNode.rgb
    veilMat.opacityNode = veilNode.a
    const veil = new T.Mesh(new T.PlaneGeometry(24.5, 39.5, 1, 1), veilMat)
    group.add(veil)

    return {
        group,
        pos: pos.clone(),
        update(dt, time) {
            veil.position.z = Math.sin(time * 1.4) * 0.25
        }
    }
}

// ===========================================================================
// THE PORCELAIN EXPANSE - Complete Tier-2 Commission World
// ===========================================================================
export function createPorcelainExpanse(T, parent, {
    isMobile = false,
    physics = null,
    audio,
    haptics,
    onSparks,
    onToast,
    onArchAwaken,
    onExpanseAwakened
}) {
    const wash = mineralWash(T)
    const wave = resonanceWave(T)
    const uPorcelainAwaken = uniform(0.0)
    let awakenTarget = 0.0
    let awakenCurrent = 0.0
    let fullyAwakened = false

    let seed = 40819
    function rand() {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
    }

    // -----------------------------------------------------------------------
    // 1. TSL Warm Ivory Gallery Sky Dome (1 draw call; follows pilot)
    // -----------------------------------------------------------------------
    const skyGroup = new T.Group()
    parent.add(skyGroup)

    const skyMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false })
    skyMat.colorNode = Fn(() => {
        const d = positionLocal.normalize()
        const t = tslTime.mul(0.014)
        // A low winter sun illuminates the floating gallery from the right.
        // Leeward faces pick up the cooler color of the cloud floor.
        const sun = vec3(0.46, 0.28, -1).normalize()
        const delta = length(d.sub(sun))
        const uv = vec2(d.x.add(d.z.mul(0.64)), d.y.add(d.z.mul(0.2)))
        const dust = wash(uv.mul(vec2(1.4, 2.8)).add(t))
        const cirrus = wash(uv.mul(vec2(2.5, 6.1)).sub(t.mul(0.45)).add(dust.mul(0.24)))
        const mist = smoothstep(float(0.24), float(1.25), dust.add(cirrus).sub(0.18))
        const low = mix(vec3(0.05, 0.097, 0.151), vec3(0.33, 0.415, 0.46), mist)
        const high = mix(vec3(0.085, 0.18, 0.245), vec3(0.62, 0.56, 0.47), mist)
        const zenith = mix(low, high, smoothstep(float(-0.22), float(0.32), d.y))
        const pearl = vec3(1.73, 1.29, 0.76)
        const sky = mix(zenith, pearl, exp(abs(d.y.sub(0.055)).mul(-5.8)))
        const sunHalo = exp(delta.mul(-5)).mul(2)
        const disc = float(1).sub(smoothstep(float(0.062), float(0.064), delta))
        const ribbon = exp(abs(d.y.sub(0.28).add(sin(d.x.mul(4.0).add(t.mul(2.5))).mul(0.08))).mul(-16.0))
        return sky.add(pearl.mul(sunHalo.add(disc.mul(3))))
            .add(pearl.mul(ribbon).mul(uPorcelainAwaken))
    })()
    skyGroup.add(new T.Mesh(new T.SphereGeometry(14000, 40, 28), skyMat))

    // -----------------------------------------------------------------------
    // Shared TSL Matte Bone-Porcelain Ceramic Material (Stone veining + Fresnel + Awaken Filigree)
    // -----------------------------------------------------------------------
    function aerialPerspective(base, wp) {
        const m = smoothstep(float(-150), float(80), wp.y)
        const fog = mix(vec3(0.21, 0.294, 0.352), vec3(1.1, 0.92, 0.68), m)
        return mix(base, fog, smoothstep(float(66), float(535), length(wp.sub(cameraPosition))).mul(0.94))
    }
    const ceramicMat = new T.MeshBasicNodeMaterial({ fog: false })
    ceramicMat.colorNode = Fn(() => {
        const wp = positionWorld
        const n = normalWorld.normalize()
        const vd = cameraPosition.sub(wp).normalize()
        const sun = vec3(0.6, 0.56, -0.52).normalize()
        const incidence = dot(n, sun)
        const grazing = pow(max(float(0.0001), float(1).sub(abs(dot(n, vd)))), float(3.6))
        const striation = wash(wp.xz.add(wp.y.mul(0.6)).mul(0.01))
        const etched = abs(sin(wp.y.mul(0.094).add(wp.z.mul(0.054)).add(wp.x.mul(0.032)).add(striation.mul(1.8))))
        const vein = exp(etched.mul(-20))
        const sunlit = vec3(1.97, 1.56, 1.01)
        const penumbra = mix(vec3(0.031, 0.062, 0.089), vec3(0.49, 0.485, 0.45), n.y.mul(0.48).add(0.48))
        const alabaster = mix(penumbra, sunlit, smoothstep(float(-0.08), float(0.74), incidence))
        // A sequence of diagonal gallery shadows lends the long flutes scale.
        const bay = sin(wp.y.mul(0.057).sub(wp.x.mul(0.048)).add(wp.z.mul(0.016)))
        const shade = mix(float(0.58), float(1), smoothstep(float(-0.77), float(-0.51), bay))
        const glaze = alabaster.mul(shade).mul(striation.mul(0.23).add(0.88)).mul(float(1).sub(vein.mul(0.22)))
        const note = wave.sample(wp).add(vein.mul(uPorcelainAwaken))
        const marble = glaze.add(grazing.mul(0.24)).add(vec3(1.75, 0.83, 0.15).mul(note))
        return aerialPerspective(marble, wp)
    })()

    const inkObsidianMat = new T.MeshStandardMaterial({
        color: 0x11110f,
        metalness: 0.45,
        roughness: 0.38
    })
    const champagneBrassMat = new T.MeshBasicNodeMaterial({ fog: false })
    champagneBrassMat.colorNode = Fn(() => {
        const n = normalWorld.normalize()
        const view = cameraPosition.sub(positionWorld).normalize()
        const ref = n.mul(dot(n, view).mul(2)).sub(view)
        const amber = mix(vec3(0.125, 0.053, 0.021), vec3(0.643, 0.386, 0.151),
            smoothstep(float(-0.6), float(0.38), ref.x.sub(ref.y)))
        const gleam = exp(abs(ref.y.add(0.24)).mul(-13))
        const gilding = amber.add(vec3(1.93, 1.34, 0.72).mul(gleam.add(wave.sample(positionWorld))))
        return aerialPerspective(gilding, positionWorld)
    })()

    const dummy = new T.Object3D()

    // -----------------------------------------------------------------------
    // 2. Colossal Fluted Ivory Monolith Colonnades (2 draws)
    // -----------------------------------------------------------------------
    const colParts = []
    colParts.push(new T.CylinderGeometry(5.8, 7.2, 160, 12))
    const capTop = new T.BoxGeometry(16, 6, 16)
    capTop.translate(0, 82, 0)
    colParts.push(capTop)
    const capMid = new T.CylinderGeometry(8.4, 8.4, 4, 12)
    capMid.translate(0, 22, 0)
    colParts.push(capMid)
    const flutes = isMobile ? 12 : 20
    for (let f = 0; f < flutes; f++) {
        const a = (f / flutes) * Math.PI * 2
        const rib = new T.BoxGeometry(1.45, 154, 0.8)
        rib.translate(6.5, 0, 0)
        rib.rotateY(-a)
        colParts.push(rib)
    }
    colParts.push(new T.CylinderGeometry(7.8, 0.6, 36, 16).translate(0, -98, 0))
    const ferrules = []
    for (const y of [-80, -75, -72, 18, 22, 26, 75, 80]) {
        ferrules.push(new T.CylinderGeometry(8.2, 8.2, y === -80 ? 4 : 1, 20).translate(0, y, 0))
    }
    ferrules.push(new T.OctahedronGeometry(3.6).scale(1, 3.6, 1).translate(0, -115, 0))
    const colonnadeGeo = mergeGeometries(T, colParts)

    const COLONNADE_COUNT = isMobile ? 22 : 30
    const colonnadeMesh = new T.InstancedMesh(colonnadeGeo, ceramicMat, COLONNADE_COUNT)
    const brassColumns = new T.InstancedMesh(mergeGeometries(T, ferrules), champagneBrassMat, COLONNADE_COUNT)
    const colonnadeCoords = [
        // Grand foreground sanctuary avenue flanking arrival sightline (clear central axis toward Arch I)
        [-88, -20, -140, 1.35, 1.55], [88, -16, -140, 1.35, 1.55],
        [-115, 6, -310, 1.5, 1.9], [115, 12, -310, 1.5, 1.9],
        [-155, 22, -510, 1.75, 2.2], [165, 18, -480, 1.65, 2.1],
        [-84, -35, -720, 1.85, 2.4], [110, -25, -760, 1.8, 2.3],
        // Distant monumental horizon colonnade arrays
        [-340, 15, -240, 2.1, 2.5], [340, 25, -260, 2.1, 2.5],
        [-420, -10, -560, 2.4, 2.8], [410, 40, -580, 2.3, 2.7],
        [-290, 45, -860, 2.5, 2.9], [280, 30, -890, 2.5, 2.9],
        [0, 60, -980, 2.8, 3.2], [-480, 65, -40, 2.0, 2.4],
        [460, -20, -60, 2.0, 2.4], [-260, -30, 180, 1.7, 2.1],
        [270, -24, 190, 1.7, 2.1], [-180, 95, -360, 1.4, 1.6],
        [240, 90, -220, 1.4, 1.6], [-108, -72, -415, 1.85, 1.4]
    ]
    for (let i = 0; i < COLONNADE_COUNT; i++) {
        const preset = colonnadeCoords[i]
        if (preset) {
            dummy.position.set(preset[0], preset[1], preset[2])
            dummy.rotation.set(0, (i * 0.45) % Math.PI, (i % 5 === 0 ? 0.04 : 0))
            dummy.scale.set(preset[3], preset[4], preset[3])
        } else {
            const ang = rand() * Math.PI * 2
            const r = 460 + rand() * 520
            let px = Math.cos(ang) * r
            const py = (rand() - 0.5) * 180
            const pz = -360 + Math.sin(ang) * r
            if (Math.abs(px) < 150 && pz > -300 && pz < 180) {
                px = (px >= 0 ? 1 : -1) * (220 + rand() * 140)
            }
            dummy.position.set(px, py, pz)
            dummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.06)
            const s = 1.8 + rand() * 1.4
            dummy.scale.set(s, s * (1.2 + rand() * 0.6), s)
        }
        dummy.updateMatrix()
        colonnadeMesh.setMatrixAt(i, dummy.matrix)
        brassColumns.setMatrixAt(i, dummy.matrix)
    }
    colonnadeMesh.instanceMatrix.needsUpdate = true
    parent.add(colonnadeMesh, brassColumns)

    // -----------------------------------------------------------------------
    // 3. Sweeping Cantilevered Ceramic Arches & Vault Ribs (2 draws)
    // -----------------------------------------------------------------------
    const vaultParts = []
    vaultParts.push(new T.TorusGeometry(68, 4.6, 10, 42, Math.PI))
    const cantL = new T.BoxGeometry(28, 7.5, 11)
    cantL.translate(-68, -4, 0)
    vaultParts.push(cantL)
    const cantR = new T.BoxGeometry(28, 7.5, 11)
    cantR.translate(68, -4, 0)
    vaultParts.push(cantR)
    // Grooved archivolts with hanging brass weights at each spring point.
    const tracery = [new T.TorusGeometry(60.4, 0.72, 6, 48, Math.PI)]
    for (const side of [-1, 1]) {
        vaultParts.push(new T.TorusGeometry(68, 1.55, 8, 40, Math.PI).translate(0, 0, 6.4 * side))
        tracery.push(new T.BoxGeometry(29, 1.2, 12).translate(68 * side, -7.2, 0))
        tracery.push(new T.OctahedronGeometry(4.2).scale(1, 3.1, 1).translate(68 * side, -19, 0))
    }
    for (let i = 0; i <= 32; i += 4) {
        const plate = new T.BoxGeometry(12, 1.2, 13)
        plate.translate(66, 0, 0)
        tracery.push(plate.rotateZ(i * Math.PI / 32))
    }
    const vaultGeo = mergeGeometries(T, vaultParts)

    const VAULT_DEFS = [
        { pos: new T.Vector3(0, -14, -120), rot: [0, 0, 0.04], sc: 1.45 },
        { pos: new T.Vector3(24, 10, -310), rot: [0.06, -0.28, -0.05], sc: 1.72 },
        { pos: new T.Vector3(-42, 38, -510), rot: [-0.04, 0.34, 0.06], sc: 1.95 },
        { pos: new T.Vector3(195, 22, -390), rot: [0.05, 0.92, -0.08], sc: 1.55 },
        { pos: new T.Vector3(-210, 48, -560), rot: [-0.06, -0.82, 0.06], sc: 1.65 },
        { pos: new T.Vector3(0, 62, -780), rot: [0.04, 0.08, -0.04], sc: 2.35 },
        { pos: new T.Vector3(-310, 12, -180), rot: [0, 0.72, 0.14], sc: 1.8 },
        { pos: new T.Vector3(320, 26, -160), rot: [0, -0.68, -0.12], sc: 1.8 },
        { pos: new T.Vector3(140, 88, -680), rot: [0.12, -0.45, 0.08], sc: 2.1 },
        { pos: new T.Vector3(-140, -68, -320), rot: [Math.PI, 0.25, 0.08], sc: 1.85 },
        { pos: new T.Vector3(160, -82, -520), rot: [Math.PI, -0.35, -0.06], sc: 1.95 },
        { pos: new T.Vector3(0, 4, 210), rot: [0, Math.PI, 0], sc: 1.4 }
    ]
    const vaultMesh = new T.InstancedMesh(vaultGeo, ceramicMat, VAULT_DEFS.length)
    const vaultGold = new T.InstancedMesh(mergeGeometries(T, tracery), champagneBrassMat, VAULT_DEFS.length)
    VAULT_DEFS.forEach((v, i) => {
        dummy.position.copy(v.pos)
        dummy.rotation.set(v.rot[0], v.rot[1], v.rot[2])
        dummy.scale.setScalar(v.sc)
        dummy.updateMatrix()
        vaultMesh.setMatrixAt(i, dummy.matrix)
        vaultGold.setMatrixAt(i, dummy.matrix)
    })
    vaultMesh.instanceMatrix.needsUpdate = true
    parent.add(vaultMesh, vaultGold)

    // -----------------------------------------------------------------------
    // 4. Tilted Monumental Porcelain Rings (2 draws)
    // -----------------------------------------------------------------------
    const RING_DEFS = [
        { pos: new T.Vector3(0, 28, -360), rot: [0.68, 0.24, 0.18], sc: 1.85, spin: 0.012 },
        { pos: new T.Vector3(240, 56, -450), rot: [1.18, -0.42, 0.32], sc: 1.35, spin: -0.015 },
        { pos: new T.Vector3(-210, 88, -600), rot: [0.85, 0.56, -0.25], sc: 1.48, spin: 0.014 },
        { pos: new T.Vector3(0, 120, -820), rot: [1.32, 0.08, 0.12], sc: 2.65, spin: -0.008 },
        { pos: new T.Vector3(-360, 42, -320), rot: [0.92, -0.78, 0.2], sc: 2.1, spin: 0.01 },
        { pos: new T.Vector3(360, -24, -260), rot: [1.08, 0.68, -0.18], sc: 1.95, spin: -0.011 },
        { pos: new T.Vector3(0, -120, -280), rot: [Math.PI / 2.08, 0.06, 0.04], sc: 2.4, spin: 0.007 }
    ]
    const giantRingMesh = new T.InstancedMesh(new T.TorusGeometry(62, 2.6, 10, 56), ceramicMat, RING_DEFS.length)
    const armillary = [new T.TorusGeometry(56.8, 0.33, 6, 76), new T.TorusGeometry(68.5, 0.5, 6, 76)]
    for (let i = 0; i < 72; i += 2) {
        armillary.push(new T.BoxGeometry(i % 6 ? 3 : 11.6, i % 6 ? 0.4 : 1.3, 1.5)
            .translate(65, 0, 0).rotateZ(i * Math.PI / 36))
    }
    const ringGold = new T.InstancedMesh(mergeGeometries(T, armillary), champagneBrassMat, RING_DEFS.length)
    parent.add(giantRingMesh, ringGold)

    // -----------------------------------------------------------------------
    // 5. Suspended Matte-Obsidian & Champagne-Brass Plumb Pendulums (2 InstancedMesh draws)
    // -----------------------------------------------------------------------
    const plumbShaftParts = []
    const rod = new T.CylinderGeometry(0.32, 0.32, 130, 8)
    rod.translate(0, -65, 0)
    plumbShaftParts.push(rod)
    const bob = new T.OctahedronGeometry(5.4, 0)
    bob.scale(0.65, 2.45, 0.65)
    bob.translate(0, -132, 0)
    plumbShaftParts.push(bob)
    const plumbObsGeo = mergeGeometries(T, plumbShaftParts)

    const plumbBrassParts = []
    const bRing = new T.TorusGeometry(7.2, 0.36, 8, 28)
    bRing.rotateX(Math.PI / 2)
    bRing.translate(0, -132, 0)
    plumbBrassParts.push(bRing)
    const bCollar = new T.CylinderGeometry(1.4, 1.4, 3.2, 10)
    bCollar.translate(0, -116, 0)
    plumbBrassParts.push(bCollar)
    const plumbBrassGeo = mergeGeometries(T, plumbBrassParts)

    const PENDULUM_LEN = 132
    const PENDULUM_DEFS = [
        { idx: 0, pivot: new T.Vector3(-56, 140, -165), amp: 0.085, freq: 0.42, phase: 0.0, axis: 'z' },
        { idx: 1, pivot: new T.Vector3(58, 146, -185), amp: 0.075, freq: 0.39, phase: 1.6, axis: 'z' },
        { idx: 2, pivot: new T.Vector3(-92, 168, -340), amp: 0.09, freq: 0.35, phase: 2.4, axis: 'x' },
        { idx: 3, pivot: new T.Vector3(122, 174, -365), amp: 0.08, freq: 0.44, phase: 0.9, axis: 'z' },
        { idx: 4, pivot: new T.Vector3(215, 192, -460), amp: 0.095, freq: 0.36, phase: 3.1, axis: 'z' },
        { idx: 5, pivot: new T.Vector3(-195, 212, -575), amp: 0.085, freq: 0.41, phase: 4.2, axis: 'x' },
        { idx: 6, pivot: new T.Vector3(18, 205, -670), amp: 0.07, freq: 0.32, phase: 5.0, axis: 'z' },
        { idx: 7, pivot: new T.Vector3(-280, 155, -240), amp: 0.09, freq: 0.37, phase: 1.1, axis: 'z' },
        { idx: 8, pivot: new T.Vector3(290, 162, -260), amp: 0.08, freq: 0.34, phase: 2.8, axis: 'x' },
        { idx: 9, pivot: new T.Vector3(0, 150, 48), amp: 0.065, freq: 0.45, phase: 3.7, axis: 'z' }
    ].map(p => ({
        ...p,
        bobPos: new T.Vector3(p.pivot.x, p.pivot.y - PENDULUM_LEN, p.pivot.z),
        swingRad: 0,
        chimeCooldown: 0,
        rb: null,
        anchorRb: null
    }))
    const pendObsMesh = new T.InstancedMesh(plumbObsGeo, inkObsidianMat, PENDULUM_DEFS.length)
    const pendBrassMesh = new T.InstancedMesh(plumbBrassGeo, champagneBrassMat, PENDULUM_DEFS.length)
    parent.add(pendObsMesh, pendBrassMesh)

    const downAxis = new T.Vector3(0, -1, 0)
    const tmpPendDir = new T.Vector3()

    // -----------------------------------------------------------------------
    // 6. The Three Resonance Arches (Signature Discovery, 5 InstancedMesh draws)
    // -----------------------------------------------------------------------
    const ARCH_DEFS = [
        {
            id: 'arch-1',
            edition: 'ARCH I · EXPANSE',
            name: 'First Silence',
            subtitle: 'Resonance Arch I · Fly through to awaken filigree',
            pos: new T.Vector3(0, 14, -220),
            lookAt: new T.Vector3(120, 32, -360),
            awakened: false,
            thermalCooldown: 0
        },
        {
            id: 'arch-2',
            edition: 'ARCH II · EXPANSE',
            name: 'Cantilever Choir',
            subtitle: 'Resonance Arch II · Ascending acoustic draft',
            pos: new T.Vector3(220, 48, -440),
            lookAt: new T.Vector3(0, 68, -540),
            awakened: false,
            thermalCooldown: 0
        },
        {
            id: 'arch-3',
            edition: 'ARCH III · EXPANSE',
            name: 'Crown of Alabaster',
            subtitle: 'Resonance Arch III · Final harmonic awakening',
            pos: new T.Vector3(-190, 82, -590),
            lookAt: new T.Vector3(0, 42, -320),
            awakened: false,
            thermalCooldown: 0
        }
    ]

    const resFrameParts = []
    for (const side of [-1, 1]) {
        const pier = new T.BoxGeometry(5.4, 52, 7.2)
        pier.translate(side * 22, 0, 0)
        resFrameParts.push(pier)
        const fin = new T.BoxGeometry(1.8, 44, 11)
        fin.translate(side * 25.5, 2, 0)
        resFrameParts.push(fin)
    }
    const resCrown = new T.TorusGeometry(22, 2.3, 10, 40, Math.PI)
    resCrown.translate(0, 14, 0)
    resFrameParts.push(resCrown)
    const resSill = new T.BoxGeometry(50, 3.6, 8.2)
    resSill.translate(0, -25, 0)
    resFrameParts.push(resSill)
    const resFrameGeo = mergeGeometries(T, resFrameParts)

    const resBrassParts = []
    for (const side of [-1, 1]) {
        const rodB = new T.BoxGeometry(0.6, 44, 8.4)
        rodB.translate(side * 18.6, 0, 0)
        resBrassParts.push(rodB)
    }
    const apexRing = new T.TorusGeometry(5.6, 0.35, 8, 32)
    apexRing.translate(0, 42, 0)
    resBrassParts.push(apexRing)
    const resBrassGeo = mergeGeometries(T, resBrassParts)

    const resFrameMesh = new T.InstancedMesh(resFrameGeo, ceramicMat, ARCH_DEFS.length)
    const resBrassMesh = new T.InstancedMesh(resBrassGeo, champagneBrassMat, ARCH_DEFS.length)
    const resHaloMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        side: T.DoubleSide,
        depthWrite: false
    })
    const resHaloMesh = new T.InstancedMesh(new T.TorusGeometry(17.2, 0.45, 8, 48), resHaloMat, ARCH_DEFS.length)

    const updateCrown = createCrown(T, parent, ARCH_DEFS, champagneBrassMat, ceramicMat, isMobile)
    const haloDormantCol = new T.Color(0x6e3918)
    const haloAwakeCol = new T.Color(0xc7da58)
    ARCH_DEFS.forEach((a, i) => {
        dummy.position.copy(a.pos)
        dummy.lookAt(a.lookAt)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        resFrameMesh.setMatrixAt(i, dummy.matrix)
        resBrassMesh.setMatrixAt(i, dummy.matrix)
        resHaloMesh.setMatrixAt(i, dummy.matrix)
        resHaloMesh.setColorAt(i, haloDormantCol)
    })
    resFrameMesh.instanceMatrix.needsUpdate = true
    resBrassMesh.instanceMatrix.needsUpdate = true
    resHaloMesh.instanceMatrix.needsUpdate = true
    if (resHaloMesh.instanceColor) resHaloMesh.instanceColor.needsUpdate = true
    parent.add(resFrameMesh, resBrassMesh, resHaloMesh)

    // -----------------------------------------------------------------------
    // 7. Meridian Return Aperture (2 draw calls: Obsidian frame + TSL dark-cosmos portal)
    // -----------------------------------------------------------------------
    const RETURN_POS = new T.Vector3(0, 14, 128)
    const returnGroup = new T.Group()
    returnGroup.position.copy(RETURN_POS)
    returnGroup.lookAt(0, 14, 0)
    parent.add(returnGroup)

    const retParts = []
    retParts.push(new T.TorusGeometry(16.5, 1.35, 10, 44))
    for (const side of [-1, 1]) {
        const pillar = new T.BoxGeometry(2.8, 36, 4.2)
        pillar.translate(side * 18.2, 0, 0)
        retParts.push(pillar)
    }
    returnGroup.add(new T.Mesh(mergeGeometries(T, retParts), inkObsidianMat))

    const retPortalMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false
    })
    const retPortalNode = Fn(() => {
        const r = positionLocal.xy.length()
        const nr = clamp(r.div(15.2), float(0.0), float(1.0))
        const swirl = sin(r.mul(1.25).sub(tslTime.mul(2.8))).mul(0.5).add(0.5)
        const deepVoid = vec3(0.02, 0.03, 0.065)
        const goldRim = vec3(0.86, 0.64, 0.36)
        const cyanCore = vec3(0.28, 0.68, 0.85)
        const rim = smoothstep(float(0.68), float(0.96), nr)
        const col = mix(mix(deepVoid, cyanCore, swirl.mul(0.28)), goldRim, rim.mul(0.85))
        const alpha = float(1.0).sub(smoothstep(float(0.92), float(1.0), nr))
        return vec4(col, alpha.mul(0.92))
    })()
    retPortalMat.colorNode = retPortalNode.rgb
    retPortalMat.opacityNode = retPortalNode.a
    returnGroup.add(new T.Mesh(new T.CircleGeometry(15.4, 44), retPortalMat))

    // -----------------------------------------------------------------------
    // 8. Sunlit Mineral Dust Motes (1 Points draw call)
    // -----------------------------------------------------------------------
    const DUST_COUNT = isMobile ? 320 : 600
    const dustPos = new Float32Array(DUST_COUNT * 3)
    const dustCol = new Float32Array(DUST_COUNT * 3)
    for (let i = 0; i < DUST_COUNT; i++) {
        dustPos[i * 3] = (rand() - 0.5) * 1400
        dustPos[i * 3 + 1] = (rand() - 0.5) * 460
        dustPos[i * 3 + 2] = -320 + (rand() - 0.5) * 1400
        const c = new T.Color(rand() < 0.4 ? 0xc7da58 : rand() < 0.7 ? 0xd9a166 : 0x96958c)
        dustCol[i * 3] = c.r; dustCol[i * 3 + 1] = c.g; dustCol[i * 3 + 2] = c.b
    }
    const dustGeo = new T.BufferGeometry()
    dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3))
    dustGeo.setAttribute('color', new T.BufferAttribute(dustCol, 3))
    const dustMesh = new T.Points(
        dustGeo,
        new T.PointsMaterial({ size: 2.6, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.52, depthWrite: false })
    )
    parent.add(dustMesh)

    // -----------------------------------------------------------------------
    // Awakening & Acoustic Thermal Physics
    // -----------------------------------------------------------------------
    function awakenArch(idx) {
        const arch = ARCH_DEFS[idx]
        if (!arch || arch.awakened) return false
        arch.awakened = true
        wave.emit(arch.pos)
        const awakenedCount = ARCH_DEFS.filter(a => a.awakened).length
        awakenTarget = awakenedCount / ARCH_DEFS.length

        resHaloMesh.setColorAt(idx, haloAwakeCol)
        if (resHaloMesh.instanceColor) resHaloMesh.instanceColor.needsUpdate = true

        const isFinal = awakenedCount >= ARCH_DEFS.length
        audio.porcelainBell(awakenedCount - 1, isFinal)
        haptics.slipstream()
        onSparks(arch.pos, isFinal ? 0xc7da58 : 0xe6c87a, isFinal ? 40 : 24, 14, 48, 0.9)
        if (onArchAwaken) onArchAwaken({ arch, awakenedCount, total: ARCH_DEFS.length, isFinal })

        if (isFinal && !fullyAwakened) {
            fullyAwakened = true
            haptics.overdrive()
            if (onExpanseAwakened) onExpanseAwakened()
        } else {
            onToast(`RESONANCE ARCH ${awakenedCount}/3 AWAKENED · ${arch.name.toUpperCase()}`)
        }
        return true
    }

    function update(dt, time, pilot, kinematics, { paused = false } = {}) {
        skyGroup.position.copy(pilot.position)
        dustMesh.rotation.y += dt * 0.0025

        // Smoothly animate uPorcelainAwaken filigree glow
        awakenCurrent += (awakenTarget - awakenCurrent) * Math.min(1, dt * 1.4)
        uPorcelainAwaken.value = awakenCurrent
        wave.advance(dt)
        updateCrown(dt, time, pilot.position)

        // Gentle imperceptible spin on colossal tilted porcelain rings
        for (let i = 0; i < RING_DEFS.length; i++) {
            const r = RING_DEFS[i]
            dummy.position.copy(r.pos)
            dummy.rotation.set(r.rot[0], r.rot[1] + time * r.spin, r.rot[2])
            dummy.scale.setScalar(r.sc)
            dummy.updateMatrix()
            giantRingMesh.setMatrixAt(i, dummy.matrix)
            ringGold.setMatrixAt(i, dummy.matrix)
        }
        giantRingMesh.instanceMatrix.needsUpdate = true
        ringGold.instanceMatrix.needsUpdate = true

        // Jointed giant plumb pendulums (Rapier JointData.spherical when ready, sine fallback otherwise)
        const useRapier = Boolean(physics && physics.isRapier())
        for (let i = 0; i < PENDULUM_DEFS.length; i++) {
            const p = PENDULUM_DEFS[i]
            if (p.chimeCooldown > 0) p.chimeCooldown = Math.max(0, p.chimeCooldown - dt)

            if (useRapier && p.rb) {
                const tr = p.rb.translation()
                p.bobPos.set(tr.x, tr.y, tr.z)
                tmpPendDir.copy(p.bobPos).sub(p.pivot)
                const len = tmpPendDir.length()
                if (len > 1) tmpPendDir.divideScalar(len)
                else tmpPendDir.copy(downAxis)
                p.swingRad = Math.acos(T.MathUtils.clamp(-tmpPendDir.y, -1, 1))
                dummy.position.copy(p.pivot)
                dummy.quaternion.setFromUnitVectors(downAxis, tmpPendDir)
                dummy.scale.setScalar(1)
                dummy.updateMatrix()
                pendObsMesh.setMatrixAt(i, dummy.matrix)
                pendBrassMesh.setMatrixAt(i, dummy.matrix)
            } else {
                const swing = Math.sin(time * p.freq + p.phase) * p.amp
                p.swingRad = Math.abs(swing)
                dummy.position.copy(p.pivot)
                dummy.rotation.set(p.axis === 'x' ? swing : 0, 0, p.axis === 'z' ? swing : 0)
                dummy.scale.setScalar(1)
                dummy.updateMatrix()
                pendObsMesh.setMatrixAt(i, dummy.matrix)
                pendBrassMesh.setMatrixAt(i, dummy.matrix)
                p.bobPos.set(
                    p.pivot.x + (p.axis === 'z' ? Math.sin(swing) * PENDULUM_LEN : 0),
                    p.pivot.y - Math.cos(swing) * PENDULUM_LEN,
                    p.pivot.z + (p.axis === 'x' ? -Math.sin(swing) * PENDULUM_LEN : 0)
                )
            }
        }
        pendObsMesh.instanceMatrix.needsUpdate = true
        pendBrassMesh.instanceMatrix.needsUpdate = true

        // Breathe Resonance Arch halos & test gentle arch pass / ascending harmonic thermal draft
        for (let i = 0; i < ARCH_DEFS.length; i++) {
            const a = ARCH_DEFS[i]
            a.thermalCooldown = Math.max(0, a.thermalCooldown - dt)
            dummy.position.copy(a.pos)
            dummy.lookAt(a.lookAt)
            const pulse = a.awakened ? (1.03 + Math.sin(time * 2.8 + i) * 0.045) : (0.98 + Math.sin(time * 1.4 + i) * 0.02)
            dummy.scale.setScalar(pulse)
            dummy.updateMatrix()
            resHaloMesh.setMatrixAt(i, dummy.matrix)

            if (!paused) {
                const dist = pilot.position.distanceTo(a.pos)
                if (dist < 24) {
                    if (!a.awakened) awakenArch(i)
                    else if (a.thermalCooldown <= 0) wave.emit(a.pos)
                    if (a.thermalCooldown <= 0) {
                        a.thermalCooldown = 3.2
                        // Ascending harmonic thermal draft: buoyant upward lift + smooth glide impulse
                        kinematics.velocity.y += 22
                        kinematics.addExternalBoost(36, 108)
                        audio.porcelainThermal()
                        onSparks(pilot.position, 0xf1eee7, 14, 8, 28, 0.7)
                    }
                }
            }
        }
        resHaloMesh.instanceMatrix.needsUpdate = true

        // Subtle thermal lift inside cantilevered gallery vaults too
        if (!paused) {
            for (let i = 0; i < VAULT_DEFS.length; i++) {
                const v = VAULT_DEFS[i]
                if (pilot.position.distanceTo(v.pos) < 52 * v.sc && Math.abs(pilot.position.y - v.pos.y) < 38) {
                    kinematics.velocity.y += 9.5 * dt
                }
            }
        }

        return {
            awakenValue: awakenCurrent,
            awakenedCount: ARCH_DEFS.filter(a => a.awakened).length,
            totalArches: ARCH_DEFS.length,
            fullyAwakened,
            returnDist: pilot.position.distanceTo(RETURN_POS)
        }
    }

    function getPendulumState(idx = 0) {
        const p = PENDULUM_DEFS[idx]
        if (!p) return null
        const lv = p.rb ? p.rb.linvel() : { x: 0, y: 0, z: 0 }
        return {
            idx: p.idx,
            bobPos: p.bobPos.toArray().map(v => +v.toFixed(2)),
            swingRad: +p.swingRad.toFixed(4),
            swingDeg: +(p.swingRad * 180 / Math.PI).toFixed(2),
            bobSpeed: +Math.sqrt(lv.x * lv.x + lv.y * lv.y + lv.z * lv.z).toFixed(2),
            hasRapierJoint: Boolean(p.rb)
        }
    }

    const waypoints = [
        ...ARCH_DEFS.map(a => ({
            id: a.id,
            edition: a.edition,
            name: a.name,
            get subtitle() { return a.awakened ? 'Awakened · Harmonic Thermal Draft' : a.subtitle },
            p: a.pos,
            get accent() { return a.awakened ? '#c7da58' : '#96958c' },
            get awakened() { return a.awakened }
        })),
        {
            id: 'return-meridian',
            edition: 'PORTAL · RETURN',
            name: 'Meridian Return Aperture',
            subtitle: 'Cross back into dark-space Meridian Frontier',
            p: RETURN_POS,
            accent: '#d9a166',
            awakened: false
        }
    ]
    function getWaypoints() { return waypoints }

    function setDustVisible(visible) {
        dustMesh.visible = Boolean(visible)
    }

    function getNearestPendulumMotion(pilotPos, outPos, outVel) {
        let best = null
        let bestScore = Infinity
        for (let i = 0; i < PENDULUM_DEFS.length; i++) {
            const p = PENDULUM_DEFS[i]
            const dSq = p.bobPos.distanceToSquared(pilotPos)
            if (dSq < bestScore) {
                bestScore = dSq
                best = p
            }
        }
        if (!best) return false
        outPos.copy(best.bobPos)
        if (best.rb) {
            const lv = best.rb.linvel()
            outVel.set(lv.x, lv.y, lv.z)
        } else {
            outVel.set(0, 0, 0)
        }
        return true
    }

    return {
        uPorcelainAwaken,
        ARCH_DEFS,
        PENDULUM_DEFS,
        PENDULUM_LEN,
        RETURN_POS,
        SPAWN_POS: new T.Vector3(0, 14, -40),
        awakenArch,
        update,
        setDustVisible,
        getNearestPendulumMotion,
        getPendulumState,
        getWaypoints,
        getState: () => ({
            awakenedCount: ARCH_DEFS.filter(a => a.awakened).length,
            totalArches: ARCH_DEFS.length,
            fullyAwakened,
            awakenValue: +awakenCurrent.toFixed(2),
            maxPendulumSwingDeg: +Math.max(...PENDULUM_DEFS.map(p => p.swingRad * 180 / Math.PI)).toFixed(2)
        })
    }
}

// Shaped like an organ register. Proximity raises the pipes and a note
// fans them open around the flight corridor. Both halves share one pivot.
function createCrown(T, parent, arches, brass, ceramic, mobile) {
    const rows = mobile ? 11 : 17
    const count = arches.length * rows * 2
    const shaft = new T.CylinderGeometry(0.64, 0.76, 1, 8).translate(0, 0.5, 0)
    const tip = new T.CylinderGeometry(0.8, 0.8, 1.28, 8)
    const pipes = new T.InstancedMesh(shaft, ceramic, count)
    const caps = new T.InstancedMesh(tip, brass, count)
    pipes.frustumCulled = caps.frustumCulled = false
    parent.add(pipes, caps)
    const pivot = new T.Object3D()
    const arm = new T.Object3D()
    pivot.add(arm)
    const lift = new Float32Array(arches.length)
    return (dt, time, position) => {
        let index = 0
        for (let i = 0; i < arches.length; i++) {
            const arch = arches[i]
            const near = Math.max(0, 1 - position.distanceTo(arch.pos) / 135)
            const target = arch.awakened ? 1 : near * near * 0.68
            lift[i] += (target - lift[i]) * (1 - Math.exp(-dt * 2.6))
            pivot.position.copy(arch.pos)
            pivot.lookAt(arch.lookAt)
            pivot.updateMatrixWorld()
            for (const side of [-1, 1]) {
                for (let j = 0; j < rows; j++) {
                    const f = j / (rows - 1)
                    const angle = side * (0.14 + f * (1.08 + lift[i] * 0.86))
                    const dx = Math.sin(angle), dy = Math.cos(angle)
                    const x = dx * 24, y = 14 + dy * 24
                    const pitch = Math.cos(f * Math.PI * 2.8) * 3.5
                    const vibration = Math.sin(f * 7.4 - time * 2.8) * 6
                    const h = 6 + (1 - f) * 9 + pitch + lift[i] * (9 + vibration)
                    arm.position.set(x, y, 0)
                    arm.rotation.z = -angle
                    arm.scale.set(1, h, 1)
                    arm.updateMatrixWorld()
                    pipes.setMatrixAt(index, arm.matrixWorld)
                    arm.position.set(x + dx * h, y + dy * h, 0)
                    arm.scale.set(1, 1, 1)
                    arm.updateMatrixWorld()
                    caps.setMatrixAt(index++, arm.matrixWorld)
                }
            }
        }
        pipes.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true
    }
}
