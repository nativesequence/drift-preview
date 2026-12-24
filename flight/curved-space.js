// The 004 station's core: an imagined model of the space THE LIVING ENCYCLOPEDIA is set in.
//
// Three nested tori of the 3-sphere, each ruled by lines that never cross (Hopf fibres), turned in
// four dimensions and seen in perspective from a point just outside the sphere. As they turn, the
// inner torus becomes the outer one. The geometry is computed; the marks along the lines stand for
// writing and carry no live data. One draw call, no per-frame allocation.
import * as T from 'three/webgpu'
import { Fn, attribute, cos, float, floor, fract, mix, sin, smoothstep, step, uniform, varying, vec3, vec4 } from 'three/tsl'

const TAU = Math.PI * 2
const EYE = 1.16 // distance of the four-dimensional viewpoint; the model never grows past 1 / sqrt(EYE^2 - 1)
const PAGES = [0.42, Math.PI / 4, 1.15] // how far each torus lies from the first axis, in radians

export function createCurvedSpace({ size = 2.0, rows = 40, steps = 64 } = {}) {
    const count = PAGES.length * rows
    const line = new Float32Array(count * (steps + 1) * 2 * 4) // page angle, row angle, place along the row, row id
    const index = new Uint16Array(count * steps * 6)
    let v = 0
    let k = 0
    for (let p = 0; p < PAGES.length; p++) {
        for (let r = 0; r < rows; r++) {
            const first = v / 4
            for (let s = 0; s <= steps; s++) {
                for (const side of [-0.17, 0.17]) {
                    line[v++] = PAGES[p]
                    line[v++] = ((r + side) / rows) * TAU
                    line[v++] = (s / steps) * TAU
                    line[v++] = p * rows + r
                }
            }
            for (let s = 0; s < steps; s++) {
                const a = first + s * 2
                index[k++] = a; index[k++] = a + 1; index[k++] = a + 2
                index[k++] = a + 1; index[k++] = a + 3; index[k++] = a + 2
            }
        }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('line', new T.BufferAttribute(line, 4))
    // three needs a position to count vertices by; the shader replaces it.
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array((v / 4) * 3), 3))
    geometry.setIndex(new T.BufferAttribute(index, 1))
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), (size * 1.02) / Math.sqrt(EYE * EYE - 1))

    const turn = uniform(0.6)
    const flow = uniform(0)
    const L = attribute('line', 'vec4')

    const material = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })
    const placed = Fn(() => {
        const u = L.z
        const w = L.y.add(u)
        // A point of the unit 3-sphere, on its fibre.
        const a = cos(L.x).mul(cos(w))
        const b = cos(L.x).mul(sin(w))
        const c = sin(L.x).mul(cos(u))
        const d = sin(L.x).mul(sin(u))
        // Turned in the plane of the first and fourth axes, then seen in perspective.
        const x = a.mul(cos(turn)).sub(d.mul(sin(turn)))
        const h = a.mul(sin(turn)).add(d.mul(cos(turn)))
        return vec4(vec3(x, c, b).mul(float(size).div(float(EYE).sub(h))), h)
    })()
    material.positionNode = placed.xyz
    const near = varying(placed.w, 'vNear')
    const mark = varying(vec4(L.z.div(TAU), L.w, L.x, 0), 'vMark')
    const ink = Fn(() => {
        // Words and gaps of uneven length, sliding slowly along their line.
        const row = floor(mark.y.add(0.5))
        const at = mark.x.add(flow.mul(fract(row.mul(0.618)).mul(0.6).add(0.4))).mul(9).add(row.mul(3.7))
        const word = floor(at)
        const long = fract(sin(word.mul(12.9898).add(row.mul(78.233))).mul(43758.5453))
        const on = step(fract(at), long.mul(0.6).add(0.25))
        const bright = step(0.95, fract(long.mul(7.31)))
        const page = smoothstep(0.42, 1.15, mark.z)
        const tone = mix(vec3(0.16, 0.72, 0.56), vec3(0.36, 0.28, 0.92), page)
        const col = mix(tone, vec3(1.0, 0.97, 0.88), bright)
        // The far side of the sphere is drawn small, so it is dimmed to keep the centre from burning out.
        const depth = smoothstep(-1.0, 0.8, near).mul(0.8).add(0.2)
        return vec4(col, on.mul(mix(float(0.42), float(0.95), bright)).mul(depth).add(0.03))
    })()
    material.colorNode = ink.rgb
    material.opacityNode = ink.a

    const mesh = new T.Mesh(geometry, material)
    return {
        mesh,
        /** Seconds since the last frame. */
        tick(dt) {
            turn.value = (turn.value + dt * 0.32) % TAU
            flow.value = (flow.value + dt * 0.012) % 1000
        }
    }
}
