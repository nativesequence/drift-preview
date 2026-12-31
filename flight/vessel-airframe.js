// Ship space uses metres, forward is -Z. Each half of the spine is lofted
// from the cockpit seal to the chine, then down to the centre of the keel.
const hulls = {
    interceptor: { y: .34, z: -.65, rx: .46, rz: 1.21, nose: -3.75, tail: 1.86, beam: .93, depth: .39 },
    glider: { y: .31, z: -1.02, rx: .405, rz: 1.45, nose: -4.25, tail: 2.18, beam: .78, depth: .32 },
    dart: { y: .25, z: -1.18, rx: .305, rz: 1.34, nose: -4.75, tail: 2.45, beam: .53, depth: .265 }
}

function plate(T, parent, material, cols, rows, surface) {
    const positions = [], indices = []
    for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
            positions.push(...surface(i / cols, j / rows))
            if (i && j) {
                const a = j * (cols + 1) + i, b = a - cols - 1
                indices.push(b - 1, a - 1, b, b, a - 1, a)
            }
        }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    parent.add(new T.Mesh(geometry, material))
}

function tube(T, parent, mat, points, radius) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    parent.add(new T.Mesh(new T.TubeGeometry(path, points.length * 2, radius, 6, false), mat))
}

function inset(T, parent, mat, xyz, w, h, d) {
    const p = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    p.position.set(...xyz)
    parent.add(p)
    return p
}

// Hull number stamped into the curved sill on either side of the pilot.
// Vector cuts keep the plate legible in macro views without a decal texture.
function makerPlate(T, ship, m, side, skin, id) {
    const surface = (u, v, depth) => {
        const n = 30 + 5 * (side > 0 ? 1 - u : u)
        const t = .035 + v * .153
        const i = Math.floor(n)
        const a = skin(t, i, depth), b = skin(t, i + 1, depth)
        return a.map((x, k) => T.MathUtils.lerp(x, b[k], n - i))
    }
    plate(T, ship, m.brass, 10, 6, (u, v) => surface(u, v, .008))
    plate(T, ship, m.black, 10, 6, (u, v) => surface(.016 + .968 * u, .07 + .86 * v, .011))
    const paths = {
        T: ['0020', '1014'], U: ['00042420'], '-': ['0222'],
        0: ['0020240400'], 1: ['011014', '0424'], 2: ['002022020424'], 3: ['00202404', '0222']
    }
    const serial = id === 'glider' ? 'TU-02' : id === 'dart' ? 'TU-03' : 'TU-01'
    for (let j = 0; j < serial.length; j++) {
        for (const path of paths[serial[j]]) {
            for (let k = 2; k < path.length; k += 2) {
                const x = Math.min(path[k - 2], path[k]), y = Math.min(path[k - 1], path[k + 1])
                const w = Math.abs(path[k - 2] - path[k]), h = Math.abs(path[k - 1] - path[k + 1])
                plate(T, ship, m.porcelain, 2, 2, (u, v) => surface(
                    .097 + .174 * j + .052 * (x + u * (w + .41)),
                    .21 + .13 * (y + v * (h + .46)), .014))
            }
        }
    }
}

export function buildSpine(T, ship, id, m) {
    const { y, z, rx, rz, nose, tail, beam, depth } = hulls[id]
    const { lerp, smoothstep } = T.MathUtils
    const glider = id === 'glider', dart = id === 'dart'
    const start = z - rz, end = z + rz
    function section(at) {
        const window = Math.sqrt(Math.max(0, 1 - ((at - z) / rz) ** 2))
        const fore = Math.max(0, (start - at) / (start - nose))
        const aft = Math.max(0, (at - end) / (tail - end))
        const width = beam * (.43 + .57 * smoothstep(at, start - .45, end))
            * (1 - fore) ** (dart ? 1.2 : .76) * (1 - aft ** 1.8 * .83) + .014
        const deck = y * (1 - fore ** 1.5) * (1 - .89 * aft ** 1.7) + aft * (.17 - .09 * aft)
        return {
            edge: rx * window, width: Math.max(width, rx * window + .18 * (1 - fore) * (1 - aft)),
            deck, keel: -depth * (1 - fore) * (1 - .84 * aft ** 1.75)
        }
    }

    const stations = []
    for (let i = 0; i < 12; i++) stations.push(lerp(nose, start, i / 12))
    for (let i = 0; i < 37; i++) stations.push(z - Math.cos(i * Math.PI / 36) * rz)
    for (let i = 1; i <= 16; i++) stations.push(lerp(end, tail, i / 16))
    const sections = stations.map(section)
    for (const side of [-1, 1]) {
        function skin(t, n, lift = 0) {
            const { edge, width, deck, keel } = sections[n]
            const f = t * Math.PI
            const profile = Math.sin(f) ** (glider ? .85 : .69)
            const x = t < .5 ? lerp(edge, width, profile) : width * profile
            const cy = Math.cos(f)
            const height = lerp(keel, deck, .5 + Math.sign(cy) * Math.abs(cy) ** .78 * .5)
            return [side * (x + Math.sin(f) * lift), height + cy * lift, stations[n]]
        }
        const strip = (mat, a, b, from, to, lift = 0, cols = 2) => {
            plate(T, ship, mat, cols, to - from, (u, v) =>
                skin(lerp(a, b, u), from + Math.round((to - from) * v), lift))
        }
        // Continuous dark pressure vessel is visible through the relief cuts.
        strip(m.black, 0, 1, 0, 64, -.009, 24)
        for (const [lo, hi, finish] of [[0, .24, m.hull], [.25, .58, m.hull], [.59, .73, m.titanium], [.74, 1, m.hull]]) {
            strip(finish, lo, hi, 0, 64, .001, 8)
        }
        strip(m.trim, .222, .237, 2, 58, .005)
        strip(m.brass, .603, .62, 5, 60, .004)
        strip(m.titanium, 0, .14, 0, 8, .006)
        strip(m.trim, .002, .064, 1, 11, .012)
        makerPlate(T, ship, m, side, skin, id)
        // Segmented shoulders, exposed titanium edges, tiny flush locks.
        for (const n of [7, 19, 29, 41, 49, 54, 59, 62]) {
            plate(T, ship, m.black, 11, 1, (u, v) => {
                const p = skin(.015 + u * .559, n, .006)
                p[2] += v * .012
                return p
            })
            const rivet = new T.Mesh(new T.SphereGeometry(.017, 7, 4), m.titanium)
            rivet.position.set(...skin(.18, n, .005))
            ship.add(rivet)
        }
        // Armoured banks around an exposed cooling spine.
        strip(m.titanium, .056, .156, 49, 61, .026, 5)
        strip(m.trim, .15, .164, 49, 61, .027)
        tube(T, ship, m.brass, [48, 50, 53, 57, 60, 62].map(n => skin(.095, n, .036)), .019)
        for (let i = 0; i < 8; i++) {
            const u = (i + .8) / 10
            const at = lerp(end, tail, u)
            const s = section(at)
            const vent = inset(T, ship, i === 0 ? m.trim : m.black, [side * s.width * .24, s.deck + .018, at],
                s.width * .345, .054, dart ? .075 : .064)
            vent.rotation.set(.25, side * .32, -side * .15)
            const rib = inset(T, ship, m.titanium, [side * s.width * .24, s.deck + .048, at - .022],
                s.width * .32, .013, .032)
            rib.rotation.copy(vent.rotation)
        }
        // Knife edge on the Calligrapher doubles as a dorsal stabilizer.
        if (dart) {
            for (const sign of [1, -1]) {
                const root = sign === 1 ? .13 : -.1
                const tip = sign === 1 ? 1.02 : -.76
                const fin = (u, v, offset = 0) => [
                    side * (.079 * (1 - v) * (.25 + .75 * Math.sin(Math.PI * u)) + .006 + offset),
                    lerp(root, tip, v), lerp(lerp(.14, 1.28, v), lerp(2.2, 1.58, v), u)
                ]
                plate(T, ship, sign === 1 ? m.hull : m.titanium, 9, 5, fin)
                plate(T, ship, m.trim, 2, 6, (u, v) => fin(u * .105, v, .003))
                plate(T, ship, m.brass, 8, 1, (u, v) => fin(u, .91 + v * .09, .004))
            }
        }
    }
    // Rear pressure bulkhead and a recessed optical line.
    const rear = section(tail)
    inset(T, ship, m.black, [0, .018, tail], rear.width * 1.68, .124, .036)
    inset(T, ship, m.brass, [0, .076, tail + .014], rear.width * 1.72, .018, .028)
    inset(T, ship, m.light, [0, .021, tail + .021], rear.width * 1.2, .017, .01)
    const probe = new T.Mesh(new T.SphereGeometry(.026, 10, 6), m.trim)
    probe.position.z = nose
    ship.add(probe)
}

// The interceptor's delta has a compound leading bevel, a pair of canted
// tails and two independent elevons. All hinge axes follow the swept seam.
export function interceptorWings(T, ship, m) {
    const { lerp } = T.MathUtils
    const flaps = []
    for (const side of [-1, 1]) {
        const wing = (u, v, face = 1, lift = 0) => {
            const x = .39 + 2.66 * u
            const a = lerp(-2.2, 1.475, u)
            const b = lerp(1.01, 1.966, u)
            const y = -.06 - .11 * u + (.078 + .098 * (1 - u)) * Math.sin(v * Math.PI) * (1 - .68 * u)
            const t = (.161 - .115 * u) * (.2 + .8 * Math.sin(Math.PI * v) ** .43)
            return [side * x, y + face * (t + lift), lerp(a, b, v)]
        }
        const band = (mat, u0, u1, v0, v1, face, lift = 0, rows = 4) => {
            plate(T, ship, mat, Math.max(2, Math.ceil(20 * (u1 - u0))), rows,
                (s, t) => wing(lerp(u0, u1, s), lerp(v0, v1, t), face, lift))
        }
        for (const f of [1, -1]) {
            band(m.black, 0, 1, 0, .824, f, -.01, 22)
            band(m.trim, 0, 1, 0, .061, f, .003)
            band(m.hull, 0, 1, .063, .38, f, 0, 8)
            band(m.titanium, 0, .22, .386, .81, f)
            band(m.hull, .225, .59, .386, .81, f)
            band(m.hull, .595, 1, .386, .81, f)
            band(m.titanium, .02, 1, .807, .82, f)
            band(m.trim, .32, .96, .786, .796, f, .005)
            band(m.hull, 0, .39, .82, 1, f)
            band(m.trim, .951, .976, .08, .83, f, .012, 12)
        }
        for (const v of [0, .824, 1]) plate(T, ship, v ? m.titanium : m.trim, 16, 1,
            (u, y) => wing(v === 1 ? u * .39 : u, v, y * 2 - 1))
        plate(T, ship, m.trim, 1, 12, (u, v) => wing(1, v * .824, 2 * u - 1))
        plate(T, ship, m.trim, 1, 6, (u, v) => wing(.39, .824 + v * .176, 2 * u - 1))
        // The two upper strakes follow the wing's camber.
        band(m.trim, .36, .935, .19, .232, 1, .009)
        band(m.brass, .38, .93, .249, .258, 1, .008)
        for (let k = 0; k < 5; k++) {
            const u = .61 + k * .06
            band(m.black, u, u + .039, .446, .68, 1, .008)
            band(m.titanium, u, u + .039, .443, .486, 1, .013)
        }
        // Inset inspection fasteners.
        for (let j = 0; j < 10; j++) {
            const p = wing(.405 + j * .055, .731, 1, .008)
            const screw = new T.Mesh(new T.CylinderGeometry(.015, .018, .009, 6), m.brass)
            screw.position.set(...p)
            ship.add(screw)
        }
        const flap = new T.Group()
        const origin = new T.Vector3(...wing(.38, .824))
        const end = new T.Vector3(...wing(1, .824))
        const axis = end.sub(origin).normalize()
        flap.position.copy(origin)
        ship.add(flap)
        function elevon(s, t, face) {
            const p = wing(lerp(.396, .997, s), lerp(.831, 1, t), face)
            return [p[0] - origin.x, p[1] - origin.y, p[2] - origin.z]
        }
        for (const face of [1, -1]) {
            plate(T, flap, m.titanium, 18, 6, (s, t) => elevon(s, t, face))
            const edge = face > 0 ? 1 : 0
            plate(T, flap, m.titanium, 18, 1, (s, t) => elevon(s, edge, 2 * t - 1))
            plate(T, flap, m.titanium, 1, 6, (s, t) => elevon(edge, t, 2 * s - 1))
        }
        flaps.push({ flap, axis, side })
        // Two milled faces taper to a polished cap. A dark split separates
        // the inner load-bearing spar from the movable rudder.
        const fin = (u, h, sign, lift = 0) => [
            side * (1.145 + h * .334 + .082 * u + sign * ((1 - h) * .07 * Math.sin(u * Math.PI) + .016 + lift)),
            .09 + .947 * h, lerp(.18 + h * 1.075, 1.603 - h * .056, u)
        ]
        for (const sign of [-1, 1]) {
            plate(T, ship, m.hull, 10, 6, (u, h) => fin(u, h, sign))
            plate(T, ship, m.trim, 3, 6, (u, h) => fin(u * .195, h, sign, .006))
            plate(T, ship, m.trim, 8, 2, (u, h) => fin(u, h * .136 + .864, sign, .006))
            plate(T, ship, m.black, 2, 3, (u, h) => fin(.75 + u * .021, .12 + h * .71, sign, .006))
            plate(T, ship, m.porcelain, 4, 2, (u, h) => fin(.26 + u * .416, .65 + h * .046, sign, .007))
        }
        for (const u of [0, 1]) plate(T, ship, m.trim, 1, 6, (s, h) => fin(u, h, s * 2 - 1))
        plate(T, ship, m.brass, 10, 1, (u, s) => fin(u, 1, 2 * s - 1))
    }
    return ({ roll, pitch, flare }) => {
        for (const { flap, axis, side } of flaps) {
            flap.quaternion.setFromAxisAngle(axis, side * (pitch * .25 + flare * .07) + roll * .33)
        }
    }
}
