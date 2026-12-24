// The 004 station's core: an imagined model of the water in THE LIVING ENCYCLOPEDIA.
//
// A thin sheet of water in front of a round stone. The light between them gathers into one word, comes
// apart, and gathers into the next. In the artwork the shape of the surface is computed so that the light
// itself draws the writing; here the waves only move a drawn word and the net of light around it, and it
// carries no live data. Three draw calls, no per-frame allocation.
import * as T from 'three/webgpu'
import { Fn, cameraPosition, cos, dot, float, max, mix, normalWorld, positionLocal, positionWorld, pow, sin, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'

// "Word", in four of the languages an encyclopedia is written in.
const WORDS = ['word', 'palabra', '\u0441\u043b\u043e\u0432\u043e', '\u8a00\u8449']
const HOLD = 7 // seconds each one takes, from gathering to coming apart

function writing() {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 880
    const g = c.getContext('2d')
    g.fillStyle = '#000'
    g.fillRect(0, 0, c.width, c.height)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    WORDS.forEach((w, i) => {
        let size = 184
        do { g.font = `500 ${size}px Georgia, "Times New Roman", serif`; size -= 4 } while (size > 40 && g.measureText(w).width > 440)
        g.fillText(w, 256, i * 220 + 112)
    })
    const t = new T.CanvasTexture(c)
    t.generateMipmaps = false
    t.minFilter = T.LinearFilter
    return t
}

export function createWaterWrites({ radius = 3.0, gap = 2.4, rings = 14, segments = 56 } = {}) {
    const group = new T.Group()
    const time = uniform(0)
    const calm = uniform(1) // 1: the light is gathered into the word. 0: it has come apart.
    const row = uniform(0)
    const words = writing()

    // The slope of the water at a place on the disc (-1..1), from four crossing waves.
    const slope = Fn(([p]) => {
        const a = cos(p.x.mul(3.1).add(p.y.mul(1.7)).add(time.mul(1.1)))
        const b = cos(p.x.mul(-2.3).add(p.y.mul(3.7)).add(time.mul(0.83)).add(1.9))
        const c = cos(p.x.mul(5.3).sub(p.y.mul(4.1)).sub(time.mul(1.37)))
        const d = cos(p.x.mul(1.3).add(p.y.mul(6.7)).sub(time.mul(1.61)).add(4.2))
        return vec2(a.mul(3.1).sub(b.mul(2.3)).add(c.mul(2.6)).add(d.mul(0.6)), a.mul(1.7).add(b.mul(3.7)).sub(c.mul(2.0)).add(d.mul(3.3))).mul(0.1)
    })

    const stoneMat = new T.MeshBasicNodeMaterial({ side: T.FrontSide })
    stoneMat.colorNode = Fn(() => {
        const p = uv().sub(0.5).mul(2)
        const s = slope(p)
        const loose = float(1).sub(calm)
        // Where the light comes from: straight through when gathered, thrown aside by the waves when not.
        const q = p.add(s.mul(loose.mul(0.9).add(0.022)))
        const up = q.y.mul(1.3) // in rows of the drawing; each row holds one word
        const inside = float(1).sub(smoothstep(0.42, 0.48, up.abs())).mul(float(1).sub(smoothstep(0.8, 0.88, q.x.abs())))
        const word = texture(words, vec2(q.x.mul(0.56).add(0.5), float(1).sub(row.add(0.5).sub(up).mul(0.25)))).r.mul(inside)
        // The net of light on the floor of a pool: bright where neighbouring rays meet.
        const n1 = float(1).sub(sin(p.x.mul(6.1).add(s.x.mul(5)).add(time.mul(0.5))).add(sin(p.y.mul(6.7).add(s.y.mul(5)).sub(time.mul(0.42)))).mul(0.5).abs())
        const net = pow(max(n1, 0.0001), 7)
        const edge = float(1).sub(smoothstep(0.86, 1, p.length()))
        const stone = vec3(0.012, 0.03, 0.032).mul(edge.mul(0.75).add(0.35))
        const light = vec3(1.0, 0.94, 0.78)
        return stone.add(vec3(0.10, 0.22, 0.19).mul(net).mul(loose.mul(0.75).add(0.22)).mul(edge)).add(light.mul(word).mul(calm.mul(1.5).add(0.14)))
    })()
    const stone = new T.Mesh(new T.CircleGeometry(radius, segments), stoneMat)
    stone.position.z = -gap / 2

    // The light on its way down, seen from the side.
    const shaftMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })
    const shaft = new T.Mesh(new T.CylinderGeometry(radius * 0.985, radius * 0.985, gap, segments, 1, true), shaftMat)
    shaft.rotation.x = Math.PI / 2
    const rays = Fn(() => {
        const a = uv().x.mul(Math.PI * 2)
        const r = sin(a.mul(11).add(time.mul(0.31))).add(sin(a.mul(17).sub(time.mul(0.23)))).add(sin(a.mul(29).add(time.mul(0.17)))).div(3)
        return pow(max(r.mul(0.5).add(0.5), 0.0001), 3)
    })()
    shaftMat.colorNode = vec3(0.62, 0.9, 0.8)
    shaftMat.opacityNode = rays.mul(0.26).add(0.03)

    // The sheet of water itself.
    const waterMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })
    const water = new T.Mesh(new T.RingGeometry(0.02, radius, segments, rings), waterMat)
    water.position.z = gap / 2
    const height = Fn(() => {
        const p = positionLocal.xy.div(radius)
        const h = sin(p.x.mul(3.1).add(p.y.mul(1.7)).add(time.mul(1.1))).add(sin(p.x.mul(-2.3).add(p.y.mul(3.7)).add(time.mul(0.83)).add(1.9))).add(sin(p.x.mul(5.3).sub(p.y.mul(4.1)).sub(time.mul(1.37))).mul(0.5))
        return h.mul(float(1).sub(calm).mul(0.06).add(0.022))
    })()
    waterMat.positionNode = vec3(positionLocal.x, positionLocal.y, positionLocal.z.add(height))
    waterMat.colorNode = Fn(() => {
        const p = positionLocal.xy.div(radius)
        const s = slope(p)
        const glint = pow(max(s.x.mul(0.8).add(s.y.mul(0.6)), 0.0001), 5).mul(1.8)
        return mix(vec3(0.42, 0.78, 0.7), vec3(1.0, 0.97, 0.86), glint.clamp(0, 1))
    })()
    waterMat.opacityNode = Fn(() => {
        const p = positionLocal.xy.div(radius)
        const s = slope(p)
        const glint = pow(max(s.x.mul(0.8).add(s.y.mul(0.6)), 0.0001), 5)
        const facing = dot(normalWorld.normalize(), cameraPosition.sub(positionWorld).normalize()).abs()
        const rim = smoothstep(0.93, 1, p.length())
        return glint.mul(0.34).add(pow(float(1).sub(facing).max(0.0001), 3).mul(0.3)).add(rim.mul(0.75)).add(0.035)
    })()

    group.add(stone, shaft, water)
    let clock = 1.2
    return {
        group,
        /** Seconds since the last frame. */
        tick(dt) {
            clock = (clock + dt) % (HOLD * WORDS.length)
            const at = (clock % HOLD) / HOLD
            const k = Math.min(1, Math.min(at, 1 - at) / 0.24)
            calm.value = k * k * (3 - 2 * k)
            row.value = Math.floor(clock / HOLD)
            time.value = (time.value + dt) % 1000
        }
    }
}
