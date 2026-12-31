// Local reflection lighting for the three vessels. The distant light sources
// are projected once into a small HDR panorama. No per-frame cube render or
// readback. Mip level follows the roughness of each alloy.
import {
    attribute, dot, equirectUV, float, materialColor, materialMetalness,
    materialRoughness, mix, normalView, positionLocal, positionViewDirection,
    pow, reflectVector, texture, uniform, vec2, vec3
} from 'three/tsl'

let sky, grain
function prepare(T) {
    if (sky) return
    const w = 512, h = 256
    const hdr = new Uint16Array(w * h * 4)
    const lines = new Uint8Array(256 * 256 * 4)
    const bell = t => Math.exp(-t*t)
    let seed = 2371
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let j = 0; j < h; j++) {
        const lat = ((j + 0.5) / h - 0.5) * Math.PI
        const y = Math.sin(lat), c = Math.cos(lat)
        for (let i = 0; i < w; i++) {
            const a = ((i + 0.5) / w - 0.5) * Math.PI * 2
            const x = c * Math.cos(a), z = c * Math.sin(a)
            // Warm limb of the ringed planet and its rings, cold polar
            // reflection, and the luminous bands of the galactic plane.
            const r = Math.hypot(x + .54, y - .46, z + .7)
            const limb = 2.5 * bell((r - .33) * 36) + .68 * bell(r * 3.2)
            const bands = bell((y - x * .42 + z * .23) * 4.2) * (.33 + .04 * Math.sin(a * 25 + y * 32))
            const gold = limb + 1.5 * bell((y - x * .43 - .68) * 68) * bell(r * 1.35)
                + 3.9 * bell((y + x * .46 - .16) * 20) * bell((x - .61) * 1.7)
            const ice = 3.2 * bell((x + y * .25 + .79) * 23) * bell(z * 1.4)
                + 1.8 * bell((y - .78 + x * .25) * 12) + 3.4 * bell((y + .16) * 42) * bell((z + .3) * 1.6)
            const fill = .023 + .1 * (y + 1) ** 2 + 1.4 * bell((y - .46 - x * .24) * 13) * bell((z + .7) * 1.5)
            const k = (j * w + i) * 4
            hdr[k] = T.DataUtils.toHalfFloat(fill * .68 + bands * .48 + gold + ice * .54)
            hdr[k + 1] = T.DataUtils.toHalfFloat(fill * .81 + bands * .71 + gold * .61 + ice * .85)
            hdr[k + 2] = T.DataUtils.toHalfFloat(fill + bands + gold * .29 + ice)
            hdr[k + 3] = 0x3c00
        }
        const cut = random()
        for (let i = 0; i < 256; i++) {
            const k = (j * 256 + i) * 4
            lines[k] = 255 * (.6 * cut + .4 * random())
            lines[k + 1] = 255 * random()
            lines[k + 2] = 255 * (cut > .976 ? Math.sin(i * Math.PI / 256) ** 6 : 0)
            lines[k + 3] = 255
        }
    }
    sky = new T.DataTexture(hdr, w, h, T.RGBAFormat, T.HalfFloatType)
    grain = new T.DataTexture(lines, 256, 256)
    grain.wrapT = T.RepeatWrapping
    for (const t of [sky, grain]) {
        t.wrapS = T.RepeatWrapping
        t.magFilter = T.LinearFilter
        t.minFilter = T.LinearMipmapLinearFilter
        t.generateMipmaps = true
        t.needsUpdate = true
    }
}

export function vesselFinishes(T, id) {
    prepare(T)
    const plasma = new T.Color(0x45bfff)
    const daylight = uniform(0), sea = uniform(0), heat = uniform(0)
    const tint = uniform(plasma)
    const cavity = attribute('vesselAO', 'float')
    const coord = vec2(positionLocal.z.mul(.56).add(positionLocal.y.mul(.43)),
        positionLocal.x.mul(1.9).add(positionLocal.y.mul(1.51)).add(positionLocal.z.mul(.038)))
    const brush = texture(grain, coord)
    const incidence = dot(normalView, positionViewDirection).abs().clamp(0, 1)
    const fresnel = pow(incidence.oneMinus().max(0.0001), 5)
    function radiance(rough) {
        const env = texture(sky, equirectUV(reflectVector)).level(rough.mul(10).add(.3))
        const high = reflectVector.y.mul(.5).add(.5)
        const horizon = pow(reflectVector.y.abs().oneMinus().max(.001), 12)
        const vault = vec3(1.12, 1.03, .87).mul(high.mul(.46).add(.22))
            .add(mix(vec3(.34, .46, .57), vec3(1.2, .52, .18), sea).mul(horizon))
        return mix(env.rgb, env.rgb.mul(.59).add(vault), daylight)
    }
    // Local light spill from the two ion chambers on the neighbouring hull.
    const [x, z] = id === 'dart' ? [.46, 2.02] : id === 'glider' ? [.82, 1.72] : [.92, 1.8]
    const fromNozzle = vec3(positionLocal.x.abs().sub(x), positionLocal.y, positionLocal.z.sub(z + .09))
    const spill = tint.mul(heat).div(dot(fromNozzle, fromNozzle).mul(14).add(1))
    function metal(name, color, metalness, roughness, grainStrength = 1) {
        const mat = new T.MeshStandardNodeMaterial({ name, color, metalness, roughness, side: T.DoubleSide })
        const finish = brush.r.sub(.5).mul(.24).add(brush.g.sub(.5).mul(.07)).add(brush.b.mul(.25)).mul(grainStrength)
        const rough = materialRoughness.add(finish).clamp(.09, .82)
        const base = materialColor.rgb
        const f0 = mix(vec3(.042), base, materialMetalness)
        const spec = mix(f0, vec3(.84), fresnel).mul(rough.mul(-.35).add(1))
        mat.colorNode = base.mul(finish.mul(.46).add(1)).mul(cavity)
        mat.roughnessNode = rough
        mat.emissiveNode = radiance(rough).mul(spec).add(spill.mul(.19)).mul(cavity)
        return mat
    }
    const glass = new T.MeshStandardNodeMaterial({
        name: 'Smoked optical glass', color: 0x071622, roughness: .105, metalness: .24,
        transparent: true, depthWrite: false
    })
    const sheen = mix(vec3(.08, .21, .28), vec3(.91, .66, .42), fresnel)
    glass.emissiveNode = radiance(float(.064)).mul(sheen).mul(fresnel.mul(1.25).add(.72))
    glass.opacityNode = fresnel.mul(.49).add(.48)
    const mats = {
        plasma, glass,
        hull: metal('Obsidian lacquer', 0x242b36, .64, .225, .35),
        trim: metal('Vessel inlay', 0xd9a166, .83, .21),
        titanium: metal('Brushed titanium', 0x68727d, .82, .325, 1.5),
        porcelain: metal('Bone porcelain', 0xede9dc, .06, .29, .15),
        black: metal('Graphite recess', 0x12141a, .28, .63, .4),
        brass: metal('Champagne brass', 0xdba55c, .91, .24),
        light: new T.MeshBasicMaterial({ name: 'Instrument light', color: 0xc7da58, side: T.DoubleSide })
    }
    function finish(skin = {}) {
        const bone = id === 'glider'
        mats.hull.color.setHex(skin.hullHex ?? (bone ? 0xe9e6dc : id === 'dart' ? 0x1c1a1b : 0x242d3a))
        mats.hull.metalness = skin.hullMetalness ?? (bone ? .08 : .64)
        mats.hull.roughness = skin.hullRoughness ?? (bone ? .32 : .225)
        mats.titanium.color.setHex(skin.detailHex ?? 0x697580)
        mats.trim.color.setHex(skin.hex ?? 0xd9a166)
        plasma.setHex(skin.plasma ?? 0x45bfff)
    }
    function illuminate(state) {
        daylight.value = Number(state.region === 'ink' || state.region === 'porcelain')
        sea.value = Number(state.region === 'ink')
        heat.value = .18 + .57 * state.power + .26 * state.flare
    }
    finish()
    return { mats, finish, illuminate }
}
