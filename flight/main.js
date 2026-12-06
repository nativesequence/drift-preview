import * as T from 'three/webgpu'
import {
    Fn,
    abs,
    cameraPosition,
    clamp,
    cos,
    dot,
    exp,
    float,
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
    uv,
    vec3,
    vec4
} from 'three/tsl'
import { createShip, disposeShip, createContrails } from './ship.js'
import { DESTINATIONS, ORBIT_SLIPSTREAM_RINGS } from './atlas.js'
import { DriftAudio } from './audio.js'
import { SharedSky } from './presence.js'
import { installEmbedAPI } from './embed.js'
import { FlightKinematics } from './kinematics.js'
import { CAMERA_MODES, ChaseCamera } from './camera.js'
import { SpatialHud } from './hud.js'
import { ACHIEVEMENTS, PASSPORT_STATIONS, HULLS, SKINS, AchievementStore } from './achievements.js'
import { FlightPreferences, SENSITIVITY_PRESETS } from './haptics.js'
import { CaptureController, shareOrCopyUrl, exportPassportSheet } from './capture.js'
import { ExplorationArchive, renderArchivePanel } from './archive.js'

const $ = id => document.getElementById(id)
const canvas = $('space')
const panel = $('panel')
const shroud = $('shroud')
const toastEl = $('toast')
const achBanner = $('achBanner')
const camBtn = $('camBtn')
const photoCaptureBar = $('photoCaptureBar')
const quickSnapBtn = $('quickSnapBtn')
const quickCaptureBtn = $('quickCaptureBtn')
const quickCinemaBtn = $('quickCinemaBtn')
const isStandalone = document.documentElement.dataset.standalone === '1'
const DESCENT_URL = '/exhibitions/drift/?entry=descent'

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(56, 1, 0.12, 16000)

// WebGPU-first renderer with automatic WebGL2 fallback
const renderer = new T.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const isMobile = matchMedia('(pointer:coarse)').matches || innerWidth < 768
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 1.75))
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08

scene.background = new T.Color(0x05070a)

// Museum-grade studio + cosmic lighting
scene.add(new T.HemisphereLight(0xdce8ff, 0x3b2a36, 1.9))
const sun = new T.DirectionalLight(0xffdfb8, 3.1)
sun.position.set(-85, 52, -24)
scene.add(sun)
const rim = new T.DirectionalLight(0x6bdcff, 2.1)
rim.position.set(42, -8, 38)
scene.add(rim)

// Deterministic PRNG for reproducible cosmos
let seed = 61927
function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
}

// ---------------------------------------------------------------------------
// 1. TSL Procedural Deep-Space Nebula Sky Dome
// ---------------------------------------------------------------------------
const sky = new T.Group()
scene.add(sky)

const nebulaMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false })
nebulaMat.colorNode = Fn(() => {
    const d = positionLocal.normalize()
    const t = tslTime.mul(0.015)
    const w1 = sin(d.x.mul(5.2).add(d.z.mul(3.7)).add(t)).mul(0.5).add(0.5)
    const w2 = sin(d.y.mul(8.5).sub(d.x.mul(4.1)).add(w1.mul(2.1))).mul(0.5).add(0.5)
    const w3 = sin(d.z.mul(13.0).add(d.y.mul(9.2)).sub(t.mul(1.4))).mul(0.5).add(0.5)
    const n = w1.mul(0.5).add(w2.mul(0.32)).add(w3.mul(0.18))

    const galacticAxis = vec3(-0.34, 0.91, 0.22).normalize()
    const band = exp(abs(dot(d, galacticAxis)).mul(-4.4).add(n.mul(0.65)))
    const dust = band.mul(pow(max(float(0.0), n.sub(0.24)).mul(1.65), float(2.0)))

    const baseVoid = vec3(0.018, 0.025, 0.044)
    const indigo = vec3(0.11, 0.12, 0.28)
    const cyanAmber = mix(vec3(0.09, 0.28, 0.36), vec3(0.36, 0.21, 0.16), w2)
    return baseVoid.add(dust.mul(mix(indigo, cyanAmber, w1)))
})()
sky.add(new T.Mesh(new T.SphereGeometry(9200, 40, 28), nebulaMat))

// Multi-tier starfield
for (const [count, size, opacity] of [[isMobile ? 2200 : 3400, 1.5, 0.78], [460, 2.8, 0.9]]) {
    const xyz = []
    const colors = []
    for (let i = 0; i < count; i++) {
        const a = random() * Math.PI * 2
        const h = random() * 2 - 1
        const r = Math.sqrt(1 - h * h)
        xyz.push(6400 * r * Math.cos(a), 6400 * h, 6400 * r * Math.sin(a))
        const c = new T.Color().setHSL(0.54 + random() * 0.18, 0.15 + random() * 0.35, 0.62 + random() * 0.36)
        colors.push(c.r, c.g, c.b)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    sky.add(new T.Points(g, new T.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity, depthWrite: false })))
}

// ---------------------------------------------------------------------------
// 2. Celestial Bodies with TSL Fresnel Atmospheric Scattering
// ---------------------------------------------------------------------------
function createPlanet(x, y, z, r, stopsHex, { ringed = false, atmosphere = 0x74d4ff, roughness = 0.92 } = {}) {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 384
    const ctx = c.getContext('2d')
    const img = ctx.createImageData(c.width, c.height)
    const stops = stopsHex.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))

    for (let j = 0; j < c.height; j++) {
        for (let i = 0; i < c.width; i++) {
            const a = (i / c.width) * 2 * Math.PI
            const b = j / c.height
            const storm = Math.sin(a * 4 + Math.sin(b * 20)) * Math.sin(b * Math.PI)
            const w = b * 52 + 0.85 * storm + 0.3 * Math.sin(a * 9 + b * 41)
            const f = T.MathUtils.clamp(
                0.48 + 0.25 * Math.sin(w) + 0.12 * Math.sin(w * 3) + 0.07 * Math.sin(b * 180 + storm) + 0.07 * Math.cos(b * 16) + random() * 0.035,
                0,
                0.999
            ) * (stops.length - 1)
            const k = Math.floor(f)
            const off = (j * c.width + i) * 4
            for (let q = 0; q < 3; q++) img.data[off + q] = T.MathUtils.lerp(stops[k][q], stops[k + 1][q], f - k)
            img.data[off + 3] = 255
        }
    }
    ctx.putImageData(img, 0, 0)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace

    const root = new T.Group()
    root.position.set(x, y, z)
    root.rotation.z = 0.18
    scene.add(root)

    root.add(new T.Mesh(new T.SphereGeometry(r, 64, 44), new T.MeshStandardMaterial({ map, roughness, metalness: 0.08 })))

    const atmoColor = new T.Color(atmosphere)
    const atmoMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.FrontSide
    })
    atmoMat.colorNode = vec3(atmoColor.r, atmoColor.g, atmoColor.b)
    atmoMat.opacityNode = Fn(() => {
        const viewDir = cameraPosition.sub(positionWorld).normalize()
        const fresnel = pow(float(1.0).sub(max(float(0.0), dot(normalWorld.normalize(), viewDir))), float(3.4))
        return fresnel.mul(0.72)
    })()
    root.add(new T.Mesh(new T.SphereGeometry(r * 1.045, 48, 32), atmoMat))

    if (ringed) {
        const ringGeo = new T.RingGeometry(r * 1.24, r * 2.18, 128, 1)
        const ringMat = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false })
        const radU = uniform(r)
        const ringResult = Fn(() => {
            const nr = positionLocal.xy.length().div(radU)
            const gap = smoothstep(float(0.012), float(0.03), abs(nr.sub(1.8)))
            const stripes = sin(nr.mul(210.0).add(sin(nr.mul(58.0)).mul(3.0))).mul(0.5).add(0.5)
            const edge = smoothstep(float(1.24), float(1.31), nr).mul(float(1.0).sub(smoothstep(float(2.02), float(2.18), nr)))
            const col = mix(vec3(0.42, 0.31, 0.28), vec3(0.92, 0.76, 0.58), stripes.mul(0.55).add(0.32))
            const alpha = edge.mul(gap).mul(stripes.mul(0.5).add(0.28))
            return vec4(col, alpha)
        })()
        ringMat.colorNode = ringResult.rgb
        ringMat.opacityNode = ringResult.a
        const rings = new T.Mesh(ringGeo, ringMat)
        rings.rotation.x = 1.13
        rings.rotation.z = 0.12
        root.add(rings)
    }

    return { position: root.position, r, root }
}

const planets = [
    createPlanet(-195, 56, -410, 96, ['#30242e', '#6d504d', '#b88b6b', '#ebd0ae'], { ringed: true, atmosphere: 0xd9a166 }),
    createPlanet(290, -72, -375, 42, ['#102b3c', '#2a667c', '#88d6db'], { atmosphere: 0x8be8ff }),
    createPlanet(-420, 150, 265, 64, ['#2b141a', '#6b2930', '#b86258'], { atmosphere: 0xe66a5c })
]

// ---------------------------------------------------------------------------
// 3. Bespoke Things Unimagined Exhibition Monoliths (Orbital Atlas Nodes)
// ---------------------------------------------------------------------------
const darkMetal = new T.MeshStandardMaterial({ color: 0x202736, metalness: 0.82, roughness: 0.28 })
const brassMetal = new T.MeshStandardMaterial({ color: 0xd9a166, metalness: 0.76, roughness: 0.26 })
const stationOuterGeo = new T.TorusGeometry(7.6, 0.48, 10, 64)
const stationGlowGeo = new T.TorusGeometry(7.15, 0.1, 8, 64)
const stationLugGeo = new T.BoxGeometry(0.55, 1.4, 4.1)

const nodes = DESTINATIONS.map(dest => {
    const p = new T.Vector3(...dest.position)
    const station = new T.Group()
    station.position.copy(p)
    scene.add(station)

    const beaconMat = new T.MeshBasicMaterial({ color: dest.color })
    // Twin architectural aperture rings
    for (const z of [-1.7, 1.7]) {
        const outer = new T.Mesh(stationOuterGeo, darkMetal)
        outer.position.z = z
        const glow = new T.Mesh(stationGlowGeo, beaconMat)
        glow.position.z = z
        station.add(outer, glow)
    }
    // 8 sculptural radial struts
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const lug = new T.Mesh(stationLugGeo, i % 2 === 0 ? brassMetal : darkMetal)
        lug.position.set(7.6 * Math.sin(a), 7.6 * Math.cos(a), 0)
        lug.rotation.z = -a
        station.add(lug)
    }

    // Distinct sculptural core & live TSL ambient signature per exhibition (000-005)
    const core = new T.Group()
    let liveAnim = null
    if (dest.id === 'mote') {
        // Exhibition 000 MOTE: porcelain-and-gold orbital visor with live TSL starlit breathing cosmos & orbiting motes
        const porcelain = new T.MeshStandardMaterial({ color: 0xf1eee7, roughness: 0.34, metalness: 0.12 })
        const gold = new T.MeshStandardMaterial({ color: 0xe8b86d, emissive: 0x4c3210, emissiveIntensity: 0.42, metalness: 0.86, roughness: 0.2 })
        const visorMat = new T.MeshBasicNodeMaterial()
        visorMat.colorNode = Fn(() => {
            const vd = cameraPosition.sub(positionWorld).normalize()
            const ndotv = max(float(0.0001), dot(normalWorld.normalize(), vd))
            const fresnel = pow(max(float(0.0001), float(1.0).sub(ndotv)), float(2.4))
            const breathe = sin(tslTime.mul(1.9)).mul(0.5).add(0.5)
            const neb = sin(positionLocal.x.mul(3.4).add(tslTime.mul(0.9))).mul(cos(positionLocal.y.mul(4.2).sub(tslTime.mul(0.7)))).mul(0.5).add(0.5)
            const deepSky = vec3(0.04, 0.09, 0.22)
            const cosmicCyan = vec3(0.18, 0.48, 0.72)
            const goldRim = vec3(0.96, 0.78, 0.46)
            return mix(deepSky, cosmicCyan, neb.mul(0.55).add(breathe.mul(0.22))).add(goldRim.mul(fresnel.mul(float(0.65).add(breathe.mul(0.35)))))
        })()
        const eyeMat = new T.MeshBasicMaterial({ color: 0xffe49e })

        const hood = new T.Mesh(new T.SphereGeometry(2.35, 28, 22), porcelain)
        hood.scale.set(1.06, 0.98, 0.9)
        const visor = new T.Mesh(new T.SphereGeometry(1.82, 24, 18), visorMat)
        visor.position.set(0, 0.06, 1.12)
        visor.scale.set(0.98, 0.72, 0.65)
        const visorRim = new T.Mesh(new T.TorusGeometry(1.68, 0.13, 10, 40), gold)
        visorRim.position.set(0, 0.06, 1.68)
        visorRim.scale.set(1.0, 0.74, 1.0)
        for (const sx of [-0.58, 0.58]) {
            const eye = new T.Mesh(new T.SphereGeometry(0.24, 12, 10), eyeMat)
            eye.position.set(sx, 0.14, 2.34)
            eye.scale.set(1.0, 1.38, 0.45)
            core.add(eye)
        }
        const halo = new T.Mesh(new T.TorusGeometry(3.85, 0.08, 8, 56), gold)
        halo.rotation.x = Math.PI / 2.35
        halo.rotation.y = 0.24
        const moteOrbit = new T.Group()
        for (let m = 0; m < 3; m++) {
            const ang = (m / 3) * Math.PI * 2
            const mote = new T.Mesh(new T.OctahedronGeometry(0.28, 0), eyeMat)
            mote.position.set(Math.cos(ang) * 3.85, Math.sin(ang) * 0.85, Math.sin(ang) * 3.85)
            moteOrbit.add(mote)
        }
        core.add(hood, visor, visorRim, halo, moteOrbit)
        liveAnim = (dt, t) => {
            const pulse = 1 + Math.sin(t * 2.1) * 0.055
            halo.scale.setScalar(pulse)
            moteOrbit.rotation.y += dt * 0.78
            moteOrbit.rotation.z = Math.sin(t * 0.8) * 0.18
        }
    } else if (dest.id === 'from-within') {
        // Exhibition 001 FROM WITHIN: nested realm crystal + TSL heartbeat scale pulse
        const crystal = new T.Mesh(
            new T.OctahedronGeometry(2.6, 1),
            new T.MeshStandardMaterial({ color: 0xc7da58, emissive: 0x3b4d12, emissiveIntensity: 0.75, metalness: 0.88, roughness: 0.14, wireframe: true })
        )
        const innerMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })
        const innerNode = Fn(() => {
            const beat = pow(max(float(0.0001), sin(tslTime.mul(3.14)).mul(0.5).add(0.5)), float(4.0))
            const band = sin(positionLocal.y.mul(5.2).sub(tslTime.mul(3.4))).mul(0.5).add(0.5)
            const col = mix(vec3(0.54, 0.91, 1.0), vec3(0.78, 0.85, 0.35), band.mul(0.55).add(beat.mul(0.35)))
            return vec4(col.mul(float(0.85).add(beat.mul(0.55))), float(0.55).add(beat.mul(0.35)))
        })()
        innerMat.colorNode = innerNode.rgb
        innerMat.opacityNode = innerNode.a
        const inner = new T.Mesh(new T.SphereGeometry(1.55, 24, 18), innerMat)
        core.add(crystal, inner)
        liveAnim = (dt, t) => {
            const pulse = 1 + Math.pow(Math.max(0, Math.sin(t * 3.14)), 4) * 0.14
            inner.scale.setScalar(pulse)
        }
    } else if (dest.id === 'meniscus') {
        // Exhibition 003 MENISCUS: liquid acoustic drop + TSL standing-wave cymatic ripple disc
        const drop = new T.Mesh(
            new T.SphereGeometry(1.9, 28, 20),
            new T.MeshStandardMaterial({ color: 0x449daa, emissive: 0x1e5c78, emissiveIntensity: 0.78, metalness: 0.94, roughness: 0.08 })
        )
        const ring = new T.Mesh(new T.TorusGeometry(3.4, 0.08, 8, 48), beaconMat)
        const outerRing = new T.Mesh(new T.TorusGeometry(4.4, 0.05, 8, 48), new T.MeshBasicMaterial({ color: 0xf1eee7, transparent: true, opacity: 0.45 }))
        ring.rotation.x = Math.PI / 2.1
        outerRing.rotation.x = Math.PI / 2.1
        const waveMat = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })
        const waveNode = Fn(() => {
            const r = positionLocal.xy.length()
            const norm = clamp(r.div(4.6), float(0.0), float(1.0))
            const standing = sin(r.mul(4.8).sub(tslTime.mul(3.6))).mul(0.5).add(0.5)
            const ringMask = smoothstep(float(0.32), float(0.45), norm).mul(float(1.0).sub(smoothstep(float(0.84), float(1.0), norm)))
            const col = mix(vec3(0.36, 0.86, 0.96), vec3(0.95, 0.93, 0.88), standing)
            return vec4(col, ringMask.mul(standing.mul(0.52).add(0.12)))
        })()
        waveMat.colorNode = waveNode.rgb
        waveMat.opacityNode = waveNode.a
        const waveDisc = new T.Mesh(new T.CircleGeometry(4.6, 48), waveMat)
        waveDisc.rotation.x = Math.PI / 2.1
        core.add(drop, ring, outerRing, waveDisc)
        liveAnim = (dt, t) => {
            outerRing.scale.setScalar(1 + Math.sin(t * 2.6) * 0.06)
        }
    } else if (dest.id === 'living-encyclopedia') {
        // Exhibition 004 THE LIVING ENCYCLOPEDIA: TSL live-edit pulse wave travelling across the geodesic lattice
        const latticeMat = new T.MeshBasicNodeMaterial({ wireframe: true, transparent: true })
        const latticeNode = Fn(() => {
            const wave = sin(positionLocal.y.mul(2.1).sub(tslTime.mul(3.2)).add(positionLocal.x.mul(1.4))).mul(0.5).add(0.5)
            const spike = pow(max(float(0.0001), wave), float(3.0))
            const col = mix(vec3(0.28, 0.72, 0.56), vec3(0.94, 0.95, 0.82), spike)
            return vec4(col.mul(float(0.85).add(spike.mul(0.75))), float(0.62).add(spike.mul(0.38)))
        })()
        latticeMat.colorNode = latticeNode.rgb
        latticeMat.opacityNode = latticeNode.a
        const lattice = new T.Mesh(new T.IcosahedronGeometry(2.55, 1), latticeMat)
        const seedOrb = new T.Mesh(new T.SphereGeometry(0.88, 20, 16), new T.MeshBasicMaterial({ color: 0xf1eee7, transparent: true, opacity: 0.85 }))
        const orbit = new T.Mesh(new T.TorusGeometry(3.9, 0.055, 8, 64), beaconMat)
        orbit.rotation.x = Math.PI / 2.6
        core.add(lattice, seedOrb, orbit)
        liveAnim = (dt, t) => {
            seedOrb.scale.setScalar(1 + Math.sin(t * 3.4) * 0.11)
            orbit.rotation.z += dt * 0.45
        }
    } else if (dest.id === 'the-second-hand') {
        // Exhibition 005 THE SECOND HAND: TSL living wet-pigment linen canvas + orbiting Kubelka-Munk pigment orbs
        const canvasMat = new T.MeshBasicNodeMaterial()
        canvasMat.colorNode = Fn(() => {
            const u = uv()
            const flow1 = sin(u.x.mul(6.2).add(tslTime.mul(0.85)).add(cos(u.y.mul(4.8).sub(tslTime.mul(0.6))))).mul(0.5).add(0.5)
            const flow2 = cos(u.y.mul(7.4).sub(tslTime.mul(0.75)).add(u.x.mul(3.6))).mul(0.5).add(0.5)
            const linen = vec3(0.92, 0.88, 0.8)
            const ochre = vec3(0.84, 0.48, 0.18)
            const ultramarine = vec3(0.11, 0.28, 0.68)
            const signalWash = vec3(0.76, 0.86, 0.28)
            const stroke1 = smoothstep(float(0.28), float(0.78), flow1)
            const stroke2 = smoothstep(float(0.32), float(0.82), flow2)
            const wash = mix(mix(linen, ochre, stroke1.mul(0.82)), ultramarine, stroke2.mul(0.74))
            return mix(wash, signalWash, stroke1.mul(stroke2).mul(0.55))
        })()
        const canvasPlane = new T.Mesh(new T.BoxGeometry(3.2, 4.0, 0.14), canvasMat)
        const frame = new T.Mesh(
            new T.BoxGeometry(3.55, 4.35, 0.08),
            new T.MeshStandardMaterial({ color: 0xd49a5a, emissive: 0x4d3114, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.55, wireframe: true })
        )
        const paletteRing = new T.Mesh(new T.TorusGeometry(3.7, 0.06, 8, 56), beaconMat)
        paletteRing.rotation.x = Math.PI / 2.4
        const pigmentOrbit = new T.Group()
        const pigmentColors = [0xd49a5a, 0x2b4d8c, 0xc7da58]
        pigmentColors.forEach((hex, i) => {
            const ang = (i / pigmentColors.length) * Math.PI * 2
            const orb = new T.Mesh(
                new T.SphereGeometry(0.44, 16, 12),
                new T.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.3 })
            )
            orb.position.set(Math.cos(ang) * 3.7, Math.sin(ang) * 0.9, Math.sin(ang) * 3.7)
            pigmentOrbit.add(orb)
        })
        core.add(canvasPlane, frame, paletteRing, pigmentOrbit)
        liveAnim = dt => {
            pigmentOrbit.rotation.y += dt * 0.68
        }
    } else if (dest.id === 'scientific-atlas') {
        const orb = new T.Mesh(
            new T.IcosahedronGeometry(2.4, 2),
            new T.MeshStandardMaterial({ color: 0x160a0d, emissive: 0x4a1218, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.65 })
        )
        const halo = new T.Mesh(new T.TorusGeometry(3.8, 0.06, 8, 48), beaconMat)
        halo.rotation.x = Math.PI / 2.4
        core.add(orb, halo)
    } else if (dest.id === 'meridian') {
        // Exhibition 002 DRIFT MONOLITH: TSL swirling champagne-gold & cyan orbital aperture
        const portalMat = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })
        const portalNode = Fn(() => {
            const r = positionLocal.xy.length()
            const norm = clamp(r.sub(2.4).div(2.6), float(0.0), float(1.0))
            const wave = sin(r.mul(6.5).sub(tslTime.mul(3.4))).mul(0.5).add(0.5)
            const col = mix(vec3(0.92, 0.68, 0.42), vec3(0.46, 0.9, 1.0), norm.mul(0.55).add(wave.mul(0.25)))
            const fade = smoothstep(float(0.0), float(0.2), norm).mul(float(1.0).sub(smoothstep(float(0.8), float(1.0), norm)))
            return vec4(col, fade.mul(float(0.32).add(wave.mul(0.36))))
        })()
        portalMat.colorNode = portalNode.rgb
        portalMat.opacityNode = portalNode.a
        const portal = new T.Mesh(new T.RingGeometry(2.4, 5.0, 48), portalMat)
        core.add(portal)
    } else {
        const pillarL = new T.Mesh(new T.BoxGeometry(0.7, 5.2, 0.7), brassMetal)
        pillarL.position.x = -1.8
        const pillarR = new T.Mesh(new T.BoxGeometry(0.7, 5.2, 0.7), brassMetal)
        pillarR.position.x = 1.8
        const eye = new T.Mesh(new T.SphereGeometry(0.9, 20, 16), beaconMat)
        core.add(pillarL, pillarR, eye)
    }
    station.add(core)

    return { ...dest, p, station, core, liveAnim }
})

// ---------------------------------------------------------------------------
// 3b. Scenic Orbital Slipstream Boost Rings (2 InstancedMesh draw calls total)
// ---------------------------------------------------------------------------
const slipRings = ORBIT_SLIPSTREAM_RINGS.map(def => ({
    ...def,
    pos: new T.Vector3(...def.pos),
    lookTarget: new T.Vector3(...def.lookAt),
    cooldown: 0,
    pulse: 0
}))
const slipOuterMesh = new T.InstancedMesh(new T.TorusGeometry(7.2, 0.24, 8, 48), darkMetal, slipRings.length)
const slipGlowMesh = new T.InstancedMesh(
    new T.TorusGeometry(6.75, 0.085, 8, 48),
    new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.78 }),
    slipRings.length
)
const ringDummy = new T.Object3D()
slipRings.forEach((r, i) => {
    ringDummy.position.copy(r.pos)
    ringDummy.lookAt(r.lookTarget)
    ringDummy.scale.setScalar(1)
    ringDummy.updateMatrix()
    slipOuterMesh.setMatrixAt(i, ringDummy.matrix)
    slipGlowMesh.setMatrixAt(i, ringDummy.matrix)
})
scene.add(slipOuterMesh, slipGlowMesh)

// ---------------------------------------------------------------------------
// 4. Sculptural Asteroid Belt + Velocity-Reactive Warp Dust Streaks
// ---------------------------------------------------------------------------
const rocks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ color: 0x5f5760, roughness: 0.92, metalness: 0.18, flatShading: true }),
    170
)
const dummy = new T.Object3D()
const nearMissObstacles = []
for (let i = 0; i < rocks.count; i++) {
    const a = random() * Math.PI * 2
    const r = 115 + random() * 98
    const px = Math.cos(a) * r
    const py = -34 + random() * 26
    const pz = -155 + Math.sin(a) * r
    const sc = 0.32 + random() * 2.1
    dummy.position.set(px, py, pz)
    dummy.scale.setScalar(sc)
    dummy.scale.y *= 0.58
    dummy.rotation.set(random() * 3, random() * 3, random() * 3)
    dummy.updateMatrix()
    rocks.setMatrixAt(i, dummy.matrix)
    if (sc > 1.25) {
        nearMissObstacles.push({ id: `rock-${i}`, label: 'ASTEROID', pos: new T.Vector3(px, py, pz), innerR: sc + 1.5, outerR: sc + 10.5 })
    }
}
scene.add(rocks)

for (const n of nodes) {
    nearMissObstacles.push({ id: `station-${n.id}`, label: n.name.toUpperCase(), pos: n.p, innerR: 8.5, outerR: 21 })
}
for (let i = 0; i < planets.length; i++) {
    const body = planets[i]
    nearMissObstacles.push({ id: `planet-${i}`, label: 'ATMOSPHERE', pos: body.position, innerR: body.r + 7, outerR: body.r + 24 })
}

// Velocity-reactive warp streaks around the craft
const STREAK_COUNT = isMobile ? 90 : 160
const streakGeo = new T.BoxGeometry(0.035, 0.035, 1)
const streakMat = new T.MeshBasicMaterial({ color: 0xb7eeff, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending })
const streaks = new T.InstancedMesh(streakGeo, streakMat, STREAK_COUNT)
const streakOffsets = []
for (let i = 0; i < STREAK_COUNT; i++) {
    streakOffsets.push(new T.Vector3((random() - 0.5) * 90, (random() - 0.5) * 56, (random() - 0.5) * 90))
}
scene.add(streaks)

// ---------------------------------------------------------------------------
// 5. Player Vessel (3 Unlockable Hulls), Contrails, Passport, Audio & Shared Sky
// ---------------------------------------------------------------------------
const audio = new DriftAudio()
const prefs = new FlightPreferences()

let toastTimer = null
function showToast(text) {
    if (!toastEl) return
    toastEl.textContent = text
    toastEl.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600)
}

let bannerTimer = null
function showBanner(eyebrow, title) {
    if (!achBanner) return
    achBanner.innerHTML = `<small>${eyebrow}</small><strong>${title}</strong>`
    achBanner.classList.add('show')
    audio.fanfare()
    clearTimeout(bannerTimer)
    bannerTimer = setTimeout(() => achBanner.classList.remove('show'), 3800)
}

let sessionPeakSpeed = 0
let sharedSky = null
let tuOrbit = null

const achievements = new AchievementStore({
    onPassport: (st, skin) => {
        updatePassportBtn()
        prefs.overdrive()
        if (skin) {
            showBanner(`PASSPORT ${st.edition} · ${st.name}`, `UNLOCKED ${skin.name.toUpperCase()} TRIM`)
        } else {
            showToast(`PASSPORT STAMPED · ${st.name}`)
        }
    }
})

function updatePassportBtn() {
    const el = $('achBtn')
    if (el) el.textContent = `✦ ${achievements.passport.size}/${PASSPORT_STATIONS.length}`
}

let craft = createShip(T, { hullId: achievements.currentHull().id })
const pilot = new T.Group()
pilot.add(craft)
scene.add(pilot)

const contrails = createContrails(T, scene, { maxPts: 28, anchors: craft.userData.wingtips })

function applyActiveTrim() {
    const skin = achievements.currentSkin()
    craft.userData.applyTrim(skin)
    contrails.setColors(skin.trailL, skin.trailR)
    if (sharedSky) sharedSky.setTrim(skin.hex)
}

function equipVesselHull(hullId, { announce = false } = {}) {
    const chosen = achievements.setHull(hullId)
    if (!chosen) return null
    if (craft.userData.hullId !== chosen.id) {
        const prevVisible = craft.visible
        const prevRotZ = craft.rotation.z
        const prevY = craft.position.y
        pilot.remove(craft)
        disposeShip(craft)
        craft = createShip(T, { hullId: chosen.id })
        craft.visible = prevVisible
        craft.rotation.z = prevRotZ
        craft.position.y = prevY
        pilot.add(craft)
        contrails.setAnchors(craft.userData.wingtips)
        contrails.reset(pilot)
    }
    applyActiveTrim()
    if (sharedSky) sharedSky.setHull(chosen.index)
    if (announce) {
        audio.chime(587.33, 0.55, 0.1)
        showToast(`VESSEL HULL · ${chosen.name.toUpperCase()}`)
    }
    return chosen
}

applyActiveTrim()
updatePassportBtn()

sharedSky = new SharedSky(T, scene, {
    sector: 'orbit',
    trimHex: achievements.currentSkin().hex,
    hullIdx: achievements.currentHull().index,
    onCount: ({ pilots, live }) => {
        const el = $('skyStatus')
        if (el) el.innerHTML = `<span class="dot ${live ? 'live' : ''}"></span>${pilots} ${pilots === 1 ? 'PILOT' : 'PILOTS'}`
        if (tuOrbit && typeof tuOrbit.reportPresence === 'function') {
            tuOrbit.reportPresence({ pilots, live })
        }
    }
})

// ---------------------------------------------------------------------------
// 6. Shared Flight Kinematics, Multi-Mode Camera, Spatial HUD & Capture Ladder
// ---------------------------------------------------------------------------
const kinematics = new FlightKinematics(T, {
    cruiseSpeed: 16,
    warpSpeed: 88,
    yawRate: 1.45,
    pitchRate: 1.15,
    snapBoostMax: 52,
    snapDecay: 38,
    externalDecay: 42,
    maxExternalBoost: 95,
    nearMissMinSpeed: 40,
    nearMissBoost: 26,
    rollScale: 0.58,
    sensitivity: prefs.sensitivityMult
})
const chaseCam = new ChaseCamera(T, camera, {
    baseFov: 56,
    maxFovBoost: 18,
    refWarpSpeed: 88,
    chasePortrait: 12.8,
    chaseLandscape: 8.6,
    heightActive: 3.1,
    heightIdle: 3.85,
    idleSideOffset: 0.72,
    lookY: 1.05,
    lookAhead: -7.5,
    reducedMotion: prefs.reducedMotion
})
prefs.onReducedMotionChange(rm => chaseCam.setReducedMotion(rm))
const spatialHud = new SpatialHud(T, { enableLockBracket: false })

function updateCamBtn() {
    if (!camBtn) return
    const info = chaseCam.modeInfo
    camBtn.textContent = `CAM · ${info.shortLabel}`
    camBtn.classList.toggle('on', info.id !== 'chase')
}
updateCamBtn()

function selectCameraMode(modeId, announce = true) {
    const info = modeId ? chaseCam.setMode(modeId) : chaseCam.cycleMode()
    updateCamBtn()
    prefs.cameraSwitch()
    if (announce) {
        showToast(info.id === 'photo'
            ? 'PHOTO ORBIT · DRAG TO INSPECT · V TO RESUME'
            : `CAMERA · ${info.label.toUpperCase()}`)
    }
}
if (camBtn) camBtn.onclick = () => selectCameraMode(null, true)

let active = false
let boost = false
let driftHeld = false
let auto = false
let descending = false
let descentProgress = 0
let selected = 0
let time = 0
let last = 0
let touch = null
let steerX = 0
let steerY = 0
let gyroEnabled = false
let gyroX = 0
let gyroY = 0
let gyroBaseBeta = null

const archive = new ExplorationArchive()

const capture = new CaptureController({
    canvas,
    audio,
    chaseCam,
    surface: 'orbit',
    onToast: showToast,
    onPostcardCaptured: result => {
        archive.recordPostcard(result).catch(() => {})
    },
    getMeta: () => {
        const st = nodes[selected]
        const curSpeed = chaseCam.isPhotoMode() ? 0 : Math.round(Math.max(kinematics.speed, kinematics.velocity.length()))
        return {
            title: 'ORBITAL ATLAS',
            kicker: 'ORBITAL ATLAS · SPATIAL FLIGHT MODE',
            location: `${st.edition} · ${st.name}`,
            region: 'orbit',
            speed: curSpeed,
            peakSpeed: Math.round(sessionPeakSpeed),
            passport: `${achievements.passport.size}/${PASSPORT_STATIONS.length}`,
            trim: achievements.currentSkin().name,
            deepPath: '/orbit/'
        }
    }
})

const keys = new Set()
const offset = new T.Vector3()

$('instructions').textContent = isMobile
    ? 'Drag to steer · Hold DRIFT to slide · Tap ATLAS for Archive & Capture'
    : 'Drag or WASD / Arrows to steer · C / Ctrl: Drift · Shift: Warp · J: Archive · V: Camera · K: Capture · H: Cinema'

function launch() {
    if (active) return
    active = true
    $('launch').hidden = true
    $('instructions').hidden = true
    contrails.reset(pilot)
}

function release() {
    boost = false
    driftHeld = false
    steerX = steerY = 0
    touch = null
    keys.clear()
    kinematics.resetDrift()
    $('boost')?.classList.remove('on')
    $('driftBtn')?.classList.remove('on')
}

window.addEventListener('blur', release)
document.addEventListener('visibilitychange', release)

$('launch').onclick = () => {
    launch()
    if (!audio.enabled) {
        audio.setEnabled(true)
        $('audioBtn').classList.add('on')
        $('audioBtn').setAttribute('aria-pressed', 'true')
    }
    audio.chime(440, 0.7, 0.12)
}

canvas.onpointerdown = e => {
    if (touch || descending) return
    if (!chaseCam.isPhotoMode()) launch()
    auto = false
    touch = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, id: e.pointerId }
    canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = e => {
    if (touch?.id !== e.pointerId) return
    if (chaseCam.isPhotoMode()) {
        const dx = (e.clientX - touch.lastX) * 0.0065
        const dy = (e.clientY - touch.lastY) * 0.0055
        chaseCam.orbitBy(dx, dy)
        touch.lastX = e.clientX
        touch.lastY = e.clientY
        return
    }
    steerX = T.MathUtils.clamp((e.clientX - touch.x) / 68, -1, 1)
    steerY = T.MathUtils.clamp((touch.y - e.clientY) / 76, -1, 1)
}
canvas.onlostpointercapture = () => {
    touch = null
    steerX = steerY = 0
}
canvas.addEventListener('wheel', e => {
    if (!chaseCam.isPhotoMode()) return
    e.preventDefault()
    chaseCam.zoomBy(e.deltaY * 0.012)
}, { passive: false })

$('boost').onpointerdown = e => {
    if (descending) return
    if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
    launch()
    boost = true
    e.currentTarget.setPointerCapture(e.pointerId)
    $('boost').classList.add('on')
}
$('boost').onlostpointercapture = () => {
    boost = false
    $('boost').classList.remove('on')
}

const driftBtn = $('driftBtn')
if (driftBtn) {
    driftBtn.onpointerdown = e => {
        if (descending) return
        if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
        launch()
        auto = false
        driftHeld = true
        e.currentTarget.setPointerCapture(e.pointerId)
        driftBtn.classList.add('on')
    }
    driftBtn.onlostpointercapture = () => {
        driftHeld = false
        driftBtn.classList.remove('on')
    }
}

$('audioBtn').onclick = () => {
    const on = audio.toggle()
    $('audioBtn').classList.toggle('on', on)
    $('audioBtn').setAttribute('aria-pressed', String(on))
    if (on) audio.chime(523.25, 0.6, 0.1)
}

function handleOrientation(e) {
    if (!gyroEnabled || e.gamma == null || e.beta == null) return
    if (gyroBaseBeta === null) gyroBaseBeta = e.beta
    gyroX = T.MathUtils.clamp(e.gamma / 28, -1, 1)
    gyroY = T.MathUtils.clamp((gyroBaseBeta - e.beta) / 26, -1, 1)
}

$('gyroBtn').onclick = async () => {
    if (gyroEnabled) {
        gyroEnabled = false
        gyroX = gyroY = 0
        gyroBaseBeta = null
        $('gyroBtn').classList.remove('on')
        showToast('GYROSCOPE OFF')
        return
    }
    try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            const res = await DeviceOrientationEvent.requestPermission()
            if (res !== 'granted') {
                showToast('GYROSCOPE PERMISSION DENIED')
                return
            }
        }
        gyroEnabled = true
        gyroBaseBeta = null
        window.addEventListener('deviceorientation', handleOrientation)
        $('gyroBtn').classList.add('on')
        launch()
        showToast('GYROSCOPE ACTIVE · TILT TO STEER')
    } catch {
        showToast('GYROSCOPE UNAVAILABLE')
    }
}

window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && capture.cinemaMode && !panel.open) {
        e.preventDefault()
        e.stopImmediatePropagation()
        capture.setCinemaMode(false)
    }
}, true)

window.onkeydown = e => {
    if (panel.open || descending) return
    if (e.code === 'KeyH') {
        e.preventDefault()
        capture.toggleCinemaMode()
        return
    }
    if (e.code === 'KeyK') {
        e.preventDefault()
        openCaptureModal()
        return
    }
    if (e.code === 'KeyJ') {
        e.preventDefault()
        openArchiveModal()
        return
    }
    if (e.code === 'KeyV') {
        e.preventDefault()
        selectCameraMode(null, true)
        return
    }
    if (['KeyC', 'KeyQ', 'ControlLeft', 'ControlRight'].includes(e.code)) {
        e.preventDefault()
        launch()
        keys.add(e.code)
        auto = false
        $('driftBtn')?.classList.add('on')
        return
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault()
        if (!chaseCam.isPhotoMode()) launch()
        keys.add(e.code)
        auto = false
    }
}
window.onkeyup = e => {
    keys.delete(e.code)
    if (!keys.has('KeyC') && !keys.has('KeyQ') && !keys.has('ControlLeft') && !keys.has('ControlRight') && !driftHeld) {
        $('driftBtn')?.classList.remove('on')
    }
}

// Seamless transit out of the Atlas: preserve literal '/exhibitions/drift/?entry=descent' for build-preview.mjs
function beginAtmosphericDescent(url = DESCENT_URL, label = 'SECTOR TRANSIT · DRIFT MONOLITH') {
    if (descending) return
    descending = true
    descentProgress = 0
    release()
    auto = false
    audio.chime(220, 1.3, 0.16)
    shroud.classList.add('entering')
    shroud.querySelector('.shroud-label').textContent = label
    const targetUrl = isStandalone && url === DESCENT_URL ? './surface.html?entry=descent' : url
    setTimeout(() => {
        location.assign(targetUrl)
    }, 1150)
}

if (new URLSearchParams(location.search).get('entry') === 'ascent') {
    shroud.classList.add('ascending')
    shroud.querySelector('.shroud-label').textContent = 'ORBITAL INSERTION · ORBITAL ATLAS'
    setTimeout(() => shroud.classList.remove('ascending'), 900)
}

let lastDialogTrigger = null
function showPanelModal() {
    if (!panel.open) {
        const ae = document.activeElement
        if (ae && ae !== document.body && !panel.contains(ae)) lastDialogTrigger = ae
        panel.showModal()
        const firstFocusable = panel.querySelector('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
        if (firstFocusable && typeof firstFocusable.focus === 'function') firstFocusable.focus()
    }
}
panel.addEventListener('close', () => {
    const trigger = lastDialogTrigger
    lastDialogTrigger = null
    if (trigger && trigger.isConnected && !trigger.hidden && typeof trigger.focus === 'function') {
        try { trigger.focus() } catch {}
    }
})

function openPanel(title, eyebrow = 'ORBITAL ATLAS') {
    release()
    $('panelEyebrow').textContent = eyebrow
    $('panelTitle').textContent = title
    $('panelBody').replaceChildren()
    showPanelModal()
}

function addRow({ eyebrow, title, right, onClick, href }) {
    const el = document.createElement(href ? 'a' : 'button')
    if (!href) el.type = 'button'
    el.className = 'row'
    if (eyebrow) {
        const sm = document.createElement('small')
        sm.textContent = eyebrow
        el.append(sm)
    }
    const label = document.createElement('span')
    label.className = 'row-title'
    label.textContent = title
    el.append(label)
    if (right) {
        const badge = document.createElement('span')
        badge.className = 'row-badge'
        badge.textContent = right
        el.append(badge)
    }
    if (href) {
        el.href = href
        if (href.startsWith('https:')) {
            el.target = '_blank'
            el.rel = 'noopener noreferrer'
        }
    } else {
        el.onclick = onClick
    }
    $('panelBody').append(el)
}

function appendControlsSettings(container, refreshFn) {
    const box = document.createElement('div')
    box.className = 'settings-block'

    const camLbl = document.createElement('small')
    camLbl.textContent = 'CAMERA VIEW (V)'
    const camRow = document.createElement('div')
    camRow.className = 'skin-grid'
    for (const m of CAMERA_MODES) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'skin-chip' + (chaseCam.mode === m.id ? ' active' : '')
        b.textContent = m.label
        b.onclick = () => {
            selectCameraMode(m.id, true)
            refreshFn()
        }
        camRow.append(b)
    }

    const sensLbl = document.createElement('small')
    sensLbl.textContent = 'STEERING SENSITIVITY & HAPTICS'
    const sensRow = document.createElement('div')
    sensRow.className = 'skin-grid'
    for (const p of SENSITIVITY_PRESETS) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'skin-chip' + (prefs.sensitivityId === p.id ? ' active' : '')
        b.textContent = p.label
        b.onclick = () => {
            const preset = prefs.setSensitivity(p.id)
            kinematics.setSensitivity(preset.mult)
            showToast(`STEERING · ${preset.label.toUpperCase()}`)
            refreshFn()
        }
        sensRow.append(b)
    }
    const hapBtn = document.createElement('button')
    hapBtn.type = 'button'
    hapBtn.className = 'skin-chip' + (prefs.hapticsEnabled ? ' active' : '')
    hapBtn.textContent = `Haptics: ${prefs.hapticsEnabled ? 'On' : 'Off'}`
    hapBtn.onclick = () => {
        const on = prefs.toggleHaptics()
        showToast(`HAPTICS · ${on ? 'ON' : 'OFF'}`)
        refreshFn()
    }
    sensRow.append(hapBtn)

    box.append(camLbl, camRow, sensLbl, sensRow)
    container.append(box)
}

function openPassportModal() {
    openPanel('Museum Passport & Vessel', `PASSPORT ${achievements.passport.size} / ${PASSPORT_STATIONS.length} · MERIDIAN ★ ${achievements.unlocked.size} / ${ACHIEVEMENTS.length}`)
    const body = $('panelBody')

    const hullLbl = document.createElement('div')
    hullLbl.className = 'vessel-subhead'
    hullLbl.textContent = `VESSEL ARCHITECTURE (HULL) · ${achievements.currentHull().name.toUpperCase()}`
    body.append(hullLbl)

    const hullWrap = document.createElement('div')
    hullWrap.className = 'skin-grid'
    for (const h of HULLS) {
        const unlocked = achievements.isHullUnlocked(h)
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'skin-chip' + (achievements.hullId === h.id ? ' active' : '') + (unlocked ? '' : ' locked')
        btn.dataset.hull = h.id
        btn.textContent = `${h.name}${unlocked ? '' : ` (${h.hint})`}`
        btn.title = h.desc
        btn.disabled = !unlocked
        btn.onclick = () => {
            const chosen = equipVesselHull(h.id, { announce: true })
            if (chosen) openPassportModal()
        }
        hullWrap.append(btn)
    }
    body.append(hullWrap)

    const trimLbl = document.createElement('div')
    trimLbl.className = 'vessel-subhead'
    trimLbl.textContent = `VESSEL TRIM · ${achievements.currentSkin().name.toUpperCase()}`
    body.append(trimLbl)

    const skinWrap = document.createElement('div')
    skinWrap.className = 'skin-grid'
    for (const s of SKINS) {
        const unlocked = achievements.isSkinUnlocked(s)
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'skin-chip' + (achievements.skinId === s.id ? ' active' : '') + (unlocked ? '' : ' locked')
        btn.innerHTML = `<span class="swatch" style="background:${s.css}"></span>${s.name}${unlocked ? '' : ` (${s.hint})`}`
        btn.disabled = !unlocked
        btn.onclick = () => {
            const chosen = achievements.setSkin(s.id)
            if (chosen) {
                applyActiveTrim()
                audio.chime(659.25, 0.5, 0.09)
                showToast(`VESSEL TRIM · ${chosen.name.toUpperCase()}`)
                openPassportModal()
            }
        }
        skinWrap.append(btn)
    }
    body.append(skinWrap)

    addRow({
        eyebrow: 'DISCOVERIES · PASSPORT SHEET · POSTCARDS (KEY J)',
        title: 'Open Personal Exploration Archive',
        right: 'ARCHIVE ->',
        onClick: () => openArchiveModal('discoveries')
    })

    for (const st of PASSPORT_STATIONS) {
        const stamped = achievements.hasPassport(st.id)
        const skin = st.trimId ? SKINS.find(s => s.id === st.trimId) : null
        const idx = nodes.findIndex(n => n.id === st.id)
        addRow({
            eyebrow: `EXHIBITION ${st.edition}${skin ? ` · TRIM: ${skin.name}` : ' · FRONTIER'}`,
            title: st.name,
            right: stamped ? 'STAMPED ✓' : 'FLY TO ->',
            onClick: () => {
                if (idx >= 0) {
                    if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
                    selected = idx
                    auto = true
                    launch()
                    audio.chime(nodes[idx].chord[1], 0.65, 0.1)
                }
                panel.close()
            }
        })
    }
}
if ($('achBtn')) $('achBtn').onclick = openPassportModal

function openCaptureModal() {
    const st = capture.getStatus()
    openPanel('Capture & Share', 'CAPTURE LADDER · DRIFT DIRECTOR (KEY K)')
    const body = $('panelBody')

    const box = document.createElement('div')
    box.className = 'settings-block'

    const aspLbl = document.createElement('small')
    aspLbl.textContent = 'POSTCARD & CINEMA ASPECT'
    const aspRow = document.createElement('div')
    aspRow.className = 'skin-grid'
    for (const asp of ['16:9', '9:16']) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'skin-chip' + (st.aspect === asp ? ' active' : '')
        b.textContent = asp === '16:9' ? '16:9 Landscape' : '9:16 Vertical'
        b.onclick = () => { capture.setAspect(asp); openCaptureModal() }
        aspRow.append(b)
    }

    const dirLbl = document.createElement('small')
    dirLbl.textContent = 'DRIFT DIRECTOR PRESETS'
    const dirRow = document.createElement('div')
    dirRow.className = 'skin-grid'

    const slowBtn = document.createElement('button')
    slowBtn.type = 'button'
    slowBtn.className = 'skin-chip' + (st.slowMo ? ' active' : '')
    slowBtn.textContent = `Slow-Mo 0.45x: ${st.slowMo ? 'On' : 'Off'}`
    slowBtn.onclick = () => {
        const on = capture.toggleSlowMo()
        showToast(`DIRECTOR SLOW-MO · ${on ? '0.45X' : '1.0X'}`)
        openCaptureModal()
    }

    const framBtn = document.createElement('button')
    framBtn.type = 'button'
    framBtn.className = 'skin-chip' + (st.directorFraming ? ' active' : '')
    framBtn.textContent = `Director Dolly: ${st.directorFraming ? 'On' : 'Off'}`
    framBtn.onclick = () => {
        const on = capture.toggleDirectorFraming()
        showToast(`DIRECTOR FRAMING · ${on ? 'ON' : 'OFF'}`)
        openCaptureModal()
    }

    const photoBtn = document.createElement('button')
    photoBtn.type = 'button'
    photoBtn.className = 'skin-chip' + (chaseCam.isPhotoMode() ? ' active' : '')
    photoBtn.textContent = chaseCam.isPhotoMode() ? 'Exit Photo Orbit' : 'Photo Orbit Cam'
    photoBtn.onclick = () => {
        selectCameraMode(chaseCam.isPhotoMode() ? 'chase' : 'photo', true)
        openCaptureModal()
    }
    dirRow.append(slowBtn, framBtn, photoBtn)
    box.append(aspLbl, aspRow, dirLbl, dirRow)
    body.append(box)

    addRow({
        eyebrow: 'TIER 1 · 100% CROSS-BROWSER PNG · APERTURE STAMP',
        title: `Save Flight Postcard (${st.aspect})`,
        right: 'SNAP PNG',
        onClick: () => {
            panel.close()
            capture.capturePostcard({ aspect: capture.aspect })
        }
    })

    if (st.clipSupported) {
        addRow({
            eyebrow: 'TIER 2 · MEDIARECORDER + SPATIAL AUDIO TAP',
            title: st.recording ? 'Stop Recording Clip' : 'Record 8s Flight Clip',
            right: st.recording ? 'STOP ●' : 'REC 8S',
            onClick: () => {
                panel.close()
                if (capture.recording) capture.stopClip()
                else capture.startClip(8)
            }
        })
    } else {
        addRow({
            eyebrow: 'TIER 2 · UNSUPPORTED IN THIS BROWSER',
            title: 'Use Clean Cinema Mode for Native Screen Record',
            right: 'TIER 3 ↓',
            onClick: () => {
                panel.close()
                capture.setCinemaMode(true, { guides916: capture.aspect === '9:16' })
            }
        })
    }

    addRow({
        eyebrow: 'TIER 3 · ZERO-HUD SCREEN-RECORD MODE · KEY H',
        title: st.cinemaMode ? 'Exit Clean Cinema Mode' : `Enter Clean Cinema Mode${st.aspect === '9:16' ? ' (9:16 Guides)' : ''}`,
        right: st.cinemaMode ? 'EXIT' : 'CINEMA',
        onClick: () => {
            panel.close()
            capture.setCinemaMode(!capture.cinemaMode, { guides916: capture.aspect === '9:16' })
        }
    })
}

if (quickSnapBtn) quickSnapBtn.onclick = () => capture.capturePostcard({ aspect: capture.aspect })
if (quickCaptureBtn) quickCaptureBtn.onclick = openCaptureModal
if (quickCinemaBtn) quickCinemaBtn.onclick = () => capture.setCinemaMode(true, { guides916: capture.aspect === '9:16' })

let archiveTab = 'discoveries'
function openArchiveModal(tab = archiveTab, confirmClear = false) {
    release()
    archiveTab = tab || 'discoveries'
    const meridianBase = isStandalone ? './surface.html' : '/exhibitions/drift/'
    renderArchivePanel({
        archive,
        achievements,
        panelEyebrowEl: $('panelEyebrow'),
        panelTitleEl: $('panelTitle'),
        panelBodyEl: $('panelBody'),
        activeTab: archiveTab,
        confirmClear,
        onTabChange: nextTab => openArchiveModal(nextTab, false),
        onRaceGhost: ({ seed, ghostCode }) => {
            const q = new URLSearchParams()
            if (seed) q.set('seed', seed)
            if (ghostCode) q.set('ghost', ghostCode)
            panel.close()
            beginAtmosphericDescent(`${meridianBase}?${q.toString()}`, 'SECTOR TRANSIT · GHOST CHALLENGE')
        },
        onCopyGhostLink: async ({ seed, ghostCode }) => {
            if (!ghostCode) return
            const u = new URL(meridianBase, location.href)
            if (seed) u.searchParams.set('seed', seed)
            u.searchParams.set('ghost', ghostCode)
            const res = await shareOrCopyUrl({ url: u.toString(), title: 'DRIFT MONOLITH - Ghost Challenge' })
            if (res.ok) showToast(res.method === 'share' ? 'GHOST CHALLENGE SHARED' : 'GHOST CHALLENGE LINK COPIED')
        },
        onReplayMelody: item => {
            panel.close()
            beginAtmosphericDescent(`${meridianBase}?melody=${encodeURIComponent(item.code)}`, 'SECTOR TRANSIT · CHROMATIC HARP')
        },
        onCopyMelodyLink: async item => {
            const u = new URL(meridianBase, location.href)
            u.searchParams.set('melody', item.code)
            const res = await shareOrCopyUrl({ url: u.toString(), title: 'DRIFT MONOLITH - Sky Melody' })
            if (res.ok) showToast(res.method === 'share' ? 'SKY MELODY SHARED' : 'SKY MELODY LINK COPIED')
        },
        onEquipSignal: item => {
            const sig = `${item.form}:${item.chord}:${item.palette}`
            panel.close()
            beginAtmosphericDescent(`${meridianBase}?equipSig=${encodeURIComponent(sig)}`, 'SECTOR TRANSIT · SIGNAL FORGE')
        },
        onClearArchive: async confirmed => {
            if (!confirmed) {
                openArchiveModal(archiveTab, true)
                return
            }
            await archive.clearAll()
            showToast('LOCAL EXPLORATION ARCHIVE CLEARED')
            openArchiveModal(archiveTab, false)
        },
        onToast: showToast
    })
    showPanelModal()
}

function openAtlasModal() {
    const archSum = archive.getSummary()
    openPanel('Orbital Atlas', 'THINGS UNIMAGINED · FLIGHT MODE')
    appendControlsSettings($('panelBody'), openAtlasModal)
    addRow({
        eyebrow: 'DISCOVERIES · ROUTES · MELODIES · SIGNALS · POSTCARDS (KEY J)',
        title: 'Personal Exploration Archive',
        right: `${archSum.discoveries}/${archSum.totalDiscoveries}`,
        onClick: () => openArchiveModal('discoveries')
    })
    addRow({
        eyebrow: 'POSTCARD PNG · 8S CLIP · CINEMA MODE (KEY K)',
        title: 'Capture & Share Studio',
        right: 'OPEN ->',
        onClick: () => openCaptureModal()
    })
    nodes.forEach((n, i) => {
        const d = Math.round(n.p.distanceTo(pilot.position))
        const stamped = achievements.hasPassport(n.id)
        addRow({
            eyebrow: `${n.edition} · ${n.subtitle}${stamped ? ' · STAMPED' : ''}`,
            title: n.name,
            right: `${d} m`,
            onClick: () => {
                if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
                selected = i
                auto = true
                launch()
                audio.chime(n.chord[1], 0.65, 0.1)
                panel.close()
            }
        })
    })
    addRow({
        eyebrow: 'DIRECT TRANSIT · EXHIBITION 002',
        title: 'Enter DRIFT MONOLITH',
        right: 'ENTER ->',
        onClick: () => {
            panel.close()
            beginAtmosphericDescent()
        }
    })
    addRow({ eyebrow: 'EDITORIAL PATH', title: 'Return to Catalogue', right: 'CATALOGUE ->', href: '/#catalogue' })
}
$('nav').onclick = openAtlasModal

$('close').onclick = () => panel.close()

$('dock').onclick = () => {
    const n = nodes[selected]
    audio.chime(n.chord[2], 0.9, 0.14)
    achievements.recordPassport(n.id)
    if (n.kind === 'surface') {
        beginAtmosphericDescent(n.url, 'SECTOR TRANSIT · DRIFT MONOLITH')
        return
    }
    openPanel(n.name, n.edition)
    const p = document.createElement('p')
    p.className = 'panel-desc'
    p.textContent = n.description
    $('panelBody').append(p)

    const tags = document.createElement('div')
    tags.className = 'panel-tags'
    for (const t of n.tags) {
        const chip = document.createElement('span')
        chip.textContent = t
        tags.append(chip)
    }
    $('panelBody').append(tags)

    addRow({
        eyebrow: 'WORMHOLE TRANSIT',
        title: `Enter ${n.name}`,
        right: 'ENTER ->',
        onClick: () => {
            panel.close()
            beginAtmosphericDescent(n.url, `WORMHOLE TRANSIT · ${n.name.toUpperCase()}`)
        }
    })
}

// ---------------------------------------------------------------------------
// 7. Resize & Main Render Loop
// ---------------------------------------------------------------------------
function resize() {
    const w = innerWidth
    const h = innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
resize()

function frame(ms) {
    const rawDt = Math.min((ms - last) / 1000, 0.055)
    const dt = rawDt * capture.getTimeScale(false)
    last = ms
    time += dt

    const target = nodes[selected]
    const delta = offset.copy(target.p).sub(pilot.position)
    const dist = delta.length()

    const x =
        steerX +
        (gyroEnabled ? gyroX : 0) +
        Number(keys.has('ArrowRight') || keys.has('KeyD')) -
        Number(keys.has('ArrowLeft') || keys.has('KeyA'))
    const y =
        steerY +
        (gyroEnabled ? gyroY : 0) +
        Number(keys.has('ArrowUp') || keys.has('KeyW')) -
        Number(keys.has('ArrowDown') || keys.has('KeyS'))

    let flight = {
        speed: kinematics.speed,
        driftActive: false,
        driftCharge: 0,
        snapTriggered: false,
        snapCharge: 0,
        slipAngle: 0,
        lateralSpeed: 0
    }
    const photoMode = chaseCam.isPhotoMode()

    if (!panel.open) {
        if (descending) descentProgress = Math.min(1, descentProgress + dt * 0.85)

        const power = boost || keys.has('ShiftLeft') || keys.has('ShiftRight')
        const wantDrift = driftHeld || keys.has('KeyC') || keys.has('KeyQ') || keys.has('ControlLeft') || keys.has('ControlRight')

        let autoWanted = null
        if (auto && !descending && !photoMode) {
            autoWanted = dist < 13 ? 0 : Math.min(72, Math.max(0, (dist - 12) * 0.85))
        }

        flight = kinematics.step(dt, pilot, {
            active,
            steerX: photoMode ? 0 : x,
            steerY: photoMode ? 0 : y,
            boost: power,
            driftHeld: wantDrift,
            auto: auto && !descending,
            autoDelta: delta,
            autoDist: dist,
            autoWanted,
            overridePitch: descending ? -0.95 : null,
            overrideSpeed: descending ? 135 : null,
            pauseLinear: photoMode
        })

        if (!photoMode && flight.speed > sessionPeakSpeed) sessionPeakSpeed = flight.speed

        if (flight.snapTriggered) {
            audio.snapBoost(flight.snapCharge)
            prefs.driftSnap()
            chaseCam.addShake(0.32 * flight.snapCharge, 1.2)
            showToast('SNAP-OUT BOOST')
        }

        // Near-Miss Adrenaline check
        if (active && !descending && !photoMode) {
            const nm = kinematics.checkNearMisses(pilot.position, nearMissObstacles, ms)
            if (nm) {
                audio.nearMiss(nm.side, 0.7 + nm.tightness * 0.5)
                prefs.nearMiss()
                chaseCam.addShake(0.28 + nm.tightness * 0.28, 1.1)
                showToast(`NEAR MISS · ${nm.label}`)
            }
        }

        // Scenic Slipstream Boost Rings
        let ringsChanged = false
        for (let i = 0; i < slipRings.length; i++) {
            const r = slipRings[i]
            r.cooldown = Math.max(0, r.cooldown - dt)
            if (r.pulse > 0) {
                r.pulse = Math.max(0, r.pulse - dt * 2.2)
                ringDummy.position.copy(r.pos)
                ringDummy.lookAt(r.lookTarget)
                ringDummy.scale.setScalar(1 + r.pulse * 0.28)
                ringDummy.updateMatrix()
                slipGlowMesh.setMatrixAt(i, ringDummy.matrix)
                ringsChanged = true
            }
            if (active && !descending && !photoMode && r.cooldown <= 0 && pilot.position.distanceTo(r.pos) < 10.5) {
                r.cooldown = 3.5
                r.pulse = 1.0
                kinematics.addExternalBoost(54, 96)
                chaseCam.addShake(0.36, 1.2)
                audio.slipstream(3)
                prefs.slipstream()
                showToast(`SLIPSTREAM · ${r.label}`)
            }
        }
        if (ringsChanged) slipGlowMesh.instanceMatrix.needsUpdate = true

        // Automatic Museum Passport stamp when flying close to an exhibition station
        if (active && !descending) {
            for (const n of nodes) {
                if (n.p.distanceTo(pilot.position) < 23 && !achievements.hasPassport(n.id)) {
                    achievements.recordPassport(n.id)
                }
            }
        }

        for (const body of planets) {
            offset.copy(pilot.position).sub(body.position)
            if (offset.length() < body.r + 8) pilot.position.copy(body.position).add(offset.setLength(body.r + 8))
            body.root.rotation.y += dt * 0.012
        }

        craft.rotation.z = kinematics.roll
        craft.position.y = prefs.reducedMotion ? 0.025 * Math.sin(time * 1.4) : 0.09 * Math.sin(time * 2.1)
        const flare = photoMode ? 0.12 : (flight.driftActive ? flight.driftCharge * 0.45 : 0) + kinematics.snapFlash * 0.9
        craft.userData.thrust(photoMode ? 0.2 : flight.speed / 78, time, flare, { reducedMotion: prefs.reducedMotion })

        audio.update({
            speed: flight.speed,
            boost: power || kinematics.snapBoost > 10 || kinematics.externalBoost > 10,
            drift: flight.driftActive,
            slip: flight.slipAngle,
            dist,
            chord: target.chord,
            descending
        })
        sharedSky.broadcastPose(pilot.position, kinematics.yaw, kinematics.pitch, craft.rotation.z, flight.speed, ms)
    }

    contrails.update(pilot, craft, {
        speed: flight.speed,
        refSpeed: 88,
        driftActive: flight.driftActive,
        snapFlash: kinematics.snapFlash,
        visible: active && flight.speed > 4 && !chaseCam.isCockpitMode() && !photoMode
    })

    sharedSky.update(dt, time, pilot.position)

    // Velocity-reactive cosmic dust streaks around pilot
    const streakLen = 0.25 + (flight.speed / 88) * 5.2
    streakMat.opacity = photoMode ? 0.06 : T.MathUtils.clamp(flight.speed / 95, 0.05, 0.55)
    for (let i = 0; i < STREAK_COUNT; i++) {
        const s = streakOffsets[i]
        const wx = pilot.position.x + ((((s.x - pilot.position.x + 45) % 90) + 90) % 90) - 45
        const wy = pilot.position.y + ((((s.y - pilot.position.y + 28) % 56) + 56) % 56) - 28
        const wz = pilot.position.z + ((((s.z - pilot.position.z + 45) % 90) + 90) % 90) - 45
        dummy.position.set(wx, wy, wz)
        dummy.quaternion.copy(pilot.quaternion)
        dummy.scale.set(1, 1, streakLen)
        dummy.updateMatrix()
        streaks.setMatrixAt(i, dummy.matrix)
    }
    streaks.instanceMatrix.needsUpdate = true

    sky.position.copy(pilot.position)

    chaseCam.update(photoMode ? rawDt : dt, pilot, {
        craft,
        active,
        speed: flight.speed,
        driftActive: flight.driftActive,
        driftCharge: flight.driftCharge,
        lateralSpeed: flight.lateralSpeed,
        snapFlash: kinematics.snapFlash,
        transitBoostFov: descending ? 14 * descentProgress : 0,
        photoSteerX: photoMode ? x : 0,
        photoSteerY: photoMode ? y : 0
    })

    for (const n of nodes) {
        n.station.rotation.z += dt * 0.1
        if (n.id === 'mote') {
            n.core.rotation.y = Math.sin(time * 0.55) * 0.42
            n.core.rotation.x = Math.sin(time * 0.7) * 0.12
        } else {
            n.core.rotation.y += dt * 0.42
            n.core.rotation.x += dt * 0.18
        }
        if (n.liveAnim) n.liveAnim(dt, time)
    }

    spatialHud.update({
        camera,
        waypointPos: target.p,
        waypointDist: dist,
        waypointAccent: target.accent,
        pilotPos: pilot.position,
        driftActive: flight.driftActive,
        driftCharge: flight.driftCharge,
        snapFlash: kinematics.snapFlash,
        hidden: !active || descending || panel.open || photoMode || capture.cinemaMode,
        nowMs: ms
    })

    if (photoCaptureBar) {
        photoCaptureBar.hidden = !photoMode || panel.open || descending || capture.cinemaMode
    }

    $('targetEdition').textContent = target.edition
    $('targetName').textContent = target.name
    $('range').textContent = Math.round(dist) + ' m' + (photoMode ? ' · PHOTO' : auto ? ' · AUTOPILOT' : flight.driftActive ? ' · DRIFT' : '')
    $('speed').textContent = Math.round(photoMode ? 0 : flight.speed)
    $('dock').textContent = target.kind === 'surface' ? 'Descend to DRIFT MONOLITH' : `Dock with ${target.name}`
    $('dock').hidden = !active || descending || dist > 25 || photoMode

    renderer.render(scene, camera)
    // Tier 1 Flight Postcard synchronous same-tick capture (must run immediately after renderer.render)
    capture.onPostRender()
    requestAnimationFrame(frame)
}

if (new URLSearchParams(location.search).get('debug') === '1') {
    window.__orbitDebug = {
        focusStation(id) {
            const idx = nodes.findIndex(n => n.id === id)
            if (idx < 0) return false
            selected = idx
            launch()
            const st = nodes[idx]
            pilot.position.set(st.p.x, st.p.y - 1.2, st.p.z + 24)
            kinematics.yaw = 0
            kinematics.pitch = 0
            kinematics.speed = 0
            kinematics.velocity.set(0, 0, 0)
            pilot.rotation.set(0, 0, 0, 'YXZ')
            chaseCam.initialized = false
            return true
        },
        setPose(x, y, z, yaw = 0, pitch = 0, speed = 28) {
            launch()
            pilot.position.set(x, y, z)
            kinematics.yaw = yaw
            kinematics.pitch = pitch
            kinematics.speed = speed
            pilot.rotation.set(pitch, yaw, 0, 'YXZ')
            kinematics.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
            kinematics.velocity.copy(kinematics.forward).multiplyScalar(speed)
            chaseCam.initialized = false
            contrails.reset(pilot)
        },
        setAutopilot(stationId) {
            const idx = nodes.findIndex(n => n.id === stationId)
            if (idx < 0) return false
            selected = idx
            launch()
            auto = true
            return true
        },
        setCamera: id => selectCameraMode(id, true),
        setHull(id, { force = true } = {}) {
            const hull = HULLS.find(h => h.id === id)
            if (!hull) return false
            if (force && hull.specialId) achievements.unlockSpecial(hull.specialId)
            return Boolean(equipVesselHull(hull.id, { announce: false }))
        },
        setTrim(id) {
            const skin = SKINS.find(s => s.id === id)
            if (!skin) return false
            achievements.skinId = skin.id
            applyActiveTrim()
            return true
        },
        unlockSpecial: id => achievements.unlockSpecial(id),
        capturePostcard: (aspect = '16:9') => capture.capturePostcard({ aspect, share: false, download: false }),
        exportPassport: (aspect = '16:9') => exportPassportSheet({ aspect, achievements, archive, share: false, download: false }),
        setReducedMotion: on => {
            prefs.reducedMotion = Boolean(on)
            chaseCam.setReducedMotion(prefs.reducedMotion)
            return prefs.reducedMotion
        },
        triggerShake: (amt = 0.85) => chaseCam.addShake(amt, 2.0),
        setCinemaMode: (on, opts) => capture.setCinemaMode(on, opts),
        openCaptureModal: () => openCaptureModal(),
        openPassport: () => openPassportModal(),
        openAtlas: () => openAtlasModal(),
        openArchive: (tab = 'discoveries') => openArchiveModal(tab, false),
        clearArchive: () => archive.clearAll(),
        getDrawCalls: () => renderer.info?.render?.drawCalls ?? renderer.info?.render?.calls ?? 0,
        getState: () => ({
            cameraMode: chaseCam.mode,
            cameraShake: +chaseCam.shake.toFixed(3),
            cameraFov: +camera.fov.toFixed(2),
            reducedMotion: prefs.reducedMotion,
            sensitivity: prefs.sensitivityId,
            haptics: prefs.hapticsEnabled,
            selected: nodes[selected].id,
            hullId: achievements.currentHull().id,
            trimId: achievements.currentSkin().id,
            porcelainTrimUnlocked: achievements.hasSpecial('porcelain_awaken'),
            inkTrimUnlocked: achievements.hasSpecial('ink_awaken'),
            capture: capture.getStatus(),
            archive: archive.getSummary(),
            presence: sharedSky.getStatus()
        })
    }
}

// ---------------------------------------------------------------------------
// 8. Embed API: the museum homepage frames this page (public/museum/reel/orbit-portal.js)
// ---------------------------------------------------------------------------
tuOrbit = installEmbedAPI({
    page: 'orbit',
    audio,
    $,
    isLaunched: () => active,
    launch(api, opts = {}) {
        const hint = $('instructions')?.textContent || ''
        const was = active
        launch()
        if (!was && opts.showHint !== false && hint) api.showToast(hint, 4200)
        return !was
    }
})

renderer.init().then(() => {
    const backendName = renderer.backend?.constructor?.name || 'WebGPU'
    const backend = backendName.includes('WebGPU') ? 'WEBGPU' : 'WEBGL2'
    const badge = $('rendererBadge')
    if (badge) badge.textContent = backend
    tuOrbit.markReady(backend)
    requestAnimationFrame(frame)
}).catch(err => {
    console.error(err)
    $('instructions').textContent = '3D graphics are unavailable in this browser.'
    $('launch').hidden = true
    tuOrbit.markError(err)
})
