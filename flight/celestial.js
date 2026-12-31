// Shared spherical atmosphere. Bake periodic turbulence once, then sample it
// at several scales in TSL. No external skybox, frame buffers or noise passes.
import * as T from 'three/webgpu'
import {
    Fn, abs, cameraPosition, dot, exp, float, max, mix, normalWorld, positionLocal,
    positionWorld, pow, sin, smoothstep, texture, time, vec2, vec3
} from 'three/tsl'

let field
function turbulence() {
    if (field) return field
    const n = 512
    const data = new Uint8Array(n * n * 4)
    const values = new Float32Array(n * n)
    let seed = 5983
    for (let i = 0; i < values.length; i++) values[i] = (seed = seed * 16807 % 2147483647) / 2147483647
    function noise(x, y, step) {
        const ix = x & -step, iy = y & -step
        const x1 = (ix + step) % n, y1 = (iy + step) % n
        let u = (x - ix) / step, v = (y - iy) / step
        u *= u * (3 - 2 * u)
        v *= v * (3 - 2 * v)
        return (1 - v) * (values[iy*n+ix] * (1-u) + values[iy*n+x1] * u) +
            v * (values[y1*n+ix] * (1-u) + values[y1*n+x1] * u)
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let t = 0, a = 0.41
        for (let step = 64; step; step >>= 1) {
            t += (noise(x, y, step) - 0.5) * a
            a *= 0.64
        }
        const i = (y * n + x) * 4
        data[i] = T.MathUtils.clamp(128 + 355 * t, 0, 255)
        data[i+1] = noise(x, y, 32) * 255
        data[i+2] = values[i/4] * 255
        data[i+3] = 255
    }
    field = new T.DataTexture(data, n, n)
    field.wrapS = field.wrapT = T.RepeatWrapping
    field.generateMipmaps = true
    field.minFilter = T.LinearMipmapLinearFilter
    field.magFilter = T.LinearFilter
    field.needsUpdate = true
    return field
}

export function firmament(radius, overdrive = float(0)) {
    const mat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false })
    const tex = turbulence()
    mat.colorNode = Fn(() => {
        const d = positionLocal.normalize()
        const p = d.xy.add(d.z.mul(vec2(0.18, 0.12)))
        const drift = time.mul(0.00065)
        const cloud = texture(tex, p.mul(0.63).add(drift))
        const dust = texture(tex, p.mul(1.8).add(cloud.rg.mul(0.09)).sub(drift))
        const grain = texture(tex, p.mul(5.9).add(dust.rg.mul(0.06)))
        const f = cloud.r.mul(0.48).add(dust.r.mul(0.35)).add(grain.r.mul(0.17))
        const curve = dot(d, vec3(-0.5, 0.84, -0.024))
            .add(cloud.g.sub(0.5).mul(0.08)).add(f.sub(0.5).mul(0.42))
        const haze = exp(abs(curve).mul(-4))
        const thread = exp(abs(curve.add(0.046)).mul(-16))
        const core = pow(max(f, 0.0001), 3.5).mul(haze.mul(0.65).add(thread.mul(2.5)))
        const vein = smoothstep(0.006, 0.07, abs(curve))
        const amber = smoothstep(-0.18, 0.56, d.x.add(cloud.r.mul(0.6)).sub(0.21))
        const tint = mix(vec3(0.055, 0.29, 0.52), vec3(0.94, 0.33, 0.106), amber)
        const stars = smoothstep(0.81, 1, grain.b).mul(0.09).mul(haze)
        const space = vec3(0.002, 0.004, 0.011).add(vec3(0.026, 0.048, 0.1).mul(haze).mul(f))
        const flame = mix(tint, vec3(0.44, 0.87, 0.92), overdrive.mul(0.62))
        return space.add(flame.mul(core).mul(vein.mul(0.93).add(0.07)).mul(overdrive.add(1))).add(stars)
    })()
    const mesh = new T.Mesh(new T.SphereGeometry(radius, 44, 32), mat)
    mesh.renderOrder = -5
    return mesh
}

// Dusk side stays deep blue. Grazing sunlight scatters through a thin limb.
// A separate inclined disk lets the planet occult its own rings.
export function gasGiant(parent, x, y, z, radius) {
    const root = new T.Group()
    root.position.set(x, y, z)
    root.rotation.z = 0.32
    parent.add(root)
    const tex = turbulence()
    const sun = vec3(0.93, 0.32, -0.26).normalize()
    const skin = new T.MeshBasicNodeMaterial()
    skin.colorNode = Fn(() => {
        const d = positionLocal.normalize()
        const n = normalWorld.normalize()
        const view = cameraPosition.sub(positionWorld).normalize()
        const storm = texture(tex, d.xy.mul(vec2(0.25, 0.68)).add(d.z.mul(0.1)))
        const v = d.y.mul(9).add(storm.r.mul(0.27)).add(storm.g.mul(0.21))
        const strata = texture(tex, vec2(d.x.mul(0.12), v.mul(0.41)))
        const belt = sin(v.mul(2.85).add(strata.r)).mul(0.12).add(0.4)
            .add(strata.r.mul(0.36)).add(sin(v.mul(88)).mul(0.03))
        const ivory = mix(vec3(0.12, 0.049, 0.041), vec3(1.0, 0.72, 0.44), smoothstep(0.27, 0.88, belt))
        const light = dot(n, sun)
        const scattering = pow(max(float(0.0001), float(1).sub(dot(n, view))), 6)
        return ivory.mul(smoothstep(-0.27, 0.91, light)).mul(0.86)
            .add(vec3(0.005, 0.011, 0.026).mul(belt.add(0.35)))
            .add(vec3(0.52, 0.8, 1.0).mul(scattering).mul(smoothstep(-0.75, 0.65, light).add(0.06)))
    })()
    root.add(new T.Mesh(new T.SphereGeometry(radius, 96, 64), skin))
    const ring = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false })
    ring.forceSinglePass = true
    const nr = positionLocal.xy.length().div(radius)
    const stripes = texture(tex, vec2(nr.mul(0.8), 0.31)).r
    const light = smoothstep(-0.9, 0.55, positionLocal.x.div(radius))
    ring.colorNode = mix(vec3(0.18, 0.12, 0.09), vec3(0.96, 0.79, 0.61), stripes).mul(light.mul(0.94).add(0.06))
    ring.opacityNode = smoothstep(1.16, 1.48, nr).mul(float(1).sub(smoothstep(1.89, 2.27, nr)))
        .mul(smoothstep(0.019, 0.025, abs(nr.sub(1.73)))).mul(stripes.mul(0.73).add(0.14))
        .mul(sin(nr.mul(390)).mul(0.2).add(0.81))
    const disk = new T.Mesh(new T.RingGeometry(radius * 1.16, radius * 2.27, 144), ring)
    disk.rotation.x = 1.39
    root.add(disk)
    return root
}
