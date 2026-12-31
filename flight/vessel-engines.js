import {
    abs, cameraPosition, clamp, dot, exp, float, mix, modelWorldMatrixInverse,
    positionLocal, sin, smoothstep, uniform, vec2, vec3, vec4
} from 'three/tsl'

// All dimensions are local to the vessel. Keep the jets long and fine on the
// Dart and give the Glider a broad, elliptical ceramic bell.
const pods = {
    interceptor: { x: 0.92, y: -0.03, z: 1.8, length: 1.92, radius: 0.43, blades: 11, stretch: 1 },
    glider: { x: 0.82, y: -0.04, z: 1.72, length: 1.78, radius: 0.38, blades: 9, stretch: 0.88 },
    dart: { x: 0.46, y: -0.02, z: 2.02, length: 1.65, radius: 0.31, blades: 7, stretch: 1.2 }
}
const tau = 2 * Math.PI

// The box is just a depth-tested bound. Project a Gaussian along the view
// ray analytically in stretched jet coordinates. The closest point also gives
// us an axial coordinate for pressure cells and local heat refraction.
// No screen texture, camera-facing planes, raymarch loop or extra render pass.
function plasmaMaterial(T, tint, heat, flow, ripple) {
    const mat = new T.MeshBasicNodeMaterial({
        transparent: true, depthWrite: false, fog: false,
        blending: T.AdditiveBlending, toneMapped: false
    })
    const camera = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz
    const ray = camera.sub(positionLocal).normalize()
    function closest(center, scale) {
        const axis = vec3(1, 1, scale)
        const delta = vec3(0, 0, center).sub(positionLocal).mul(axis)
        const dir = ray.mul(axis)
        return positionLocal.add(ray.mul(dot(delta, dir).div(dot(dir, dir))))
    }
    const jet = closest(0.28, 0.84)
    const z = clamp(jet.z, 0, 1)
    const wave = z.mul(32).sub(flow)
    const eddies = vec2(sin(wave.add(jet.y.mul(5))), sin(wave.mul(1.5).add(jet.x.mul(6))))
    const offset = eddies.mul(z.mul(ripple))
    const q = jet.xy.add(offset)
    const shock = sin(z.mul(29).sub(z.mul(z).mul(6)).add(heat)).mul(0.5).add(0.5)
    const width = float(0.48).sub(z.mul(0.31)).sub(shock.mul(0.09))
    const radial = dot(q, q).div(width.mul(width))
    const stream = exp(radial.mul(-1.5)).mul(shock.mul(0.61).add(0.56))
    const sheath = exp(radial.mul(-0.36)).mul(0.34)
    const end = float(1).sub(smoothstep(0.24, 0.96, z))
    const root = smoothstep(-0.045, 0.08, jet.z)
    const trail = stream.add(sheath).mul(end).mul(root)
    const base = closest(0.055, 3.8).sub(vec3(0, 0, 0.055)).mul(vec3(1, 1, 3.8))
    const r2 = dot(base, base)
    const glow = exp(r2.mul(-1.38)).mul(0.23)
    const core = exp(r2.mul(-19)).mul(0.84)
    // Aft-on, shorten the projected trail and keep the vanes readable.
    const side = float(1).sub(abs(ray.z))
    const strength = trail.mul(side.mul(0.54).add(0.42)).mul(heat.mul(0.74).add(0.55))
    mat.colorNode = mix(uniform(tint), vec3(1), clamp(core.add(stream.mul(0.3)), 0, 0.94))
    mat.opacityNode = clamp(glow.add(core).add(strength), 0, 1)
    return mat
}

// Swept, pitched rotor blades and the tapered overlapping leaves on each
// variable-area nozzle. Stations specify radius, axial distance, twist and chord.
function vanes(T, count, side, stations) {
    const vertices = []
    for (let i = 0; i < count; i++) {
        let previous
        for (const [r, z, twist, chord, rake] of stations) {
            const angle = tau * i / count + side * twist
            const blade = [-1, 1].map(edge => {
                const a = angle + edge * chord * Math.PI / count
                return [r * Math.cos(a), r * Math.sin(a), z + edge * side * rake]
            })
            if (previous) {
                const [a, b] = previous, [c, d] = blade
                vertices.push(...a, ...c, ...d, ...a, ...d, ...b)
            }
            previous = blade
        }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.computeVertexNormals()
    return geo
}

export function buildEngines(T, ship, hullId, mats) {
    const cfg = pods[hullId] || pods.interceptor
    const { hull, trim, titanium, porcelain, black, brass, light, plasma } = mats
    const glider = hullId === 'glider'
    const dart = hullId === 'dart'
    const shell = glider ? porcelain : dart ? black : hull
    const heat = uniform(0), flow = uniform(0), ripple = uniform(0)
    const material = plasmaMaterial(T, plasma, heat, flow, ripple)
    const engines = []
    const radius = cfg.radius
    const depth = cfg.length / radius
    const flatten = glider ? 0.82 : 1
    const segments = dart ? 24 : 32

    for (const side of [-1, 1]) {
        const x = cfg.x * side
        function mount(obj) {
            obj.position.set(x, cfg.y, cfg.z)
            obj.scale.set(radius, radius * flatten, radius)
            ship.add(obj)
            return obj
        }
        function profile(mat, points, facets = segments) {
            const geo = new T.LatheGeometry(points.map(p => new T.Vector2(...p)), facets)
            geo.rotateX(Math.PI / 2)
            mount(new T.Mesh(geo, mat))
        }
        function rib(mat, a, r, z, w, h, length, pitch = 0) {
            const box = new T.BoxGeometry(w, h, length)
            box.rotateX(pitch)
            box.translate(0, r, z)
            box.rotateZ(a)
            mount(new T.Mesh(box, mat))
        }
        // Rolled intake lip, dark grille, armored shell with inlaid waist.
        profile(shell, [[0.56,-depth+0.17], [0.6,-depth], [0.72,-depth], [0.89,-depth+0.62],
            [1,-1.72], [0.94,-1.48], [0.86,-1.44]], glider ? 32 : 16)
        profile(black, [[0,-depth+0.21], [0.75,-depth+0.21], [0.82,-1.72], [0.91,-1.58],
            [0.91,-1.08], [1,-0.82], [0.98,-0.28], [0.8,-0.15], [0.72,-0.33], [0,-0.33]])
        profile(trim, [[0.56,-depth+0.22], [0.58,-depth+0.06], [0.61,-depth-0.015],
            [0.72,-depth-0.015], [0.76,-depth+0.12]])
        for (let i = -3; i <= 3; i++) {
            rib(titanium, 0, i * 0.15, -depth+0.11, 2 * Math.sqrt(0.35 - (i * 0.15) ** 2), 0.046, 0.07, 0.4)
        }
        // Proud service rails straddle a louvered dorsal recess. The ceramic
        // model carries two smaller banks, the narrow Dart a single gold spine.
        const slope = Math.atan(0.11 / (depth - 2.34))
        const center = (-depth + 0.62 - 1.72) / 2
        profile(titanium, [[0.875,-depth+0.5], [0.91,-depth+0.61], [0.91,-depth+0.69], [0.887,-depth+0.74]])
        for (const a of glider ? [-0.48, 0.48] : [0, -side * 1.38]) {
            const width = dart ? 0.28 : 0.42
            rib(black, a, 0.95, center, width, 0.035, 1.16, -slope)
            for (const offset of [-0.5, 0.5]) {
                rib(dart ? brass : titanium, a + width * offset, 0.95, center, 0.042, 0.078, 1.42, -slope)
            }
            for (let j = -3; j <= 3; j++) {
                const z = j * 0.151
                rib(j === -3 ? light : glider ? porcelain : titanium, a, 0.973 + z * slope,
                    center + z, width * 0.82, 0.048, 0.084, 0.46)
            }
        }
        // Short cooling channels alternate metal and illuminated slots.
        profile(titanium, [[0.95,-1.67], [1.01,-1.62], [1.01,-1.56], [0.9,-1.51]])
        profile(light, [[0.92,-1.39], [0.92,-1.24]])
        profile(brass, [[0.91,-1.21], [1,-1.13], [1,-1.06], [0.93,-1.02]])
        profile(shell, [[0.94,-1.05], [1.01,-0.87], [1.01,-0.41], [0.97,-0.27], [0.9,-0.26]])
        for (let i = 0; i < 16; i++) {
            const a = tau * i / 16
            rib(i % 4 ? titanium : trim, a, 0.953, -1.35, 0.16, 0.1, 0.47)
            rib(i % 4 ? black : brass, a, 1.01, -0.58, 0.085, 0.09, 0.62)
            if (!(i % 4)) {
                rib(brass, a, 1.021, -0.17, 0.15, 0.088, 0.31)
                rib(light, a, 0.985, -0.013, 0.076, 0.098, 0.05)
            }
        }
        // Diamond-turned aft rim, inset seal, luminous well and central spindle.
        profile(titanium, [[0.95,-0.38], [1.025,-0.29], [1.025,-0.15], [0.99,-0.08], [0.85,-0.08]])
        profile(trim, [[0.98,-0.11], [0.98,-0.046], [0.935,-0.012], [0.89,-0.046], [0.89,-0.11]])
        profile(black, [[0.89,-0.09], [0.76,-0.09], [0.74,-0.32]])
        profile(brass, [[0.767,-0.11], [0.743,-0.12], [0.74,-0.21]])
        profile(light, [[0.745,-0.31], [0.32,-0.31]])
        profile(brass, [[0.33,-0.31], [0.31,-0.09], [0.27,-0.035], [0.21,-0.035], [0.19,-0.1]])
        profile(light, [[0.21,-0.085], [0,-0.085]])

        const rotor = mount(new T.Group())
        rotor.add(new T.Mesh(vanes(T, cfg.blades, side, [
            [0.28,-0.14,0,0.76,0.03], [0.47,-0.16,0.09,0.59,0.05], [0.735,-0.23,0.41,0.41,0.035]
        ]), dart ? brass : titanium))
        const bell = mount(new T.Group())
        const leaves = new T.Mesh(vanes(T, glider ? 12 : 16, side, [
            [0.702,0.04,0,0.84,0.008], [0.654,0.225,0,0.85,0.025], [0.718,0.23,0,0.88,0.025],
            [0.805,0.07,0,0.92,0.018], [0.855,-0.15,0,0.95,0.008]
        ]), glider ? porcelain : dart ? trim : titanium)
        bell.add(leaves)
        const jet = new T.Mesh(new T.BoxGeometry(3.8, 3.8, 1).translate(0, 0, 0.5), material)
        jet.position.z = 0.09
        bell.add(jet)
        engines.push({ side, rotor, bell, jet, leaves })
    }

    let rpm = 0, angle = 0
    return function update({ dt = 1 / 60, power = 0, flare = 0, roll = 0, pitch = 0, reducedMotion, region }) {
        const step = Math.min(0.1, Math.max(0, dt))
        const throttle = Math.min(1.8, Math.max(0, power + flare * 0.65)) / 1.8
        rpm += (throttle - rpm) * (1 - Math.exp(-step * 8))
        if (!reducedMotion) {
            angle = (angle + step * (1.15 + 8.2 * rpm)) % tau
            flow.value = (flow.value + step * (9 + 16 * rpm)) % (tau * 100)
        }
        heat.value = throttle
        ripple.value = reducedMotion ? 0 : (0.056 + 0.073 * throttle) * (region === 'ink' ? 1.32 : 1)
        for (const { side, rotor, bell, leaves, jet } of engines) {
            rotor.rotation.z = angle * side
            bell.rotation.x = Math.max(-0.16, Math.min(0.16, pitch * 0.36 + side * roll * 0.14))
            bell.rotation.y = Math.max(-0.14, Math.min(0.14, roll * 0.18))
            const opening = 0.95 + rpm * 0.09
            leaves.scale.set(opening, opening, 1.05 + 0.64 * rpm)
            const width = opening * (1 + flare * 0.12)
            jet.scale.set(width, width, cfg.stretch * (1.94 + throttle * 8.1))
        }
    }
}
