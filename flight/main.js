import * as T from 'three/webgpu'
import {
    Fn,
    abs,
    cameraPosition,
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
    vec3,
    vec4
} from 'three/tsl'
import { createShip } from './ship.js'
import { DESTINATIONS } from './atlas.js'
import { DriftAudio } from './audio.js'
import { SharedSky } from './presence.js'
import { installEmbedAPI } from './embed.js'

const $ = id => document.getElementById(id)
const canvas = $('space')
const panel = $('panel')
const shroud = $('shroud')
const toastEl = $('toast')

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
    // Layered trigonometric galactic dust & subtle deep-field drift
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

    // TSL Fresnel atmospheric rim glow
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

const nodes = DESTINATIONS.map(dest => {
    const p = new T.Vector3(...dest.position)
    const station = new T.Group()
    station.position.copy(p)
    scene.add(station)

    const beaconMat = new T.MeshBasicMaterial({ color: dest.color })
    // Twin architectural aperture rings
    for (const z of [-1.7, 1.7]) {
        const outer = new T.Mesh(new T.TorusGeometry(7.6, 0.48, 10, 64), darkMetal)
        outer.position.z = z
        const glow = new T.Mesh(new T.TorusGeometry(7.15, 0.1, 8, 64), beaconMat)
        glow.position.z = z
        station.add(outer, glow)
    }
    // 8 sculptural radial struts
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const lug = new T.Mesh(new T.BoxGeometry(0.55, 1.4, 4.1), i % 2 === 0 ? brassMetal : darkMetal)
        lug.position.set(7.6 * Math.sin(a), 7.6 * Math.cos(a), 0)
        lug.rotation.z = -a
        station.add(lug)
    }

    // Distinct sculptural core per exhibition
    const core = new T.Group()
    if (dest.id === 'from-within') {
        const crystal = new T.Mesh(
            new T.OctahedronGeometry(2.6, 1),
            new T.MeshStandardMaterial({ color: 0x8be8ff, emissive: 0x1e5c78, emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.12, wireframe: true })
        )
        const inner = new T.Mesh(new T.SphereGeometry(1.5, 24, 18), new T.MeshBasicMaterial({ color: 0xdcfbff, transparent: true, opacity: 0.65 }))
        core.add(crystal, inner)
    } else if (dest.id === 'meniscus') {
        // A polished acoustic droplet inside two tilted standing-wave rings
        const drop = new T.Mesh(
            new T.SphereGeometry(1.9, 28, 20),
            new T.MeshStandardMaterial({ color: 0x449daa, emissive: 0x1e5c78, emissiveIntensity: 0.75, metalness: 0.94, roughness: 0.08 })
        )
        const ring = new T.Mesh(new T.TorusGeometry(3.4, 0.08, 8, 48), beaconMat)
        const outerRing = new T.Mesh(new T.TorusGeometry(4.4, 0.05, 8, 48), new T.MeshBasicMaterial({ color: 0xf1eee7, transparent: true, opacity: 0.45 }))
        ring.rotation.x = Math.PI / 2.1
        outerRing.rotation.x = Math.PI / 2.1
        core.add(drop, ring, outerRing)
    } else if (dest.id === 'living-encyclopedia') {
        // A wireframe lattice in the artwork's live green around a bright seed, with one thin tilted orbit
        const lattice = new T.Mesh(
            new T.IcosahedronGeometry(2.5, 1),
            new T.MeshStandardMaterial({ color: 0x7fe0b5, emissive: 0x16484c, emissiveIntensity: 0.85, metalness: 0.85, roughness: 0.18, wireframe: true })
        )
        const seed = new T.Mesh(new T.SphereGeometry(0.85, 20, 16), new T.MeshBasicMaterial({ color: 0xf1eee7, transparent: true, opacity: 0.8 }))
        const orbit = new T.Mesh(new T.TorusGeometry(3.9, 0.05, 8, 64), beaconMat)
        orbit.rotation.x = Math.PI / 2.6
        core.add(lattice, seed, orbit)
    } else if (dest.id === 'the-second-hand') {
        // Stretched linen canvas plane framed in warm beechwood/ochre with orbiting pigment spheres
        const canvasPlane = new T.Mesh(
            new T.BoxGeometry(3.2, 4.0, 0.14),
            new T.MeshStandardMaterial({ color: 0xf4f1ea, emissive: 0x3b2c1a, emissiveIntensity: 0.45, roughness: 0.72, metalness: 0.08 })
        )
        const frame = new T.Mesh(
            new T.BoxGeometry(3.55, 4.35, 0.08),
            new T.MeshStandardMaterial({ color: 0xd49a5a, emissive: 0x4d3114, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.55, wireframe: true })
        )
        const paletteRing = new T.Mesh(new T.TorusGeometry(3.7, 0.06, 8, 56), beaconMat)
        paletteRing.rotation.x = Math.PI / 2.4
        const pigmentColors = [0xd49a5a, 0x2b4d8c, 0xc7da58]
        pigmentColors.forEach((hex, i) => {
            const ang = (i / pigmentColors.length) * Math.PI * 2
            const orb = new T.Mesh(
                new T.SphereGeometry(0.42, 16, 12),
                new T.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.3 })
            )
            orb.position.set(Math.cos(ang) * 3.7, Math.sin(ang) * 0.9, Math.sin(ang) * 3.7)
            core.add(orb)
        })
        core.add(canvasPlane, frame, paletteRing)
    } else if (dest.id === 'scientific-atlas') {
        const orb = new T.Mesh(
            new T.IcosahedronGeometry(2.4, 2),
            new T.MeshStandardMaterial({ color: 0x160a0d, emissive: 0x4a1218, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.65 })
        )
        const halo = new T.Mesh(new T.TorusGeometry(3.8, 0.06, 8, 48), beaconMat)
        halo.rotation.x = Math.PI / 2.4
        core.add(orb, halo)
    } else if (dest.id === 'meridian') {
        const portal = new T.Mesh(
            new T.RingGeometry(2.6, 4.9, 48),
            new T.MeshBasicMaterial({ color: dest.color, transparent: true, opacity: 0.22, side: T.DoubleSide })
        )
        core.add(portal)
    } else {
        // Things Unimagined Aperture symbol in 3D
        const pillarL = new T.Mesh(new T.BoxGeometry(0.7, 5.2, 0.7), brassMetal)
        pillarL.position.x = -1.8
        const pillarR = new T.Mesh(new T.BoxGeometry(0.7, 5.2, 0.7), brassMetal)
        pillarR.position.x = 1.8
        const eye = new T.Mesh(new T.SphereGeometry(0.9, 20, 16), beaconMat)
        core.add(pillarL, pillarR, eye)
    }
    station.add(core)

    return { ...dest, p, station, core }
})

// ---------------------------------------------------------------------------
// 4. Sculptural Asteroid Belt + Velocity-Reactive Warp Dust Streaks
// ---------------------------------------------------------------------------
const rocks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ color: 0x5f5760, roughness: 0.92, metalness: 0.18, flatShading: true }),
    170
)
const dummy = new T.Object3D()
for (let i = 0; i < rocks.count; i++) {
    const a = random() * Math.PI * 2
    const r = 115 + random() * 98
    dummy.position.set(Math.cos(a) * r, -34 + random() * 26, -155 + Math.sin(a) * r)
    dummy.scale.setScalar(0.32 + random() * 2.1)
    dummy.scale.y *= 0.58
    dummy.rotation.set(random() * 3, random() * 3, random() * 3)
    dummy.updateMatrix()
    rocks.setMatrixAt(i, dummy.matrix)
}
scene.add(rocks)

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
// 5. Player Vessel, Generative Audio & Persistent Shared Sky
// ---------------------------------------------------------------------------
const craft = createShip(T)
const pilot = new T.Group()
pilot.add(craft)
scene.add(pilot)

const audio = new DriftAudio()
let toastTimer = null
function showToast(text) {
    if (!toastEl) return
    toastEl.textContent = text
    toastEl.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600)
}

const sharedSky = new SharedSky(T, scene, {
    onCount: ({ pilots, beacons, live }) => {
        const el = $('skyStatus')
        if (!el) return
        el.innerHTML = `<span class="dot ${live ? 'live' : ''}"></span>${pilots} ${pilots === 1 ? 'PILOT' : 'PILOTS'} · ${beacons} BEACONS`
    },
    onBeaconChime: b => {
        audio.chime(659.25, 0.9, 0.1)
        showToast(`SIGNAL PASSED · ${b.label}`)
    }
})

// ---------------------------------------------------------------------------
// 6. Flight State, Mobile-First Touch + Gyroscope & Seamless Descent
// ---------------------------------------------------------------------------
let active = false
let boost = false
let auto = false
let descending = false
let descentProgress = 0
let selected = 0
let yaw = 0
let pitch = 0
let speed = 0
let time = 0
let last = 0
let touch = null
let steerX = 0
let steerY = 0
let gyroEnabled = false
let gyroX = 0
let gyroY = 0
let gyroBaseBeta = null

const keys = new Set()
const forward = new T.Vector3()
const offset = new T.Vector3()
const look = new T.Vector3()
const velocity = new T.Vector3()

$('instructions').textContent = isMobile
    ? 'Drag anywhere to steer · Hold Boost to warp · Toggle Gyro for tilt flight'
    : 'Drag or WASD / Arrows to steer · Hold Shift to warp · B to drop beacon'

function launch() {
    if (active) return
    active = true
    $('launch').hidden = true
    $('instructions').hidden = true
}

function release() {
    boost = false
    steerX = steerY = 0
    touch = null
    keys.clear()
    $('boost').classList.remove('on')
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

// One-thumb pointer steering anywhere on canvas
canvas.onpointerdown = e => {
    if (touch || descending) return
    launch()
    auto = false
    touch = { x: e.clientX, y: e.clientY, id: e.pointerId }
    canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = e => {
    if (touch?.id !== e.pointerId) return
    steerX = T.MathUtils.clamp((e.clientX - touch.x) / 68, -1, 1)
    steerY = T.MathUtils.clamp((touch.y - e.clientY) / 76, -1, 1)
}
canvas.onlostpointercapture = () => {
    touch = null
    steerX = steerY = 0
}

// Ergonomic Boost thumb pad
$('boost').onpointerdown = e => {
    if (descending) return
    launch()
    boost = true
    e.currentTarget.setPointerCapture(e.pointerId)
    $('boost').classList.add('on')
}
$('boost').onlostpointercapture = () => {
    boost = false
    $('boost').classList.remove('on')
}

// Drop Persistent Orbital Beacon
function triggerDropBeacon() {
    launch()
    const target = nodes[selected]
    const b = sharedSky.dropBeacon(pilot.position, target.accent)
    audio.chime(587.33, 1.0, 0.14)
    showToast(`BEACON DEPLOYED · ${b.label}`)
}
$('beaconBtn').onclick = triggerDropBeacon

// Audio Toggle
$('audioBtn').onclick = () => {
    const on = audio.toggle()
    $('audioBtn').classList.toggle('on', on)
    $('audioBtn').setAttribute('aria-pressed', String(on))
    if (on) audio.chime(523.25, 0.6, 0.1)
}

// Optional Mobile Gyroscope Tilt-to-Steer (with iOS permission flow)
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

// Keyboard controls
window.onkeydown = e => {
    if (panel.open || descending) return
    if (e.code === 'KeyB') {
        e.preventDefault()
        triggerDropBeacon()
        return
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault()
        launch()
        keys.add(e.code)
        auto = false
    }
}
window.onkeyup = e => keys.delete(e.code)

// Seamless transit out of the Atlas: the descent into DRIFT MONOLITH, or a wormhole to an exhibition
function beginAtmosphericDescent(url = '/exhibitions/drift/?entry=descent', label = 'SECTOR TRANSIT · DRIFT MONOLITH') {
    if (descending) return
    descending = true
    descentProgress = 0
    release()
    auto = false
    audio.chime(220, 1.3, 0.16)
    shroud.classList.add('entering')
    shroud.querySelector('.shroud-label').textContent = label
    setTimeout(() => {
        location.assign(url)
    }, 1150)
}

// Ascent arrival shimmer when returning from DRIFT MONOLITH (/exhibitions/drift/)
if (new URLSearchParams(location.search).get('entry') === 'ascent') {
    shroud.classList.add('ascending')
    shroud.querySelector('.shroud-label').textContent = 'ORBITAL INSERTION · ORBITAL ATLAS'
    setTimeout(() => shroud.classList.remove('ascending'), 900)
}

// Atlas & Exhibition Detail Dialog
function openPanel(title, eyebrow = 'ORBITAL ATLAS') {
    release()
    $('panelEyebrow').textContent = eyebrow
    $('panelTitle').textContent = title
    $('panelBody').replaceChildren()
    panel.showModal()
}

function addRow({ eyebrow, title, right, onClick, href }) {
    const el = document.createElement(href ? 'a' : 'button')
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

$('nav').onclick = () => {
    openPanel('Orbital Atlas', 'THINGS UNIMAGINED · FLIGHT MODE')
    nodes.forEach((n, i) => {
        const d = Math.round(n.p.distanceTo(pilot.position))
        addRow({
            eyebrow: `${n.edition} · ${n.subtitle}`,
            title: n.name,
            right: `${d} m`,
            onClick: () => {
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

$('close').onclick = () => panel.close()

$('dock').onclick = () => {
    const n = nodes[selected]
    audio.chime(n.chord[2], 0.9, 0.14)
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

let lastCamera = false
function frame(ms) {
    const dt = Math.min((ms - last) / 1000, 0.055)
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

    if (!panel.open) {
        if (descending) {
            descentProgress = Math.min(1, descentProgress + dt * 0.85)
            pitch = T.MathUtils.damp(pitch, -0.95, 2.8, dt)
            speed = T.MathUtils.damp(speed, 135, 2.2, dt)
        } else if (auto) {
            const goal = Math.atan2(-delta.x, -delta.z)
            yaw += Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)) * Math.min(1, dt * 3.8)
            pitch = T.MathUtils.damp(pitch, Math.asin(delta.y / Math.max(0.01, dist)), 4, dt)
        } else {
            yaw -= x * dt * 1.45
            pitch = T.MathUtils.clamp(pitch + y * dt * 1.15, -1.32, 1.32)
        }

        const power = boost || keys.has('ShiftLeft') || keys.has('ShiftRight')
        let wanted = active ? (power ? 88 : 16) : 0
        if (auto && !descending) wanted = Math.min(72, Math.max(0, (dist - 12) * 0.85))
        if (auto && !descending && dist < 13) wanted = 0
        if (!descending) speed = T.MathUtils.damp(speed, wanted, 2.9, dt)

        pilot.rotation.set(pitch, yaw, 0, 'YXZ')
        forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
        velocity.lerp(offset.copy(forward).multiplyScalar(speed), 1 - Math.exp(-4.5 * dt))
        pilot.position.addScaledVector(velocity, dt)

        for (const body of planets) {
            offset.copy(pilot.position).sub(body.position)
            if (offset.length() < body.r + 8) pilot.position.copy(body.position).add(offset.setLength(body.r + 8))
            body.root.rotation.y += dt * 0.012
        }

        craft.rotation.z = T.MathUtils.damp(craft.rotation.z, -x * 0.58 + (active ? 0 : -0.09), 4.2, dt)
        craft.position.y = 0.09 * Math.sin(time * 2.1)
        craft.userData.thrust(speed / 78, time)

        // Dynamic warp FOV
        const targetFov = 56 + Math.min(18, (speed / 88) * 14) + (descending ? 14 * descentProgress : 0)
        if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = T.MathUtils.damp(camera.fov, targetFov, 4, dt)
            camera.updateProjectionMatrix()
        }

        audio.update({ speed, boost: power, dist, chord: target.chord, descending })
        sharedSky.broadcastPose(pilot.position, yaw, pitch, craft.rotation.z, speed, ms)
    }

    // Update shared sky peers & beacons
    sharedSky.update(dt, time, pilot.position)

    // Update velocity-reactive cosmic dust streaks around pilot
    const streakLen = 0.25 + (speed / 88) * 5.2
    streakMat.opacity = T.MathUtils.clamp(speed / 95, 0.05, 0.55)
    for (let i = 0; i < STREAK_COUNT; i++) {
        const s = streakOffsets[i]
        // Wrap streaks inside a 90m box around pilot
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

    const chase = innerWidth < innerHeight ? 12.8 : 8.6
    offset.set(active ? 0 : 0.72, active ? 3.1 : 3.85, chase).applyQuaternion(pilot.quaternion).add(pilot.position)
    if (!lastCamera) camera.position.copy(offset)
    else camera.position.lerp(offset, 1 - Math.exp(-5.2 * dt))
    lastCamera = true
    look.set(0, 1.05, -7.5).applyQuaternion(pilot.quaternion).add(pilot.position)
    camera.lookAt(look)

    for (const n of nodes) {
        n.station.rotation.z += dt * 0.1
        n.core.rotation.y += dt * 0.42
        n.core.rotation.x += dt * 0.18
    }

    $('targetEdition').textContent = target.edition
    $('targetName').textContent = target.name
    $('range').textContent = Math.round(dist) + ' m' + (auto ? ' · AUTOPILOT' : '')
    $('speed').textContent = Math.round(speed)
    $('dock').textContent = target.kind === 'surface' ? 'Descend to DRIFT MONOLITH' : `Dock with ${target.name}`
    $('dock').hidden = !active || descending || dist > 25

    renderer.render(scene, camera)
    requestAnimationFrame(frame)
}

// ---------------------------------------------------------------------------
// 8. Embed API: the museum homepage frames this page (public/museum/reel/orbit-portal.js)
// ---------------------------------------------------------------------------
const tuOrbit = installEmbedAPI({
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
