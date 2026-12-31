import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { abs, atan, cos, float, fract, length, max, mix, sin, smoothstep, step, uniform, uv, vec2, vec3 } from 'three/tsl'

// The sill is the mating surface of the pressure vessel and the fuselage.
// +Z runs aft. Each profile is [sill height, centre Z, X radius, Z radius, rise].
const profiles = {
    interceptor: [.34, -.65, .46, 1.21, .48],
    glider: [.31, -1.02, .405, 1.45, .43],
    dart: [.25, -1.18, .305, 1.34, .37]
}

// A single bank of emissive instruments. The integer part of U selects the
// panel, so the attitude indicator and both engine strips share one draw.
function instruments(T, plasma, flight) {
    const material = new T.MeshBasicNodeMaterial()
    const p = vec2(fract(uv().x), uv().y).mul(2).sub(1)
    const ink = (d, width) => float(1).sub(smoothstep(width, width + .018, abs(d)))
    const r = length(p)
    const horizontal = p.x.mul(cos(flight.z)).sub(p.y.mul(sin(flight.z)))
    const horizon = p.x.mul(sin(flight.z)).add(p.y.mul(cos(flight.z))).add(flight.w)
    const ladder = ink(fract(horizon.mul(2.5)).sub(.5), .022).mul(ink(horizontal, .21))
    const angle = atan(p.y, p.x.add(.00001)).add(flight.z)
    const ticks = ink(sin(angle.mul(18)), .17).mul(ink(r.sub(.738), .054))
        .add(ink(sin(angle.mul(6)), .09).mul(ink(r.sub(.802), .077)))
    const scale = ticks.add(ink(r.sub(.64), .007)).add(ink(r.sub(.909), .005).mul(.46))
    const marker = max(ink(p.x, .014).mul(ink(p.y, .103)), ink(p.y, .016).mul(ink(abs(p.x).sub(.321), .123)))
    const dial = scale.add(ladder.add(ink(horizon, .01)).mul(step(r, .615)))
        .add(smoothstep(0, .04, horizon).mul(step(r, .625)).mul(.095))
    const level = mix(flight.x, flight.y, step(2, uv().x))
    const rows = ink(fract(p.y.mul(6)).sub(.5), .31).mul(ink(p.x, .58))
    const fill = step(p.y, level.mul(1.84).sub(.92)).mul(.86).add(.14)
    const bars = rows.mul(fill).add(ink(abs(p.x).sub(.8), .025))
    const color = mix(uniform(plasma), vec3(1, .42, .095), step(2, uv().x))
    const amber = vec3(2.6, 1.08, .18).mul(marker).mul(step(uv().x, 1))
    material.colorNode = color.mul(mix(dial, bars, step(1, uv().x)).mul(1.78).add(.036)).add(amber)
    return material
}

export function buildCanopy(T, ship, hullId, mats) {
    const [y, z, rx, rz, h] = profiles[hullId] || profiles.interceptor
    const { titanium, black, trim, brass, glass, light, plasma } = mats
    const shell = hullId === 'glider' ? mats.porcelain : titanium
    const v = (x, rise, aft) => new T.Vector3(x * rx, rise * h, aft * rz)
    // Set the eye from the screen bank, preserving its visual angle across
    // all three cabin profiles. The reticle looks straight down the flight axis.
    ship.userData.eye = new T.Vector3(0, y + .14 * h + .158 * rz, z + .065 * rz)
    function part(geometry, material, position, pitch = 0, yaw = 0) {
        const mesh = new T.Mesh(geometry, material)
        mesh.position.set(0, y, z)
        if (position) mesh.position.add(position)
        mesh.rotation.set(pitch, yaw, 0, 'YXZ')
        ship.add(mesh)
        return mesh
    }
    function box(material, centre, size, pitch = 0, yaw = 0, radius = 0) {
        const { x, y, z } = size
        const geo = radius ? new RoundedBoxGeometry(x, y, z, 1, radius * rx) : new T.BoxGeometry(x, y, z)
        return part(geo, material, centre, pitch, yaw)
    }

    // Shearing the upper hemisphere towards the nose leaves a precise
    // elliptical foot. Transform normals analytically to keep the highlights
    // continuous over the UV seam, even at the pole of the reflection.
    const rake = hullId === 'dart' ? .33 : hullId === 'glider' ? .19 : .26
    const dome = new T.SphereGeometry(1, 56, 16, 0, Math.PI * 2, 0, Math.PI / 2)
    const { position, normal } = dome.attributes
    const n = new T.Vector3()
    for (let i = 0; i < position.count; ++i) {
        const x = position.getX(i), up = position.getY(i), aft = position.getZ(i)
        position.setXYZ(i, rx * x, h * up, rz * (aft - rake * up * up))
        n.set(x / rx, up * (1 + 2 * rake * aft) / h, aft / rz).normalize()
        normal.setXYZ(i, n.x, n.y, n.z)
    }
    part(dome, glass).name = 'Pressure canopy'

    // Revolve the seal cross sections from the outside lip inwards. The
    // return below the sill forms the dark, tapered inner wall of the tub.
    function surround(material, section) {
        const points = [], tex = [], indices = []
        const segments = 56
        for (const [row, [radius, up]] of section.entries()) {
            for (let i = 0; i < segments; i++) {
                const theta = i * Math.PI * 2 / segments
                points.push(rx * Math.cos(theta) * radius, up * h, rz * Math.sin(theta) * radius)
                tex.push(i / segments, row / (section.length - 1))
                if (row) {
                    const b = row * segments + i, a = b - segments
                    const next = i === segments - 1 ? 1 - segments : 1
                    indices.push(a, b, a + next, a + next, b, b + next)
                }
            }
        }
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
        geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
        geo.setIndex(indices)
        geo.computeVertexNormals()
        part(geo, material)
    }
    surround(black, [[1.012, -.035], [1.012, .018], [.994, .045], [.94, .045], [.936, -.08], [.71, -.69], [0, -.69]])
    surround(shell, [[1.03, -.025], [1.029, .011], [1.018, .027], [1.009, .027], [1.006, .016]])
    surround(brass, [[1.013, .027], [1.006, .039], [1, .039]])

    function pipe(material, path, radius, segments = 16) {
        return part(new T.TubeGeometry(new T.CatmullRomCurve3(path), segments, radius * rx, 6), material)
    }
    // A pair of formed bows with a narrow inlaid metal highlight. Each bow
    // follows the same raked surface as the glass, including the aft slope.
    function bow(aft, material, thickness, lift) {
        const ring = Math.sqrt(1 - aft * aft)
        const path = []
        for (let i = 0; i <= 20; ++i) {
            const theta = i * Math.PI / 20
            const x = ring * Math.cos(theta), up = ring * Math.sin(theta)
            const point = v(x, up, aft - rake * up * up)
            n.set(x / rx, up * (1 + 2 * rake * aft) / h, aft / rz).normalize()
            path.push(point.addScaledVector(n, lift * rx))
        }
        // Cut away only the forward brace from a pilot's eye view.
        pipe(material, path, thickness, 32).userData.exteriorOnly = aft < 0
    }
    bow(-.59, black, .026, 0)
    bow(-.59, trim, .009, .025)
    bow(.65, shell, .04, 0)
    bow(.65, brass, .012, .037)

    // Suspended seat, rear pressure plate, bolsters and webbing.
    const lean = .23
    box(black, v(0, -.542, .126), v(.653, .3, .312))
    box(shell, v(0, .025, .3), v(1.03, .96, .125), lean, 0, .09)
    box(black, v(0, -.005, .233), v(.87, .88, .112), lean, 0, .085)
    box(black, v(0, -.37, .065), v(.98, .23, .39), -.06, 0, .08)
    box(titanium, v(0, .459, .316), v(.65, .39, .131), lean, 0, .078)
    box(black, v(0, .478, .262), v(.56, .322, .094), lean, 0, .067)
    box(brass, v(0, .517, .389), v(.32, .09, .015), lean)
    box(light, v(0, .515, .399), v(.176, .023, .008), lean)
    // Service pack and cooling fins behind the seat.
    box(black, v(0, -.183, .568), v(.82, .419, .268), 0, 0, .061)
    for (let i = 0; i < 6; i++) {
        box(titanium, v(0, .04, .499 + i * .038), v(.442, .043, .016), -.31)
    }
    // Centre stick and trigger.
    pipe(titanium, [v(0, -.69, -.192), v(0, -.244, -.17), v(0, -.078, -.141)], .055, 6)
    box(black, v(0, -.035, -.14), v(.139, .238, .066), .19, 0, .033)
    box(brass, v(0, .082, -.129), v(.073, .034, .03))
    for (const s of [-1, 1]) {
        box(titanium, v(.469 * s, -.06, .19), v(.128, .64, .17), lean, .17 * s, .046)
        box(trim, v(.25 * s, .068, .17), v(.096, .673, .019), lean)
        box(brass, v(.25 * s, .24, .18), v(.136, .102, .034), lean)
        box(shell, v(.643 * s, -.12, .026), v(.205, .257, .56), 0, 0, .05)
        box(black, v(.548 * s, -.342, .029), v(.238, .259, .387))
        box(black, v(.643 * s, .01, -.061), v(.171, .029, .264))
        for (let i = 0; i < 5; i++) {
            const button = i === 1 ? light : i === 3 ? brass : titanium
            box(button, v(.643 * s, .032, -.153 + i * .046), v(.095, .032, .018))
        }
        // Latches, hinge knuckles and flush fasteners on the rails.
        for (const aft of [-.59, .65]) {
            const rail = Math.sqrt(1 - aft * aft) * s
            box(shell, v(rail, .042, aft), v(.102, .09, .092), 0, 0, .025)
            part(new T.CylinderGeometry(rx * .022, rx * .022, h * .012, 8), brass, v(rail, .091, aft))
        }
        pipe(titanium, [v(s * .36, .19, .369), v(s * .38, .12, .493), v(s * .32, 0, .67)], .035, 8)
        box(brass, v(.325 * s, .049, .635), v(.119, .055, .066))
    }

    // Cant the consoles toward the seat. Generate the screen vertices in the
    // same frame as their milled bezels to keep the gap constant across hulls.
    box(black, v(0, -.117, -.468), v(1.164, .57, .199), -.29, 0, .09)
    box(black, v(0, -.45, -.371), v(.714, .48, .206))
    const screens = [], uvs = [], faces = []
    function screen(index, centre, width, height, yaw) {
        const pitch = -.77
        const panel = box(titanium, centre, v(width, height, .061), pitch, yaw, .025)
        for (const [x, up] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const p = v((x - .5) * width * .862, (up - .5) * height * .852, .032)
            p.applyQuaternion(panel.quaternion).add(centre)
            screens.push(p.x, p.y, p.z)
            uvs.push(index + x, up)
        }
        const a = 4 * index
        faces.push(a, a + 1, a + 2, a, a + 2, a + 3)
    }
    screen(0, v(0, .105, -.39), .144 * rz / rx, .137 * rz / h, 0)
    for (const s of [-1, 1]) {
        box(black, v(.471 * s, .04, -.392), v(.283, .282, .111), -.56, -.54 * s)
        screen(s < 0 ? 1 : 2, v(.491 * s, .102, -.344), .331, .454, -.54 * s)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(screens, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const flight = uniform(new T.Vector4(0, 0, 0, 0))
    part(geo, instruments(T, plasma, flight)).name = 'Flight instruments'
    return function update({ power = 0, flare = 0, reducedMotion }) {
        const pitch = ship.parent?.rotation.x ?? 0
        flight.value.set(power, flare, reducedMotion ? 0 : ship.rotation.z, reducedMotion ? 0 : pitch * .51)
    }
}
