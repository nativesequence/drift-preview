// Wing stations: half span, hinge height, leading edge, hinge, trailing edge,
// half thickness. The hinge line is straight between the two servo bearings.
const manta = [
    [0.18, 0, -2.78, 0.24, 1.32, 0.22],
    [0.56, 0.01, -2.32, 0.31, 1.27, 0.212],
    [1.06, 0.024, -1.78, 0.4, 1.19, 0.19],
    [1.62, 0.018, -1.38, 0.48, 1.028, 0.16],
    [2.25, 0.0054, -1.017, 0.543, 0.908, 0.14],
    [2.88, -0.0072, -0.677, 0.606, 0.926, 0.125],
    [3.48, -0.0192, -0.23, 0.666, 1.05, 0.108],
    [3.77, -0.025, 0.125, 0.78, 1.124, 0.087],
    [3.98, -0.026, 0.56, 0.959, 1.173, 0.064],
    [4.12, -0.02, 1.095, 1.152, 1.2, 0.034]
]
const nib = [
    [0.17, -0.012, -1.05, 0.47, 1.3, 0.14],
    [0.69, -0.02, -0.57, 0.581, 1.165, 0.129],
    [1.11, -0.02, -0.177, 0.665, 1.045, 0.093],
    [1.45, -0.02, 0.17, 0.733, 0.962, 0.075],
    [1.615, -0.02, 0.375, 0.79, 0.942, 0.043]
]

// Adjacent strips share normals across every inlay, even where the finish
// changes. The end caps have separate vertices for crisp machined edges.
function loft(T, parent, side, stations, profile, finish, place) {
    const vertices = [], faces = [], strips = new Map()
    const count = profile.length
    function triangle(a, b, c, mat) {
        if (!strips.has(mat)) strips.set(mat, [])
        if (side < 0) [b, c] = [c, b]
        faces.push(a, b, c)
        strips.get(mat).push(a, b, c)
    }
    for (const [i, station] of stations.entries()) {
        for (const [j, [u, v, material]] of profile.entries()) {
            vertices.push(...place(station, u, v))
            if (!i) continue
            const a = (i - 1) * count + j, b = (i - 1) * count + (j + 1) % count
            triangle(a, b, a + count, material || finish)
            triangle(b, b + count, a + count, material || finish)
        }
    }
    for (const end of [0, stations.length - 1]) {
        const k = vertices.length / 3, start = end * count * 3
        vertices.push(...vertices.slice(start, start + count * 3))
        for (let j = 1; j < count - 1; j++) {
            triangle(k, k + j + (end ? 0 : 1), k + j + (end ? 1 : 0), finish)
        }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    for (const [material, indices] of strips) {
        const piece = new T.BufferGeometry()
        piece.setAttribute('position', geometry.attributes.position)
        piece.setAttribute('normal', geometry.attributes.normal)
        piece.setIndex(indices)
        parent.add(new T.Mesh(piece, material))
    }
}

// Smooth the spanwise sweep, keeping the bearing axis and bevels precise.
function sweep(table, from, to, steps) {
    const rows = [table[from]]
    for (let i = from; i < to; i++) {
        const a = table[i], b = table[i + 1]
        const prev = table[i - 1] || a, next = table[i + 2] || b
        for (let k = 1; k <= steps; k++) {
            const t = k / steps
            rows.push(a.map((v, j) => {
                if (j !== 2 && j !== 4) return v + (b[j] - v) * t
                const m = (b[j] - prev[j]) * (b[0] - a[0]) / (b[0] - prev[0])
                const n = (next[j] - v) * (b[0] - a[0]) / (next[0] - a[0])
                return v + (b[j] - v) * t * t * (3 - 2 * t) + t * (1 - t) * (m * (1 - t) - n * t)
            }))
        }
    }
    return rows
}

export function buildWings(T, ship, hullId, mats) {
    if (hullId !== 'glider' && hullId !== 'dart') return () => {}
    const glider = hullId === 'glider'
    const { brass, trim, titanium, black, porcelain, hull } = mats
    const skin = glider ? porcelain : hull
    const sections = glider ? manta : nib
    const start = glider ? 3 : 1, end = glider ? 6 : 3
    const actuators = []
    const edge = [
        [0, 0, brass], [0.009, 0.27, brass], [0.042, 0.559],
        [0.082, 0.72, trim], [0.101, 0.775], [0.16, 0.898],
        [0.31, 1.045], [0.47, 1.01], [0.68, 0.814], [0.87, 0.588],
        [0.925, 0.525, brass], [0.942, 0.506], [0.979, 0.46, titanium],
        [1, 0.31, black], [1, -0.27, titanium], [0.978, -0.394],
        [0.68, -0.632], [0.38, -0.765], [0.16, -0.688],
        [0.031, -0.394, brass], [0.009, -0.207, brass]
    ]
    const flap = [
        [0, 0.22], [0.032, 0.37], [0.099, 0.424], [0.266, 0.391],
        [0.925, 0.105], [1, -0.015], [0.97, -0.145],
        [0.23, -0.36], [0.05, -0.34], [0, -0.2]
    ]
    function part(parent, geometry, material, x, y, z) {
        const obj = new T.Mesh(geometry, material)
        obj.position.set(x, y, z)
        parent.add(obj)
        return obj
    }
    function bearing(x, y, z, radius, length, material) {
        const obj = part(ship, new T.CylinderGeometry(radius, radius, length, 12), material, x, y, z)
        obj.rotation.z = Math.PI / 2
    }

    for (const side of [-1, 1]) {
        loft(T, ship, side, sweep(sections, 0, sections.length - 1, 4), edge, skin,
            ([x, y, lead, axis, , h], u, v) => [side * x, y + v * h, lead + (axis - lead) * u])
        const [x0, y0, , z0] = sections[start], [x1, y1, , z1] = sections[end]
        const axis = new T.Vector3(side * (x1 - x0), y1 - y0, z1 - z0).normalize()
        const elevon = new T.Group()
        elevon.position.set(side * x0, y0, z0 + 0.022)
        ship.add(elevon)
        // Leave a slot around the actuated surface and close the shoulders
        // either side with fixed, tapered extensions of the same section.
        for (const [lo, hi, moving] of [[0, start, false], [start, end, true], [end, sections.length - 1, false]]) {
            const rows = sweep(sections, lo, hi, 4)
            if (moving) {
                for (const [i, direction] of [[0, 1], [rows.length - 1, -1]]) {
                    const row = rows[i].slice()
                    row[0] += direction * 0.03
                    row[4] -= 0.075
                    row[5] *= 0.8
                    rows[i] = row
                }
            }
            const parent = moving ? elevon : ship
            loft(T, parent, side, rows, flap, skin, ([x, y, , hinge, tail, h], u, v) => {
                const z = hinge + (moving ? 0.041 : -0.006)
                const position = [side * x, y + h * v, z + (tail - z) * u]
                if (!moving) return position
                return [position[0] - side * x0, position[1] - y0, position[2] - z0 - 0.022]
            })
        }
        for (const index of [start, end]) {
            const [x, y, , z, , h] = sections[index]
            bearing(side * x, y, z + 0.026, h * 0.47, 0.106, black)
            bearing(side * x, y, z + 0.026, h * 0.53, 0.055, brass)
        }
        let fin
        if (glider) {
            // A swept ceramic blade rotates about its recessed axial spindle.
            fin = new T.Group()
            fin.position.set(side * 1.34, 0.06, 0.82)
            ship.add(fin)
            const foot = part(ship, new T.SphereGeometry(1, 16, 10), titanium, side * 1.34, 0.057, 0.81)
            foot.scale.set(0.128, 0.118, 0.68)
            part(ship, new T.CylinderGeometry(0.071, 0.071, 1.23, 12), brass, side * 1.34, 0.11, 0.91).rotation.x = Math.PI / 2
            for (const [radius, z, finish] of [[0.078, 1.502, titanium], [0.055, 1.536, brass], [0.031, 1.555, black]]) {
                part(ship, new T.CylinderGeometry(radius, radius, 0.042, 16), finish, side * 1.34, 0.11, z).rotation.x = Math.PI / 2
            }
            const blade = [
                [0, 0, brass], [0.052, 0.59, brass], [0.10, 0.75],
                [0.24, 1], [0.67, 0.65, brass], [0.70, 0.61],
                [1, 0], [0.70, -0.61, brass], [0.67, -0.65], [0.24, -1],
                [0.1, -0.75, brass], [0.052, -0.59, brass]
            ]
            loft(T, fin, 1, [
                [0, -0.66, 0.82, 0.083], [0.18, -0.43, 0.88, 0.086],
                [0.77, 0.32, 0.783, 0.057], [1.07, 0.606, 0.718, 0.035],
                [1.11, 0.667, 0.696, 0.019]
            ], blade, porcelain, ([height, front, back, width], u, v) =>
                [-width * v, height, front + (back - front) * u])
        } else {
            // Forks clear the ring races in front and behind. The outboard
            // bearing sits directly beneath the navigation light and trail.
            bearing(side * 1.55, -0.02, 0.56, 0.106, 0.135, titanium)
            for (const [z, r] of [[0.56, 0.052], [0.36, 0.094], [0.76, 0.094]]) {
                part(ship, new T.CylinderGeometry(r, r, z === 0.56 ? 0.68 : 0.092, 10), brass, side * 1.55, 0, z).rotation.x = Math.PI / 2
            }
            for (const face of [-1, 1]) {
                const arm = [
                    [1.515, 0.073, 0.095], [1.59, 0.079, 0.091],
                    [1.887, 0.044, 0.047], [2.13, 0.032, 0.038], [2.196, 0.023, 0.029]
                ]
                loft(T, ship, side, arm, flap, brass, ([x, h, w], u, v) =>
                    [side * x, v * h * 2.5, 0.56 + face * 0.21 + w * (2 * u - 1)])
                part(ship, new T.CylinderGeometry(0.052, 0.052, 0.073, 10), black, side * 1.785, 0, 0.56 + face * 0.165).rotation.x = Math.PI / 2
            }
            part(ship, new T.CylinderGeometry(0.035, 0.035, 0.426, 10), titanium, side * 2.18, 0, 0.56).rotation.x = Math.PI / 2
        }
        actuators.push({ axis, side, elevon, fin })
    }

    const races = []
    if (!glider) {
        // Turn the dial, flanges and counterweights from concentric sections.
        // Each rotating assembly uses just two finishes after batching.
        for (const outer of [true, false]) {
            const race = new T.Group()
            race.position.set(0, 0.02, 0.56)
            ship.add(race)
            races.push(race)
            const radius = outer ? 2.058 : 1.777
            const rim = outer ? brass : titanium, inlay = outer ? hull : trim
            const tau = Math.PI * 2
            function bezel(offset, depth, halfWidth, halfDepth, material, count = 1, duty = 1, phase = 0) {
                const r = radius + offset, w = halfWidth, d = halfDepth
                const section = [
                    [-w, -d * 0.61], [-w * 0.61, -d], [w * 0.61, -d], [w, -d * 0.61],
                    [w, d * 0.61], [w * 0.61, d], [-w * 0.61, d], [-w, d * 0.61], [-w, -d * 0.61]
                ].map(([x, y]) => new T.Vector2(r + x, y + depth))
                for (let i = 0; i < count; i++) {
                    const angle = (phase + i - duty / 2) * tau / count
                    const segments = Math.max(5, Math.ceil(80 * duty / count))
                    const geo = new T.LatheGeometry(section, segments, angle, tau * duty / count)
                    geo.rotateX(Math.PI / 2)
                    part(race, geo, material, 0, 0, 0)
                    if (duty < 1) {
                        const cap = new T.ShapeGeometry(new T.Shape(section))
                        cap.rotateX(Math.PI / 2)
                        part(race, cap, material, 0, 0, 0).rotation.z = angle - Math.PI / 2
                        const back = cap.clone().rotateX(Math.PI)
                        part(race, back, material, 0, 0, 0).rotation.z = angle + tau * duty / count - Math.PI / 2
                    }
                }
            }
            bezel(0, 0, outer ? 0.049 : 0.036, 0.064, rim)
            bezel(0, 0.061, 0.017, 0.012, inlay)
            bezel(0, -0.061, 0.017, 0.012, inlay)
            const toward = outer ? -1 : 1
            bezel(0.082 * toward, 0, 0.009, 0.017, rim)
            bezel(toward * 0.046, 0, 0.056, 0.079, inlay, 4, 0.133, 0.5)
            bezel(toward * 0.05, 0, 0.044, 0.088, rim, 4, 0.092, 0.5)
            for (let i = 0; i < 48; i++) {
                const angle = i * tau / 48
                const major = i % 4 === 0
                const r = radius + toward * (major ? 0.069 : 0.05)
                const mark = part(race, new T.BoxGeometry(major ? 0.097 : 0.045, major ? 0.029 : 0.015, 0.055),
                    rim, Math.cos(angle) * r, Math.sin(angle) * r, 0)
                mark.rotation.z = angle
                if (i % 12 === 6) {
                    for (const face of [-1, 1]) {
                        const pin = part(race, new T.CylinderGeometry(0.032, 0.032, 0.021, 8),
                            inlay, Math.cos(angle) * r, Math.sin(angle) * r, face * 0.092)
                        pin.rotation.x = Math.PI / 2
                    }
                }
            }
        }
    }
    let phase = 0
    return function update({ time, dt, power, flare, roll, pitch, reducedMotion }) {
        const motion = reducedMotion ? 0.16 : 1
        for (let i = 0; i < actuators.length; i++) {
            const { elevon, axis, side, fin } = actuators[i]
            const lift = motion * (0.34 * pitch + 0.29 * side * roll + 0.13 * flare)
            elevon.quaternion.setFromAxisAngle(axis, side * (0.063 - lift))
            if (fin) fin.rotation.z = -side * (0.513 + motion * (0.12 * power + 0.11 * flare + 0.14 * roll * side))
        }
        if (!glider) {
            phase += dt * motion * (0.33 + power * 0.54 + flare * 1.2)
            races[0].rotation.z = 0.12 + phase
            races[1].rotation.z = -0.08 - phase * 1.56
            const tilt = motion * (0.062 * Math.sin(time * 0.84) + 0.09 * pitch)
            races[0].rotation.x = 0.22 + tilt
            races[1].rotation.x = -0.18 - tilt * 0.82
        }
    }
}
