// Things Unimagined · DRIFT MONOLITH - Meridian Frontier (Expansive Open-Space Playground)
// Clean, uncluttered 2,400m+ open cosmos with 6 interconnected landmarks, Slipstream Boost Rings,
// Decoupled Zero-G Drift + Snap-Out Boost, Near-Miss Rush, Flow Resonance (x1-x8), and pooled VFX.
import * as T from 'three/webgpu'
import {
    Fn,
    abs,
    atan,
    cameraPosition,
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
import { createShip, createContrails } from './ship.js'
import { DriftAudio } from './audio.js'
import { SharedSky } from './presence.js'
import { ACHIEVEMENTS, PASSPORT_STATIONS, SKINS, AchievementStore } from './achievements.js'
import { installEmbedAPI } from './embed.js'
import { FlightKinematics } from './kinematics.js'
import { ChaseCamera } from './camera.js'
import { SpatialHud } from './hud.js'

const $ = id => document.getElementById(id)
const canvas = $('space')
const panel = $('panel')
const shroud = $('shroud')
const toastEl = $('toast')
const achBanner = $('achBanner')
const interactBtn = $('interactBtn')
const isStandalone = document.documentElement.dataset.standalone === '1'
const ASCENT_URL = '/orbit/?entry=ascent'

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(60, 1, 0.2, 26000)

const renderer = new T.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const isMobile = matchMedia('(pointer:coarse)').matches || innerWidth < 768
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 1.85))
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.16
scene.background = new T.Color(0x030509)

scene.add(new T.HemisphereLight(0xd8ecff, 0x381d2c, 1.9))
const keyLight = new T.DirectionalLight(0xffdcb2, 3.2)
keyLight.position.set(220, 180, 140)
scene.add(keyLight)
const rimLight = new T.DirectionalLight(0x5ee0ff, 2.5)
rimLight.position.set(-180, -90, -260)
scene.add(rimLight)

let seed = 90421
function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
}

// ---------------------------------------------------------------------------
// 1. Clean, Vast TSL Deep-Space Nebula Sky + 3-Tier Starfield + Distant Giant
// ---------------------------------------------------------------------------
const sky = new T.Group()
scene.add(sky)

const domeMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false })
domeMat.colorNode = Fn(() => {
    const d = positionLocal.normalize()
    const t = tslTime.mul(0.012)
    const a = sin(d.x.mul(4.5).add(d.y.mul(3.4)).add(t)).mul(0.5).add(0.5)
    const b = sin(d.z.mul(7.0).sub(d.x.mul(4.8)).add(a.mul(2.6))).mul(0.5).add(0.5)
    const c = cos(d.y.mul(10.5).add(d.z.mul(7.6)).sub(t.mul(1.4))).mul(0.5).add(0.5)
    const n = a.mul(0.46).add(b.mul(0.34)).add(c.mul(0.2))

    const axis = vec3(0.24, 0.87, -0.42).normalize()
    const band = exp(abs(dot(d, axis)).mul(-4.6).add(n.mul(0.75)))
    const glow = band.mul(pow(max(float(0.0), n.sub(0.24)).mul(1.65), float(2.1)))

    const voidCol = vec3(0.01, 0.014, 0.028)
    const roseGold = mix(vec3(0.26, 0.12, 0.22), vec3(0.44, 0.27, 0.16), b)
    const deepTeal = vec3(0.06, 0.25, 0.36)

    const sunDir = vec3(0.62, 0.34, -0.7).normalize()
    const sunHalo = pow(max(float(0.0), dot(d, sunDir)), float(18.0)).mul(0.5)
    return voidCol.add(glow.mul(mix(roseGold, deepTeal, a))).add(vec3(1.0, 0.75, 0.48).mul(sunHalo))
})()
sky.add(new T.Mesh(new T.SphereGeometry(16000, 44, 32), domeMat))

for (const [count, size, opacity] of [[isMobile ? 2200 : 3800, 1.4, 0.78], [650, 2.3, 0.9], [140, 3.5, 0.96]]) {
    const xyz = []
    const colors = []
    for (let i = 0; i < count; i++) {
        const th = random() * Math.PI * 2
        const h = random() * 2 - 1
        const r = Math.sqrt(1 - h * h)
        xyz.push(11000 * r * Math.cos(th), 11000 * h, 11000 * r * Math.sin(th))
        const hue = random() < 0.35 ? 0.08 + random() * 0.08 : 0.52 + random() * 0.18
        const col = new T.Color().setHSL(hue, 0.18 + random() * 0.36, 0.68 + random() * 0.3)
        colors.push(col.r, col.g, col.b)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    sky.add(new T.Points(g, new T.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity, depthWrite: false })))
}

function createDistantGiant(x, y, z, r) {
    const c = document.createElement('canvas')
    c.width = 512; c.height = 256
    const ctx = c.getContext('2d')
    const img = ctx.createImageData(c.width, c.height)
    const stops = ['#1d1828', '#523b4c', '#a97b68', '#e8c49d', '#7ebbc8'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))
    for (let j = 0; j < c.height; j++) {
        for (let i = 0; i < c.width; i++) {
            const a = (i / c.width) * Math.PI * 2
            const b = j / c.height
            const storm = Math.sin(a * 3 + Math.sin(b * 18)) * Math.sin(b * Math.PI)
            const f = T.MathUtils.clamp(0.48 + 0.25 * Math.sin(b * 46 + storm) + 0.14 * Math.sin(b * 110) + 0.08 * Math.cos(b * 14), 0, 0.999) * (stops.length - 1)
            const k = Math.floor(f), off = (j * c.width + i) * 4
            for (let q = 0; q < 3; q++) img.data[off + q] = T.MathUtils.lerp(stops[k][q], stops[k + 1][q], f - k)
            img.data[off + 3] = 255
        }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.z = 0.24; scene.add(g)
    g.add(new T.Mesh(new T.SphereGeometry(r, 48, 32), new T.MeshStandardMaterial({ map: tex, roughness: 0.92 })))

    const rimMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })
    rimMat.colorNode = vec3(0.55, 0.88, 1.0)
    rimMat.opacityNode = Fn(() => {
        const vd = cameraPosition.sub(positionWorld).normalize()
        return pow(float(1.0).sub(max(float(0.0), dot(normalWorld.normalize(), vd))), float(3.2)).mul(0.8)
    })()
    g.add(new T.Mesh(new T.SphereGeometry(r * 1.04, 40, 28), rimMat))

    const ringMat = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false })
    const rU = uniform(r)
    const rOut = Fn(() => {
        const nr = positionLocal.xy.length().div(rU)
        const gap = smoothstep(float(0.015), float(0.032), abs(nr.sub(1.78)))
        const bands = sin(nr.mul(180.0)).mul(0.5).add(0.5)
        const edge = smoothstep(float(1.26), float(1.34), nr).mul(float(1.0).sub(smoothstep(float(2.05), float(2.22), nr)))
        return vec4(mix(vec3(0.5, 0.38, 0.34), vec3(0.95, 0.82, 0.66), bands), edge.mul(gap).mul(0.38))
    })()
    ringMat.colorNode = rOut.rgb; ringMat.opacityNode = rOut.a
    const ring = new T.Mesh(new T.RingGeometry(r * 1.26, r * 2.22, 96, 1), ringMat)
    ring.rotation.set(1.18, 0.1, 0.14)
    g.add(ring)
    return g
}
const distantGiant = createDistantGiant(-1650, 520, -2100, 460)

// Shared architectural materials
const obsidianMat = new T.MeshStandardMaterial({ color: 0x151b27, metalness: 0.86, roughness: 0.24 })
const brassMat = new T.MeshStandardMaterial({ color: 0xd9a166, metalness: 0.8, roughness: 0.22 })

// ---------------------------------------------------------------------------
// LANDMARK 1 (ORIGIN): Clean Smashable 3D "DRIFT" Monolith Letters
// ---------------------------------------------------------------------------
const DRIFT_POS = new T.Vector3(0, 6, -72)
const LETTER_STROKES = {
    D: [[-1.3, 0, 0.78, 4.5], [0.1, 1.88, 2.55, 0.76], [0.1, -1.88, 2.55, 0.76], [1.32, 0, 0.78, 3.3]],
    R: [[-1.3, 0, 0.78, 4.5], [0.1, 1.88, 2.55, 0.76], [0.1, 0.15, 2.45, 0.72], [1.28, 1.0, 0.78, 1.85], [0.88, -1.08, 0.78, 2.15, -0.35]],
    I: [[0, 0, 0.86, 4.5], [0, 1.9, 2.45, 0.7], [0, -1.9, 2.45, 0.7]],
    F: [[-1.2, 0, 0.78, 4.5], [0.15, 1.88, 2.65, 0.76], [-0.05, 0.15, 2.15, 0.72]],
    T: [[0, 0, 0.86, 4.5], [0, 1.9, 3.3, 0.76]]
}
const letterFaceMat = new T.MeshStandardMaterial({ color: 0xf0ece2, metalness: 0.38, roughness: 0.28 })
const letterTrimMat = new T.MeshStandardMaterial({ color: 0xe6a868, emissive: 0x7a481e, emissiveIntensity: 0.7, metalness: 0.78, roughness: 0.22 })

const monolithLetters = []
;['D', 'R', 'I', 'F', 'T'].forEach((ch, idx) => {
    const group = new T.Group()
    for (const [x, y, w, h, rot = 0] of LETTER_STROKES[ch]) {
        const block = new T.Mesh(new T.BoxGeometry(w, h, 1.55), letterFaceMat)
        block.position.set(x, y, 0); block.rotation.z = rot
        const edge = new T.Mesh(new T.BoxGeometry(w + 0.18, h + 0.18, 0.42), letterTrimMat)
        edge.position.set(x, y, 0.64); edge.rotation.z = rot
        group.add(block, edge)
    }
    group.scale.setScalar(1.65)
    const home = new T.Vector3((idx - 2) * 8.8, 6, -72)
    group.position.copy(home)
    scene.add(group)
    monolithLetters.push({ ch, id: `letter-${idx}`, group, home, vel: new T.Vector3(), angVel: new T.Vector3(), smashed: false })
})

function resetMonolithLetters() {
    for (const L of monolithLetters) {
        L.group.position.copy(L.home); L.group.rotation.set(0, 0, 0)
        L.vel.set(0, 0, 0); L.angVel.set(0, 0, 0); L.smashed = false
    }
    showToast('DRIFT MONOLITH REFORMED')
}

// ---------------------------------------------------------------------------
// LANDMARK 2 (EAST): THE CHROMATIC HARP - 7 Playable Giant Laser Strings
// ---------------------------------------------------------------------------
const HARP_POS = new T.Vector3(380, 48, -380)
const harpGroup = new T.Group()
harpGroup.position.copy(HARP_POS)
harpGroup.rotation.y = -0.55
scene.add(harpGroup)

const topArch = new T.Mesh(new T.BoxGeometry(116, 3.2, 4.2), obsidianMat)
topArch.position.y = 48
const botArch = new T.Mesh(new T.BoxGeometry(116, 3.2, 4.2), obsidianMat)
botArch.position.y = -48
const leftPillar = new T.Mesh(new T.BoxGeometry(4.2, 100, 4.2), brassMat)
leftPillar.position.x = -58
const rightPillar = new T.Mesh(new T.BoxGeometry(4.2, 100, 4.2), brassMat)
rightPillar.position.x = 58
harpGroup.add(topArch, botArch, leftPillar, rightPillar)

const HARP_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25]
const HARP_COLORS = [0xff7a6b, 0xffb35c, 0xffe478, 0x6bf2b2, 0x69e2ff, 0x8ea4ff, 0xd49eff]
const harpStrings = []
const pluckedStrings = new Set()

for (let i = 0; i < 7; i++) {
    const localX = (i - 3) * 15
    const mat = new T.MeshBasicMaterial({ color: HARP_COLORS[i], transparent: true, opacity: 0.78 })
    const mesh = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 94, 8), mat)
    mesh.position.x = localX
    harpGroup.add(mesh)
    harpStrings.push({ idx: i, mesh, mat, note: HARP_NOTES[i], color: HARP_COLORS[i], vibe: 0, cooldown: 0 })
}

function pluckHarpString(st) {
    if (st.cooldown > 0) return
    st.cooldown = 0.55
    st.vibe = 1.0
    pluckedStrings.add(st.idx)
    bumpFlow(1, 120)
    audio.chime(st.note, 1.4, 0.18)
    const wp = new T.Vector3()
    st.mesh.getWorldPosition(wp)
    spawnExplosion(wp, { color: st.color, radius: 14, count: 16, impulse: 12, intensity: 0.45 })
    if (pluckedStrings.size >= 3) achievements.unlock('harp_play')
}

// ---------------------------------------------------------------------------
// LANDMARK 3 (WEST): SINGULARITY SLINGSHOT - Gravitational Well + Hyper-Boost
// ---------------------------------------------------------------------------
const SINGULARITY_POS = new T.Vector3(-460, -24, -540)
const singularityGroup = new T.Group()
singularityGroup.position.copy(SINGULARITY_POS)
scene.add(singularityGroup)

singularityGroup.add(new T.Mesh(new T.SphereGeometry(48, 52, 36), new T.MeshStandardMaterial({ color: 0x04060b, metalness: 0.96, roughness: 0.05 })))

const coronaMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })
coronaMat.colorNode = Fn(() => {
    const vd = cameraPosition.sub(positionWorld).normalize()
    const rim = pow(float(1.0).sub(max(float(0.0), dot(normalWorld.normalize(), vd))), float(2.5))
    return mix(vec3(0.98, 0.68, 0.38), vec3(0.45, 0.9, 1.0), rim).mul(1.25)
})()
coronaMat.opacityNode = Fn(() => {
    const vd = cameraPosition.sub(positionWorld).normalize()
    return pow(float(1.0).sub(max(float(0.0), dot(normalWorld.normalize(), vd))), float(2.3)).mul(0.95)
})()
singularityGroup.add(new T.Mesh(new T.SphereGeometry(53, 48, 34), coronaMat))

const diskMat = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })
const diskOut = Fn(() => {
    const r = positionLocal.xy.length()
    const norm = r.sub(58.0).div(112.0)
    const ang = atan(positionLocal.y, positionLocal.x)
    const spiral = sin(r.mul(0.55).sub(tslTime.mul(1.9)).add(ang.mul(4.0))).mul(0.5).add(0.5)
    const edge = smoothstep(float(0.0), float(0.12), norm).mul(float(1.0).sub(smoothstep(float(0.65), float(1.0), norm)))
    const col = mix(vec3(1.0, 0.74, 0.42), vec3(0.45, 0.88, 1.0), norm)
    return vec4(col, edge.mul(spiral.mul(0.55).add(0.28)).mul(0.65))
})()
diskMat.colorNode = diskOut.rgb; diskMat.opacityNode = diskOut.a
const accretionDisk = new T.Mesh(new T.RingGeometry(58, 170, 140, 1), diskMat)
accretionDisk.rotation.x = Math.PI / 2.2
singularityGroup.add(accretionDisk)

const slingRing = new T.Mesh(new T.TorusGeometry(188, 2.2, 12, 120), obsidianMat)
const slingGlow = new T.Mesh(new T.TorusGeometry(184, 0.45, 8, 120), new T.MeshBasicMaterial({ color: 0xffcf78 }))
const slingGroup = new T.Group()
slingGroup.rotation.set(0.35, 0.25, 0)
slingGroup.add(slingRing, slingGlow)
singularityGroup.add(slingGroup)

const jetMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })
const jetOut = Fn(() => {
    const v = uv().y
    const fade = smoothstep(float(0.0), float(0.2), v).mul(float(1.0).sub(smoothstep(float(0.42), float(1.0), v)))
    return vec4(mix(vec3(0.98, 0.8, 0.56), vec3(0.48, 0.92, 1.0), v), fade.mul(0.24))
})()
jetMat.colorNode = jetOut.rgb; jetMat.opacityNode = jetOut.a
for (const dir of [-1, 1]) {
    const jet = new T.Mesh(new T.CylinderGeometry(3.2, 15, 520, 20, 1, true), jetMat)
    jet.position.y = dir * 285
    if (dir < 0) jet.rotation.x = Math.PI
    singularityGroup.add(jet)
}
let slingshotCooldown = 0

// ---------------------------------------------------------------------------
// LANDMARK 4 (DEEP NORTH): PRISM OBSERVATORY - Align 3 Orbiting Mirror Satellites
// ---------------------------------------------------------------------------
const PRISM_POS = new T.Vector3(40, 120, -960)
const prismGroup = new T.Group()
prismGroup.position.copy(PRISM_POS)
scene.add(prismGroup)

const prismCrystal = new T.Mesh(
    new T.OctahedronGeometry(24, 0),
    new T.MeshStandardMaterial({ color: 0x7deaff, emissive: 0x164a66, emissiveIntensity: 0.7, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.82 })
)
const prismCage = new T.Mesh(new T.OctahedronGeometry(28, 0), new T.MeshBasicMaterial({ color: 0xe6a868, wireframe: true, transparent: true, opacity: 0.45 }))
prismGroup.add(prismCrystal, prismCage)

const prismSkyBeam = new T.Mesh(
    new T.CylinderGeometry(2.4, 2.4, 1400, 14, 1, true),
    new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending })
)
prismSkyBeam.rotation.x = Math.PI / 2
prismSkyBeam.position.z = 700
prismGroup.add(prismSkyBeam)

const mirrorSats = []
for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const satGroup = new T.Group()
    const mat = new T.MeshBasicMaterial({ color: 0xffb35c })
    satGroup.add(new T.Mesh(new T.OctahedronGeometry(4.5, 0), obsidianMat))
    satGroup.add(new T.Mesh(new T.TorusGeometry(6.8, 0.35, 8, 32), mat))
    const beam = new T.Mesh(
        new T.CylinderGeometry(0.45, 0.45, 68, 8, 1, true),
        new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending })
    )
    beam.rotation.x = Math.PI / 2
    beam.position.z = 34
    satGroup.add(beam)
    scene.add(satGroup)
    mirrorSats.push({ id: `mirror-${i}`, angle: a, group: satGroup, mat, beam, aligned: false })
}
let alignedMirrors = 0

function alignMirror(sat) {
    if (sat.aligned) return
    sat.aligned = true
    sat.mat.color.setHex(0x8be8ff)
    sat.beam.material.opacity = 0.65
    alignedMirrors++
    bumpFlow(1, 250)
    audio.chime(440 + alignedMirrors * 130, 1.2, 0.16)
    spawnExplosion(sat.group.position.clone(), { color: 0x8be8ff, radius: 16, count: 22, impulse: 15, intensity: 0.65 })
    if (alignedMirrors >= 3) {
        prismSkyBeam.material.opacity = 0.38
        achievements.unlock('prism_align')
        showToast('CONSTELLATION ALIGNED · SECTOR BEAM ACTIVE')
    } else {
        showToast(`MIRROR ALIGNED · ${alignedMirrors} / 3`)
    }
}

// ---------------------------------------------------------------------------
// LANDMARK 5 (SOUTHEAST): SIGNAL FORGE CITADEL - Honest Personal Local Echo Hearth
// ---------------------------------------------------------------------------
const FORGE_POS = new T.Vector3(520, -35, 240)
const LOCAL_FORGE_KEY = 'tu-drift-local-echoes-v2'
let localEchoes = 0
try {
    const saved = parseInt(localStorage.getItem(LOCAL_FORGE_KEY) || '', 10)
    if (!Number.isNaN(saved) && saved >= 0) localEchoes = saved
} catch {}

const forgeGroup = new T.Group()
forgeGroup.position.copy(FORGE_POS)
scene.add(forgeGroup)
forgeGroup.add(new T.Mesh(new T.CylinderGeometry(8.5, 11, 6, 8), obsidianMat))
const forgeCore = new T.Mesh(new T.OctahedronGeometry(5.2, 1), new T.MeshBasicMaterial({ color: 0xffb85c, wireframe: true }))
forgeCore.position.y = 8.5
const forgeHeart = new T.Mesh(new T.SphereGeometry(2.6, 20, 16), new T.MeshBasicMaterial({ color: 0xffe8b5 }))
forgeHeart.position.y = 8.5
const forgeRing = new T.Mesh(new T.TorusGeometry(13, 0.25, 8, 56), new T.MeshBasicMaterial({ color: 0xffb85c }))
forgeRing.rotation.x = Math.PI / 2; forgeRing.position.y = 8.5
const forgeBeam = new T.Mesh(
    new T.CylinderGeometry(0.8, 2.8, 320, 12, 1, true),
    new T.MeshBasicMaterial({ color: 0xffcf78, transparent: true, opacity: 0.14, depthWrite: false, blending: T.AdditiveBlending })
)
forgeBeam.position.y = 165
forgeGroup.add(forgeCore, forgeHeart, forgeRing, forgeBeam)

const forgeCanvas = document.createElement('canvas')
forgeCanvas.width = 512; forgeCanvas.height = 176
const forgeCtx = forgeCanvas.getContext('2d')
const forgeTex = new T.CanvasTexture(forgeCanvas); forgeTex.colorSpace = T.SRGBColorSpace
function redrawForgeSign() {
    forgeCtx.clearRect(0, 0, 512, 176)
    forgeCtx.fillStyle = 'rgba(8, 12, 20, 0.9)'
    forgeCtx.strokeStyle = 'rgba(230, 168, 104, 0.8)'
    forgeCtx.lineWidth = 4
    forgeCtx.beginPath(); forgeCtx.roundRect(10, 10, 492, 156, 22); forgeCtx.fill(); forgeCtx.stroke()
    forgeCtx.fillStyle = '#e6a868'; forgeCtx.font = '600 20px ui-monospace, monospace'; forgeCtx.textAlign = 'center'
    forgeCtx.fillText('SIGNAL FORGE · LOCAL ECHOES', 256, 48)
    forgeCtx.fillStyle = '#f1eee7'; forgeCtx.font = '700 56px ui-monospace, monospace'
    forgeCtx.fillText(localEchoes.toLocaleString(), 256, 112)
    forgeCtx.fillStyle = 'rgba(241, 238, 231, 0.62)'; forgeCtx.font = '500 14px ui-monospace, monospace'
    forgeCtx.fillText('PERSONAL HEARTH · LOCAL STORAGE', 256, 146)
    forgeTex.needsUpdate = true
}
redrawForgeSign()
const forgeSign = new T.Mesh(new T.PlaneGeometry(22, 7.5), new T.MeshBasicMaterial({ map: forgeTex, transparent: true, side: T.DoubleSide }))
forgeSign.position.y = 20.5
forgeGroup.add(forgeSign)

function igniteForge() {
    localEchoes++
    try { localStorage.setItem(LOCAL_FORGE_KEY, String(localEchoes)) } catch {}
    redrawForgeSign()
    bumpFlow(1, 75)
    achievements.unlock('forge_ignite')
    audio.chime(659.25, 0.9, 0.16)
    spawnExplosion(FORGE_POS.clone().add(new T.Vector3(0, 12, 0)), { color: 0xffd166, radius: 22, count: 36, impulse: 28, intensity: 0.8 })
    showToast(`LOCAL ECHO FORGED · #${localEchoes.toLocaleString()}`)
}

// ---------------------------------------------------------------------------
// LANDMARK 6 (SOUTHWEST): SENTINEL COMBAT ARENA - Target Drones + 6 Volatile Cores
// ---------------------------------------------------------------------------
const ARENA_POS = new T.Vector3(-480, 75, 260)
const drones = []
let droneWave = 1
let waveDestroyed = 0
let combatScore = 0

const droneHullMat = new T.MeshStandardMaterial({ color: 0x1a2232, metalness: 0.85, roughness: 0.22 })
const droneEyeMat = new T.MeshBasicMaterial({ color: 0xff4c65 })
const droneHaloMat = new T.MeshBasicMaterial({ color: 0x7df0ff })
const droneHullGeo = new T.IcosahedronGeometry(2.6, 1)
const droneEyeGeo = new T.SphereGeometry(1.2, 12, 10)
const droneRingGeo = new T.TorusGeometry(4.0, 0.14, 8, 32)

function spawnDroneWave() {
    waveDestroyed = 0
    for (const d of drones) scene.remove(d.group)
    drones.length = 0
    for (let i = 0; i < 6; i++) {
        const group = new T.Group()
        group.add(new T.Mesh(droneHullGeo, droneHullMat))
        group.add(new T.Mesh(droneEyeGeo, droneEyeMat))
        const ring = new T.Mesh(droneRingGeo, droneHaloMat)
        ring.rotation.x = Math.PI / 2
        group.add(ring)
        scene.add(group)
        drones.push({
            id: `drone-${droneWave}-${i}`,
            group,
            alive: true,
            angle: (i / 6) * Math.PI * 2,
            radius: 36 + (i % 3) * 18,
            height: ((i % 2) * 2 - 1) * (10 + (i % 3) * 8),
            speed: (0.42 + droneWave * 0.08) * (i % 2 === 0 ? 1 : -1)
        })
    }
}
spawnDroneWave()

const volatileCores = []
const coreCageMat = new T.MeshStandardMaterial({ color: 0x221b22, metalness: 0.82, roughness: 0.28 })
const coreGlowMat = new T.MeshBasicMaterial({ color: 0xff5a3c })
const coreRingMat = new T.MeshBasicMaterial({ color: 0xffd275 })
const coreCageGeo = new T.OctahedronGeometry(2.6, 0)
const coreGlowGeo = new T.OctahedronGeometry(1.7, 0)
const coreRingGeo = new T.TorusGeometry(3.1, 0.12, 6, 28)
for (let i = 0; i < 6; i++) {
    const group = new T.Group()
    group.add(new T.Mesh(coreCageGeo, coreCageMat))
    group.add(new T.Mesh(coreGlowGeo, coreGlowMat))
    group.add(new T.Mesh(coreRingGeo, coreRingMat))
    const a = (i / 6) * Math.PI * 2
    const home = ARENA_POS.clone().add(new T.Vector3(Math.cos(a) * 18, (i % 2 === 0 ? 5 : -5), Math.sin(a) * 18))
    group.position.copy(home)
    scene.add(group)
    volatileCores.push({ id: `core-${i}`, group, home, alive: true, respawnAt: 0 })
}

// ---------------------------------------------------------------------------
// ARCHITECTURAL SLIPSTREAM BOOST RINGS (10 Rings = 3 InstancedMesh Draw Calls)
// ---------------------------------------------------------------------------
function lerpPos(a, b, t, yOff = 0) {
    return new T.Vector3().lerpVectors(a, b, t).add(new T.Vector3(0, yOff, 0))
}

const SLIPSTREAM_DEFS = [
    // Origin -> Chromatic Harp (East)
    { id: 'sr-1', pos: lerpPos(DRIFT_POS, HARP_POS, 0.34, 14), lookAt: HARP_POS, label: 'HARP APPROACH' },
    { id: 'sr-2', pos: lerpPos(DRIFT_POS, HARP_POS, 0.68, 22), lookAt: HARP_POS, label: 'HARP CREST' },
    // Chromatic Harp -> Prism Observatory (Deep North)
    { id: 'sr-3', pos: lerpPos(HARP_POS, PRISM_POS, 0.35, 18), lookAt: PRISM_POS, label: 'NORTHERN ARC' },
    { id: 'sr-4', pos: lerpPos(HARP_POS, PRISM_POS, 0.70, 12), lookAt: PRISM_POS, label: 'PRISM APPROACH' },
    // Prism Observatory -> Singularity Slingshot (West)
    { id: 'sr-5', pos: lerpPos(PRISM_POS, SINGULARITY_POS, 0.36, 10), lookAt: SINGULARITY_POS, label: 'HORIZON DROP' },
    { id: 'sr-6', pos: lerpPos(PRISM_POS, SINGULARITY_POS, 0.68, -8), lookAt: SINGULARITY_POS, label: 'SLINGSHOT ENTRY' },
    // Singularity -> Sentinel Arena (Southwest)
    { id: 'sr-7', pos: lerpPos(SINGULARITY_POS, ARENA_POS, 0.38, 16), lookAt: ARENA_POS, label: 'WESTERN DRIFT' },
    { id: 'sr-8', pos: lerpPos(SINGULARITY_POS, ARENA_POS, 0.72, 10), lookAt: ARENA_POS, label: 'ARENA VECTOR' },
    // Sentinel Arena -> Signal Forge Citadel (Southeast)
    { id: 'sr-9', pos: lerpPos(ARENA_POS, FORGE_POS, 0.50, 20), lookAt: FORGE_POS, label: 'SOUTHERN BRIDGE' },
    // Signal Forge -> Origin DRIFT Monolith
    { id: 'sr-10', pos: lerpPos(FORGE_POS, DRIFT_POS, 0.52, 18), lookAt: DRIFT_POS, label: 'MERIDIAN RETURN' }
]

const slipRings = SLIPSTREAM_DEFS.map(d => ({ ...d, cooldown: 0, pulse: 0 }))
const slipOuterMesh = new T.InstancedMesh(new T.TorusGeometry(13.5, 0.52, 10, 56), obsidianMat, slipRings.length)
const slipGlowMesh = new T.InstancedMesh(
    new T.TorusGeometry(12.6, 0.16, 8, 56),
    new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.86 }),
    slipRings.length
)
const slipTrimMesh = new T.InstancedMesh(new T.TorusGeometry(14.3, 0.12, 8, 56), brassMat, slipRings.length)
const ringDummy = new T.Object3D()
slipRings.forEach((r, i) => {
    ringDummy.position.copy(r.pos)
    ringDummy.lookAt(r.lookAt)
    ringDummy.scale.setScalar(1)
    ringDummy.updateMatrix()
    slipOuterMesh.setMatrixAt(i, ringDummy.matrix)
    slipGlowMesh.setMatrixAt(i, ringDummy.matrix)
    slipTrimMesh.setMatrixAt(i, ringDummy.matrix)
})
scene.add(slipOuterMesh, slipGlowMesh, slipTrimMesh)

// ---------------------------------------------------------------------------
// Sparse Ambient Dust Motes, Minimal Sculptural Asteroids & Warp Streaks
// ---------------------------------------------------------------------------
const MOTE_COUNT = isMobile ? 550 : 1000
const motePos = new Float32Array(MOTE_COUNT * 3)
const moteCol = new Float32Array(MOTE_COUNT * 3)
for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3] = (random() - 0.5) * 2200
    motePos[i * 3 + 1] = (random() - 0.5) * 800
    motePos[i * 3 + 2] = -300 + (random() - 0.5) * 2200
    const c = new T.Color(random() < 0.5 ? 0xffe0a8 : 0x8be8ff)
    moteCol[i * 3] = c.r; moteCol[i * 3 + 1] = c.g; moteCol[i * 3 + 2] = c.b
}
const moteGeo = new T.BufferGeometry()
moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
moteGeo.setAttribute('color', new T.BufferAttribute(moteCol, 3))
const motes = new T.Points(
    moteGeo,
    new T.PointsMaterial({ size: 2.2, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })
)
scene.add(motes)

const SHARD_COUNT = 36
const shards = []
const shardMesh = new T.InstancedMesh(
    new T.OctahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ color: 0x262e3d, metalness: 0.72, roughness: 0.34, flatShading: true }),
    SHARD_COUNT
)
const dummy = new T.Object3D()
for (let i = 0; i < SHARD_COUNT; i++) {
    const a = random() * Math.PI * 2
    const r = 240 + random() * 950
    shards.push({
        id: `shard-${i}`,
        pos: new T.Vector3(Math.cos(a) * r, (random() - 0.5) * 320, -240 + Math.sin(a) * r),
        rot: new T.Euler(random() * 3, random() * 3, random() * 3),
        spin: new T.Vector3((random() - 0.5) * 0.25, (random() - 0.5) * 0.25, (random() - 0.5) * 0.25),
        scale: new T.Vector3(2.4 + random() * 5, 4.5 + random() * 9, 2.4 + random() * 5)
    })
}
scene.add(shardMesh)

// Build static near-miss list (dynamic entities like mirrors/drones added in check array)
const staticNearMiss = [
    ...shards.map(s => ({ id: s.id, label: 'MONOLITH SHARD', pos: s.pos, innerR: Math.max(s.scale.x, s.scale.y) + 1.5, outerR: Math.max(s.scale.x, s.scale.y) + 14 })),
    ...monolithLetters.map(L => ({ id: L.id, label: `LETTER ${L.ch}`, pos: L.group.position, innerR: 6.5, outerR: 16.5 })),
    { id: 'sing-rim', label: 'EVENT HORIZON', pos: SINGULARITY_POS, innerR: 62, outerR: 92 },
    { id: 'forge-spire', label: 'SIGNAL FORGE', pos: FORGE_POS, innerR: 12, outerR: 28 },
    { id: 'prism-core', label: 'PRISM CRYSTAL', pos: PRISM_POS, innerR: 26, outerR: 46 }
]

const STREAK_COUNT = isMobile ? 75 : 140
const streakMat = new T.MeshBasicMaterial({ color: 0xc5f2ff, transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending })
const streaks = new T.InstancedMesh(new T.BoxGeometry(0.036, 0.036, 1), streakMat, STREAK_COUNT)
const streakOffsets = Array.from({ length: STREAK_COUNT }, () => new T.Vector3((random() - 0.5) * 105, (random() - 0.5) * 64, (random() - 0.5) * 105))
scene.add(streaks)

// ---------------------------------------------------------------------------
// POOLED VFX (Explosions, Shockwaves, Instanced Sparks, Bolts & Missiles)
// Zero per-impact geometry/material allocation & bounded draw calls!
// ---------------------------------------------------------------------------
const sharedFlashGeo = new T.SphereGeometry(1, 16, 12)
const sharedWaveGeo = new T.SphereGeometry(1, 18, 12)
const EXPLOSION_POOL_SIZE = 10
const flashPool = []
const wavePool = []
for (let i = 0; i < EXPLOSION_POOL_SIZE; i++) {
    const fm = new T.Mesh(
        sharedFlashGeo,
        new T.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })
    )
    fm.visible = false
    scene.add(fm)
    flashPool.push({ mesh: fm, active: false, age: 0, maxAge: 0.32, maxScale: 10 })

    const wm = new T.Mesh(
        sharedWaveGeo,
        new T.MeshBasicMaterial({ color: 0xff7442, transparent: true, opacity: 0.74, depthWrite: false, blending: T.AdditiveBlending })
    )
    wm.visible = false
    scene.add(wm)
    wavePool.push({ mesh: wm, active: false, age: 0, maxAge: 0.65, maxScale: 20 })
}
let expCursor = 0

// Single-draw-call InstancedMesh spark pool
const MAX_SPARKS = isMobile ? 140 : 240
const sparkGeo = new T.OctahedronGeometry(0.52, 0)
const sparkMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, blending: T.AdditiveBlending })
const sparkInstanced = new T.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS)
sparkInstanced.frustumCulled = false
const sparkSlots = Array.from({ length: MAX_SPARKS }, () => ({
    active: false,
    pos: new T.Vector3(),
    vel: new T.Vector3(),
    age: 0,
    maxAge: 0.8
}))
const zeroDummy = new T.Object3D()
zeroDummy.scale.set(0, 0, 0)
zeroDummy.updateMatrix()
const tmpColor = new T.Color(0xffffff)
for (let i = 0; i < MAX_SPARKS; i++) {
    sparkInstanced.setMatrixAt(i, zeroDummy.matrix)
    sparkInstanced.setColorAt(i, tmpColor)
}
sparkInstanced.instanceMatrix.needsUpdate = true
if (sparkInstanced.instanceColor) sparkInstanced.instanceColor.needsUpdate = true
scene.add(sparkInstanced)
let sparkCursor = 0

function spawnSparks(pos, colorHex, count, minSpeed = 18, maxSpeed = 68, maxAgeBase = 0.6) {
    tmpColor.setHex(colorHex)
    const n = Math.min(count, MAX_SPARKS)
    for (let i = 0; i < n; i++) {
        const idx = sparkCursor
        sparkCursor = (sparkCursor + 1) % MAX_SPARKS
        const s = sparkSlots[idx]
        s.active = true
        s.pos.copy(pos)
        const dx = Math.random() - 0.5
        const dy = Math.random() - 0.5
        const dz = Math.random() - 0.5
        const len = Math.hypot(dx, dy, dz) || 1
        const spd = minSpeed + Math.random() * (maxSpeed - minSpeed)
        s.vel.set((dx / len) * spd, (dy / len) * spd, (dz / len) * spd)
        s.age = 0
        s.maxAge = maxAgeBase + Math.random() * 0.55
        sparkInstanced.setColorAt(idx, tmpColor)
    }
    if (sparkInstanced.instanceColor) sparkInstanced.instanceColor.needsUpdate = true
}

// Pooled plasma bolts & homing missiles
const MAX_BOLTS = 24
const boltGeo = new T.BoxGeometry(0.24, 0.24, 4.2)
const boltMat = new T.MeshBasicMaterial({ color: 0x8be8ff })
const boltPool = Array.from({ length: MAX_BOLTS }, () => {
    const mesh = new T.Mesh(boltGeo, boltMat)
    mesh.visible = false
    scene.add(mesh)
    return { mesh, active: false, vel: new T.Vector3(), age: 0 }
})
let boltCursor = 0

const MAX_MISSILES = 8
const missileGeo = new T.ConeGeometry(0.45, 2.8, 8); missileGeo.rotateX(-Math.PI / 2)
const missileMat = new T.MeshBasicMaterial({ color: 0xffb35c })
const missilePool = Array.from({ length: MAX_MISSILES }, () => {
    const mesh = new T.Mesh(missileGeo, missileMat)
    mesh.visible = false
    scene.add(mesh)
    return { mesh, active: false, vel: new T.Vector3(), target: null, age: 0 }
})
let missileCursor = 0

function spawnExplosion(pos, { color = 0xff7442, radius = 22, count = 28, impulse = 58, intensity = 1 } = {}) {
    audio.explode(intensity)
    chaseCam.addShake(0.72 * intensity, 2.6)

    const slot = expCursor
    expCursor = (expCursor + 1) % EXPLOSION_POOL_SIZE

    const fl = flashPool[slot]
    fl.active = true; fl.age = 0; fl.maxAge = 0.32; fl.maxScale = radius * 0.65
    fl.mesh.position.copy(pos); fl.mesh.scale.setScalar(1); fl.mesh.material.opacity = 0.9; fl.mesh.visible = true

    const wv = wavePool[slot]
    wv.active = true; wv.age = 0; wv.maxAge = 0.65; wv.maxScale = radius
    wv.mesh.position.copy(pos); wv.mesh.scale.setScalar(1); wv.mesh.material.color.setHex(color); wv.mesh.material.opacity = 0.74; wv.mesh.visible = true

    spawnSparks(pos, color, count, 18, 70, 0.55)

    for (const L of monolithLetters) {
        const d = L.group.position.distanceTo(pos)
        if (d < radius * 2.5) {
            const dir = L.group.position.clone().sub(pos).normalize()
            L.vel.addScaledVector(dir, (1 - d / (radius * 2.5)) * impulse)
            L.angVel.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4)
            if (!L.smashed) { L.smashed = true; achievements.unlock('smash_name') }
        }
    }
}

function detonateCore(core, isChain = false, byMissile = false) {
    if (!core.alive) return
    core.alive = false; core.group.visible = false; core.respawnAt = time + 14
    bumpFlow(1, isChain ? 150 : 100)
    achievements.unlock('first_boom')
    if (isChain) achievements.unlock('chain_boom')
    if (byMissile) achievements.unlock('missile_hit')

    const origin = core.group.position.clone()
    spawnExplosion(origin, { color: 0xff6b3d, radius: 24, count: 32, impulse: 64, intensity: 1.2 })
    for (const other of volatileCores) {
        if (other.alive && other.group.position.distanceTo(origin) < 26) {
            setTimeout(() => detonateCore(other, true, byMissile), 130)
        }
    }
}

function destroyDrone(drone, byMissile = false) {
    if (!drone.alive) return
    drone.alive = false; drone.group.visible = false
    waveDestroyed++
    bumpFlow(1, byMissile ? 250 : 150)
    spawnExplosion(drone.group.position.clone(), { color: 0x69e2ff, radius: 18, count: 26, impulse: 44, intensity: 1.0 })
    if (byMissile) achievements.unlock('missile_hit')
    if (waveDestroyed >= 6) {
        achievements.unlock('wave_clear')
        droneWave++
        showToast(`ARENA CLEARED · WAVE ${droneWave} INCOMING`)
        setTimeout(() => spawnDroneWave(), 2400)
    }
}

// ---------------------------------------------------------------------------
// Landmarks, Player Vessel, Contrails, Flow Resonance, Audio & Shared Store
// ---------------------------------------------------------------------------
const LANDMARKS = [
    { id: 'drift', edition: '01 · ORIGIN', name: 'DRIFT MONOLITH', subtitle: 'Smashable 3D letters in open space', p: DRIFT_POS, chord: [130.81, 196.0, 293.66], accent: '#d9a166' },
    { id: 'harp', edition: '02 · EAST', name: 'Chromatic Harp', subtitle: '7 playable giant laser strings', p: HARP_POS, chord: [146.83, 220.0, 329.63], accent: '#6bf2b2' },
    { id: 'singularity', edition: '03 · WEST', name: 'Singularity Slingshot', subtitle: 'Gravity well · 260 m/s hyper-boost', p: SINGULARITY_POS, chord: [110.0, 164.81, 246.94], accent: '#ffb35c' },
    { id: 'prism', edition: '04 · DEEP NORTH', name: 'Prism Observatory', subtitle: 'Align 3 mirror satellites to fire beam', p: PRISM_POS, chord: [164.81, 246.94, 369.99], accent: '#8be8ff' },
    { id: 'forge', edition: '05 · SOUTHEAST', name: 'Signal Forge Citadel', subtitle: 'Personal local echo fireworks hearth', p: FORGE_POS, chord: [130.81, 196.0, 329.63], accent: '#ffd166' },
    { id: 'arena', edition: '06 · SOUTHWEST', name: 'Sentinel Combat Arena', subtitle: 'Target drones & chain-reaction cores', p: ARENA_POS, chord: [110.0, 146.83, 220.0], accent: '#ff5a6e' }
]

const craft = createShip(T)
const pilot = new T.Group()
pilot.position.set(0, 6, 26)
pilot.add(craft)
scene.add(pilot)

const contrails = createContrails(T, scene, { maxPts: 32 })
contrails.reset(pilot)

const audio = new DriftAudio()
let toastTimer = null
function showToast(text) {
    if (!toastEl) return
    toastEl.textContent = text; toastEl.classList.add('show')
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500)
}

let achTimer = null
function showAchBanner(def) {
    if (!achBanner) return
    achBanner.innerHTML = `<small>ACHIEVEMENT UNLOCKED</small><strong>★ ${def.title}</strong>`
    achBanner.classList.add('show'); audio.fanfare()
    clearTimeout(achTimer); achTimer = setTimeout(() => achBanner.classList.remove('show'), 3600)
}

function applyActiveTrim() {
    const skin = achievements.currentSkin()
    craft.userData.applyTrim(skin)
    contrails.setColors(skin.trailL, skin.trailR)
}

const achievements = new AchievementStore({
    onUnlock: def => showAchBanner(def),
    onChange: (count, total) => { const el = $('achBtn'); if (el) el.textContent = `★ ${count}/${total}` }
})
achievements.recordPassport('meridian')
applyActiveTrim()
$('achBtn').textContent = `★ ${achievements.unlocked.size}/${ACHIEVEMENTS.length}`

// Diegetic Flow Resonance Multiplier (x1 -> x8) with decaying resonance bar & localStorage PB
const FLOW_MAX = 8
const FLOW_DURATION = 7.5
let flowLevel = 1
let flowTimer = 0
let flowChainScore = 0
const flowHudEl = $('flowHud')
const flowMultEl = $('flowMult')
const flowBarEl = $('flowBar')
const flowPbEl = $('flowPb')

function updateScoreHud() {
    const el = $('scoreVal')
    if (el) el.textContent = combatScore.toLocaleString()
}

function updateFlowHud() {
    if (!flowHudEl) return
    const activeFlow = flowTimer > 0 && flowLevel >= 1
    flowHudEl.classList.toggle('active', activeFlow && flowLevel > 1)
    flowHudEl.classList.toggle('hot', flowLevel >= 5)
    if (flowMultEl) flowMultEl.textContent = `x${flowLevel}`
    if (flowBarEl) flowBarEl.style.transform = `scaleX(${Math.max(0, Math.min(1, flowTimer / FLOW_DURATION)).toFixed(3)})`
    const pb = achievements.getFlowBest()
    if (flowPbEl) flowPbEl.textContent = pb.mult > 1 ? `PB x${pb.mult}` : ''
}
updateFlowHud()

function bumpFlow(step = 1, basePoints = 0, playHarmonic = true) {
    const wasActive = flowTimer > 0
    if (wasActive) {
        flowLevel = Math.min(FLOW_MAX, flowLevel + step)
    } else {
        flowLevel = Math.min(FLOW_MAX, Math.max(1, step))
        flowChainScore = 0
    }
    flowTimer = FLOW_DURATION
    if (basePoints > 0) {
        const gained = basePoints * flowLevel
        combatScore += gained
        flowChainScore += gained
        updateScoreHud()
    }
    if (playHarmonic && flowLevel >= 2) audio.flowChime(flowLevel)
    const isNewPb = achievements.recordFlowBest(flowLevel, flowChainScore)
    if (isNewPb && flowLevel >= 3) {
        showToast(`NEW FLOW RECORD · x${flowLevel}`)
    }
    updateFlowHud()
}

const sharedSky = new SharedSky(T, scene, {
    onCount: ({ pilots, beacons, live }) => {
        const el = $('skyStatus')
        if (!el) return
        el.innerHTML = `<span class="dot ${live ? 'live' : ''}"></span>${pilots} ${pilots === 1 ? 'PILOT' : 'PILOTS'} · ${beacons} BEACONS`
    },
    onBeaconChime: b => { audio.chime(659.25, 0.85, 0.1); showToast(`SIGNAL PASSED · ${b.label}`) }
})

// ---------------------------------------------------------------------------
// Shared Flight Kinematics, Chase Camera, Spatial HUD, Weapons & Controls
// ---------------------------------------------------------------------------
const kinematics = new FlightKinematics(T, {
    cruiseSpeed: 32,
    warpSpeed: 210,
    initialSpeed: 32,
    yawRate: 1.5,
    pitchRate: 1.2,
    snapBoostMax: 95,
    snapDecay: 52,
    externalDecay: 65,
    maxExternalBoost: 195,
    nearMissMinSpeed: 92,
    nearMissBoost: 48,
    rollScale: 0.68
})
const chaseCam = new ChaseCamera(T, camera, {
    baseFov: 60,
    maxFovBoost: 22,
    refWarpSpeed: 210,
    chasePortrait: 13.0,
    chaseLandscape: 8.8,
    heightActive: 3.1,
    heightIdle: 3.1,
    idleSideOffset: 0,
    lookY: 1.0,
    lookAhead: -8.5
})
const spatialHud = new SpatialHud(T, {
    enableLockBracket: true,
    onLockAcquire: () => audio.targetLock()
})

let lastFireMs = 0
let lastMissileMs = 0
let currentLockTarget = null
const tmpFwd = new T.Vector3()
const tmpRight = new T.Vector3()
const tmpTo = new T.Vector3()
const tmpWorld = new T.Vector3()

function ensureAudioUnlocked() {
    if (!audio.enabled) {
        audio.setEnabled(true)
        $('audioBtn').classList.add('on'); $('audioBtn').setAttribute('aria-pressed', 'true')
    }
}

function fireCannons() {
    const now = performance.now()
    if (now - lastFireMs < 120) return
    lastFireMs = now
    ensureAudioUnlocked(); audio.laser()
    tmpFwd.set(0, 0, -1).applyQuaternion(pilot.quaternion)
    tmpRight.set(1, 0, 0).applyQuaternion(pilot.quaternion)
    for (const side of [-1, 1]) {
        const slot = boltPool[boltCursor]
        boltCursor = (boltCursor + 1) % MAX_BOLTS
        slot.active = true
        slot.age = 0
        slot.mesh.position.copy(pilot.position).addScaledVector(tmpRight, side * 1.95).addScaledVector(tmpFwd, 2.4)
        slot.mesh.quaternion.copy(pilot.quaternion)
        slot.vel.copy(tmpFwd).multiplyScalar(340 + kinematics.speed)
        slot.mesh.visible = true
    }
}

function findNearestLockTarget() {
    let best = null, bestScore = Infinity
    tmpFwd.set(0, 0, -1).applyQuaternion(pilot.quaternion)

    const testCandidate = (kind, id, obj, pos) => {
        const d = tmpTo.copy(pos).sub(pilot.position).length()
        if (d > 480 || d < 5) return
        const align = tmpTo.divideScalar(d).dot(tmpFwd)
        if (align < 0.25) return
        const score = d * (1.6 - align)
        if (score < bestScore) {
            bestScore = score
            best = { kind, id, obj, pos }
        }
    }

    for (const d of drones) if (d.alive) testCandidate('drone', d.id, d, d.group.position)
    for (const c of volatileCores) if (c.alive) testCandidate('core', c.id, c, c.group.position)
    for (const m of mirrorSats) if (!m.aligned) testCandidate('mirror', m.id, m, m.group.position)
    for (const l of monolithLetters) testCandidate('letter', l.id, l, l.group.position)
    return best
}

function fireMissile() {
    const now = performance.now()
    if (now - lastMissileMs < 580) return
    lastMissileMs = now
    ensureAudioUnlocked(); audio.missileLaunch()
    tmpFwd.set(0, 0, -1).applyQuaternion(pilot.quaternion)
    const slot = missilePool[missileCursor]
    missileCursor = (missileCursor + 1) % MAX_MISSILES
    slot.active = true
    slot.age = 0
    slot.mesh.position.copy(pilot.position).addScaledVector(tmpFwd, 3.4)
    slot.mesh.quaternion.copy(pilot.quaternion)
    slot.vel.copy(tmpFwd).multiplyScalar(195 + kinematics.speed * 0.7)
    slot.target = currentLockTarget || findNearestLockTarget()
    slot.mesh.visible = true
    if (slot.target) showToast('MISSILE LOCK ACQUIRED')
}

let boost = false, driftHeld = false, firingHeld = false, auto = false, ascending = false
let selected = 0, time = 0, last = 0
let touch = null, steerX = 0, steerY = 0
let gyroEnabled = false, gyroX = 0, gyroY = 0, gyroBaseBeta = null

const keys = new Set()
const offset = new T.Vector3()
const tmpDesired = new T.Vector3()
const tmpLook = new T.Vector3()

$('instructions').textContent = isMobile
    ? 'Drag to steer · Hold DRIFT to slide & snap-boost · Chain Slipstream Rings for Flow'
    : 'SECTOR: 6 landmarks · C / Ctrl: Zero-G Drift · Space: Fire · E: Missile · Shift: Warp'
setTimeout(() => { $('instructions').hidden = true }, 6500)

if (new URLSearchParams(location.search).get('entry') === 'descent') {
    shroud.classList.add('ascending')
    shroud.querySelector('.shroud-label').textContent = 'MERIDIAN FRONTIER · OPEN SPACE'
    setTimeout(() => shroud.classList.remove('ascending'), 850)
}

function beginAscent() {
    if (ascending) return
    ascending = true; release(); auto = false
    audio.chime(523.25, 1.1, 0.14)
    shroud.querySelector('.shroud-label').textContent = 'ORBITAL ASCENT · ORBITAL ATLAS'
    shroud.classList.add('entering')
    setTimeout(() => location.assign(isStandalone ? './index.html?entry=ascent' : ASCENT_URL), 900)
}

function release() {
    boost = false; driftHeld = false; firingHeld = false; steerX = steerY = 0; touch = null; keys.clear()
    kinematics.resetDrift()
    $('boost')?.classList.remove('on')
    $('fireBtn')?.classList.remove('on')
    $('driftBtn')?.classList.remove('on')
}
window.addEventListener('blur', release)
document.addEventListener('visibilitychange', release)

canvas.onpointerdown = e => {
    if (touch || ascending) return
    $('instructions').hidden = true; auto = false
    touch = { x: e.clientX, y: e.clientY, id: e.pointerId }
    canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = e => {
    if (touch?.id !== e.pointerId) return
    steerX = T.MathUtils.clamp((e.clientX - touch.x) / 68, -1, 1)
    steerY = T.MathUtils.clamp((touch.y - e.clientY) / 76, -1, 1)
}
canvas.onlostpointercapture = () => { touch = null; steerX = steerY = 0 }

$('boost').onpointerdown = e => {
    if (ascending) return
    $('instructions').hidden = true; boost = true
    e.currentTarget.setPointerCapture(e.pointerId); $('boost').classList.add('on')
}
$('boost').onlostpointercapture = () => { boost = false; $('boost').classList.remove('on') }

const driftBtn = $('driftBtn')
if (driftBtn) {
    driftBtn.onpointerdown = e => {
        if (ascending) return
        $('instructions').hidden = true; auto = false; driftHeld = true
        e.currentTarget.setPointerCapture(e.pointerId); driftBtn.classList.add('on')
    }
    driftBtn.onlostpointercapture = () => { driftHeld = false; driftBtn.classList.remove('on') }
}

$('fireBtn').onpointerdown = e => {
    if (ascending) return
    firingHeld = true; e.currentTarget.setPointerCapture(e.pointerId); $('fireBtn').classList.add('on')
    fireCannons()
}
$('fireBtn').onlostpointercapture = () => { firingHeld = false; $('fireBtn').classList.remove('on') }
$('missileBtn').onclick = () => { if (!ascending) fireMissile() }
interactBtn.onclick = () => igniteForge()
$('ascendBtn').onclick = beginAscent

$('audioBtn').onclick = () => {
    const on = audio.toggle()
    $('audioBtn').classList.toggle('on', on); $('audioBtn').setAttribute('aria-pressed', String(on))
    if (on) audio.chime(440, 0.65, 0.11)
}

function handleOrientation(e) {
    if (!gyroEnabled || e.gamma == null || e.beta == null) return
    if (gyroBaseBeta === null) gyroBaseBeta = e.beta
    gyroX = T.MathUtils.clamp(e.gamma / 28, -1, 1)
    gyroY = T.MathUtils.clamp((gyroBaseBeta - e.beta) / 26, -1, 1)
}
$('gyroBtn').onclick = async () => {
    if (gyroEnabled) { gyroEnabled = false; gyroX = gyroY = 0; gyroBaseBeta = null; $('gyroBtn').classList.remove('on'); showToast('GYROSCOPE OFF'); return }
    try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            if (await DeviceOrientationEvent.requestPermission() !== 'granted') { showToast('GYROSCOPE PERMISSION DENIED'); return }
        }
        gyroEnabled = true; gyroBaseBeta = null
        window.addEventListener('deviceorientation', handleOrientation)
        $('gyroBtn').classList.add('on'); showToast('GYROSCOPE ACTIVE · TILT TO STEER')
    } catch { showToast('GYROSCOPE UNAVAILABLE') }
}

window.onkeydown = e => {
    if (panel.open || ascending) return
    if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); fireCannons(); return }
    if (e.code === 'KeyE' || e.code === 'KeyM') { e.preventDefault(); fireMissile(); return }
    if (e.code === 'Enter' && !interactBtn.hidden) { e.preventDefault(); igniteForge(); return }
    if (e.code === 'KeyB') {
        e.preventDefault()
        const b = sharedSky.dropBeacon(pilot.position, LANDMARKS[selected].accent)
        audio.chime(587.33, 1.0, 0.14); showToast(`BEACON DEPLOYED · ${b.label}`); return
    }
    if (['KeyC', 'KeyQ', 'ControlLeft', 'ControlRight'].includes(e.code)) {
        e.preventDefault(); $('instructions').hidden = true; keys.add(e.code); auto = false
        $('driftBtn')?.classList.add('on'); return
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault(); $('instructions').hidden = true; keys.add(e.code); auto = false
    }
}
window.onkeyup = e => {
    keys.delete(e.code)
    if (!keys.has('KeyC') && !keys.has('KeyQ') && !keys.has('ControlLeft') && !keys.has('ControlRight') && !driftHeld) {
        $('driftBtn')?.classList.remove('on')
    }
}

$('nav').onclick = () => {
    release()
    const pb = achievements.getFlowBest()
    $('panelEyebrow').textContent = `MERIDIAN FRONTIER · FLOW PB x${pb.mult}`
    $('panelTitle').textContent = `Sector Map · Score ${combatScore.toLocaleString()}`
    $('panelBody').replaceChildren()
    LANDMARKS.forEach((lm, i) => {
        const el = document.createElement('button'); el.className = 'row'
        const d = Math.round(lm.p.distanceTo(pilot.position))
        el.innerHTML = `<small>${lm.edition} · ${lm.subtitle}</small><span class="row-title">${lm.name}</span><span class="row-badge">${d} m</span>`
        el.onclick = () => { selected = i; auto = true; panel.close() }
        $('panelBody').append(el)
    })
    const reform = document.createElement('button'); reform.className = 'row'
    reform.innerHTML = '<small>ORIGIN RESET</small><span class="row-title">Reform DRIFT MONOLITH Letters</span><span class="row-badge">REBUILD</span>'
    reform.onclick = () => { resetMonolithLetters(); panel.close() }
    $('panelBody').append(reform)
    const asc = document.createElement('button'); asc.className = 'row'
    asc.innerHTML = '<small>RETURN TO ORBITAL ATLAS</small><span class="row-title">Ascend to DRIFT Orbit</span><span class="row-badge">ASCEND -></span>'
    asc.onclick = () => { panel.close(); beginAscent() }
    $('panelBody').append(asc)
    panel.showModal()
}

function openAchievementsModal() {
    release()
    const pb = achievements.getFlowBest()
    $('panelEyebrow').textContent = `★ ${achievements.unlocked.size} / ${ACHIEVEMENTS.length} · PASSPORT ${achievements.passport.size} / ${PASSPORT_STATIONS.length} · FLOW PB x${pb.mult}`
    $('panelTitle').textContent = 'Achievements & Vessel Trim'
    $('panelBody').replaceChildren()
    const skinWrap = document.createElement('div'); skinWrap.className = 'skin-grid'
    for (const s of SKINS) {
        const unlocked = achievements.isSkinUnlocked(s)
        const btn = document.createElement('button')
        btn.className = 'skin-chip' + (achievements.skinId === s.id ? ' active' : '') + (unlocked ? '' : ' locked')
        btn.innerHTML = `<span class="swatch" style="background:${s.css}"></span>${s.name}${unlocked ? '' : ` (${s.hint})`}`
        btn.disabled = !unlocked
        btn.onclick = () => {
            const chosen = achievements.setSkin(s.id)
            if (chosen) {
                applyActiveTrim()
                audio.chime(659.25, 0.5, 0.09)
                showToast(`VESSEL TRIM · ${chosen.name.toUpperCase()}`)
                openAchievementsModal()
            }
        }
        skinWrap.append(btn)
    }
    $('panelBody').append(skinWrap)
    for (const a of ACHIEVEMENTS) {
        const done = achievements.unlocked.has(a.id)
        const el = document.createElement('div'); el.className = 'row'
        el.innerHTML = `<small>${done ? '★ UNLOCKED' : 'LOCKED'}</small><span class="row-title" style="opacity:${done ? 1 : 0.52}">${a.title}</span><span class="row-badge" style="color:${done ? '#6bf2b2' : '#7b8b9c'}">${done ? '✓' : '-'}</span><small style="margin-top:4px;opacity:.7;text-transform:none;letter-spacing:.02em">${a.desc}</small>`
        $('panelBody').append(el)
    }
    panel.showModal()
}
$('achBtn').onclick = openAchievementsModal
$('close').onclick = () => panel.close()

function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
resize()

// ---------------------------------------------------------------------------
// Main Open-Frontier Simulation Loop
// ---------------------------------------------------------------------------
function frame(ms) {
    const dt = Math.min((ms - last) / 1000, 0.055)
    last = ms; time += dt

    const target = LANDMARKS[selected]
    const delta = offset.copy(target.p).sub(pilot.position)
    const dist = delta.length()

    const x = steerX + (gyroEnabled ? gyroX : 0) + Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'))
    const y = steerY + (gyroEnabled ? gyroY : 0) + Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS'))

    let flight = {
        speed: kinematics.speed,
        driftActive: false,
        driftCharge: 0,
        snapTriggered: false,
        snapCharge: 0,
        slipAngle: 0,
        lateralSpeed: 0
    }

    if (!panel.open) {
        if (firingHeld) fireCannons()

        // Flow Resonance decay timer
        if (flowTimer > 0) {
            flowTimer = Math.max(0, flowTimer - dt)
            if (flowTimer <= 0) {
                flowLevel = 1
                flowChainScore = 0
            }
            updateFlowHud()
        }

        const power = boost || keys.has('ShiftLeft') || keys.has('ShiftRight')
        const wantDrift = driftHeld || keys.has('KeyC') || keys.has('KeyQ') || keys.has('ControlLeft') || keys.has('ControlRight')

        let autoWanted = null
        if (auto && !ascending) {
            autoWanted = Math.min(185, Math.max(0, (dist - 35) * 0.95))
            if (dist < 42) auto = false
        }

        flight = kinematics.step(dt, pilot, {
            active: true,
            steerX: x,
            steerY: y,
            boost: power,
            driftHeld: wantDrift,
            auto: auto && !ascending,
            autoDelta: delta,
            autoDist: dist,
            autoWanted,
            overridePitch: ascending ? 0.85 : null,
            overrideSpeed: ascending ? 220 : null
        })

        if (flight.snapTriggered) {
            audio.snapBoost(flight.snapCharge)
            chaseCam.addShake(0.42 * flight.snapCharge, 1.4)
            spawnSparks(pilot.position, achievements.currentSkin().plasma || 0x8be8ff, 12, 16, 48, 0.35)
            if (flight.snapCharge >= 0.45) {
                bumpFlow(1, 60, false)
                showToast(`SNAP-OUT BOOST · FLOW x${flowLevel}`)
            } else {
                showToast('SNAP-OUT BOOST')
            }
        }

        // Near-Miss Adrenaline check
        if (!ascending) {
            const nm = kinematics.checkNearMisses(pilot.position, staticNearMiss, ms)
            if (nm) {
                audio.nearMiss(nm.side, 0.75 + nm.tightness * 0.5)
                chaseCam.addShake(0.32 + nm.tightness * 0.32, 1.3)
                spawnSparks(pilot.position, 0xffd56b, 14, 24, 62, 0.38)
                bumpFlow(1, 80)
                showToast(`NEAR MISS · ${nm.label} · x${flowLevel}`)
            }
        }

        // Architectural Slipstream Boost Rings
        let ringsChanged = false
        for (let i = 0; i < slipRings.length; i++) {
            const r = slipRings[i]
            r.cooldown = Math.max(0, r.cooldown - dt)
            if (r.pulse > 0) {
                r.pulse = Math.max(0, r.pulse - dt * 2.1)
                ringDummy.position.copy(r.pos)
                ringDummy.lookAt(r.lookAt)
                ringDummy.scale.setScalar(1 + r.pulse * 0.32)
                ringDummy.updateMatrix()
                slipGlowMesh.setMatrixAt(i, ringDummy.matrix)
                ringsChanged = true
            }
            if (!ascending && r.cooldown <= 0 && pilot.position.distanceTo(r.pos) < 16.5) {
                r.cooldown = 3.2
                r.pulse = 1.0
                kinematics.addExternalBoost(95, 228)
                chaseCam.addShake(0.45, 1.5)
                bumpFlow(1, 120, false)
                audio.slipstream(flowLevel)
                spawnSparks(r.pos, 0x8be8ff, 20, 22, 74, 0.48)
                showToast(`SLIPSTREAM · ${r.label} · FLOW x${flowLevel}`)
            }
        }
        if (ringsChanged) slipGlowMesh.instanceMatrix.needsUpdate = true

        // Soft 1,650m frontier boundary keeps you in the playable cosmos
        if (pilot.position.length() > 1650) {
            pilot.position.setLength(1650)
            showToast('FRONTIER EDGE · TURNING INWARD')
        }
        if (pilot.position.length() > 800) achievements.unlock('deep_voyage')

        // Singularity Gravity Well & Slingshot Hyper-Boost
        slingshotCooldown = Math.max(0, slingshotCooldown - dt)
        const toSing = offset.copy(SINGULARITY_POS).sub(pilot.position)
        const singDist = toSing.length()
        if (singDist < 62) {
            pilot.position.copy(SINGULARITY_POS).add(toSing.negate().setLength(62))
        } else if (singDist < 220) {
            pilot.position.addScaledVector(toSing.normalize(), (1 - singDist / 220) * 18 * dt)
            if (singDist < 195 && singDist > 85 && slingshotCooldown <= 0) {
                slingshotCooldown = 6
                kinematics.addExternalBoost(190, 260)
                bumpFlow(2, 300)
                achievements.unlock('slingshot')
                audio.chime(783.99, 1.3, 0.18)
                chaseCam.addShake(1.2, 2.2)
                showToast(`GRAVITY SLINGSHOT · 260 M/S · x${flowLevel}`)
            }
        }

        craft.rotation.z = kinematics.roll
        craft.position.y = 0.08 * Math.sin(time * 2.2)
        const flare = (flight.driftActive ? flight.driftCharge * 0.5 : 0) + kinematics.snapFlash * 0.95 + Math.min(0.45, (flowLevel - 1) * 0.07)
        craft.userData.thrust(flight.speed / 135, time, flare)

        audio.update({
            speed: flight.speed,
            boost: power || kinematics.externalBoost > 10 || kinematics.snapBoost > 10,
            drift: flight.driftActive,
            slip: flight.slipAngle,
            dist,
            chord: target.chord,
            descending: ascending,
            flowLevel
        })
        sharedSky.broadcastPose(pilot.position, kinematics.yaw, kinematics.pitch, craft.rotation.z, flight.speed, ms)
    }

    // Twin wingtip ribbon contrails (intensified by Flow Resonance & Drift)
    contrails.update(pilot, craft, {
        speed: flight.speed,
        refSpeed: 180,
        flowLevel,
        driftActive: flight.driftActive,
        snapFlash: kinematics.snapFlash,
        visible: true
    })

    // 1. DRIFT Monolith Letters
    for (const L of monolithLetters) {
        if (L.group.position.distanceTo(pilot.position) < 6.8) {
            const pushDir = L.group.position.clone().sub(pilot.position).normalize()
            L.vel.addScaledVector(pushDir, Math.max(32, flight.speed * 1.1))
            L.angVel.set((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.5)
            audio.smash(); chaseCam.addShake(0.4, 1.6)
            if (!L.smashed) { L.smashed = true; bumpFlow(1, 100); achievements.unlock('smash_name') }
        }
        L.group.position.addScaledVector(L.vel, dt); L.vel.multiplyScalar(Math.exp(-0.5 * dt))
        L.group.rotation.x += L.angVel.x * dt; L.group.rotation.y += L.angVel.y * dt; L.group.rotation.z += L.angVel.z * dt
        L.angVel.multiplyScalar(Math.exp(-0.42 * dt))
    }

    // 2. Chromatic Harp Strings
    for (const st of harpStrings) {
        st.cooldown = Math.max(0, st.cooldown - dt)
        st.vibe = Math.max(0, st.vibe - dt * 1.4)
        st.mesh.scale.set(1 + st.vibe * 2.2, 1, 1 + st.vibe * 2.2)
        st.mesh.getWorldPosition(tmpWorld)
        const dxz = Math.hypot(pilot.position.x - tmpWorld.x, pilot.position.z - tmpWorld.z)
        if (dxz < 6.5 && Math.abs(pilot.position.y - tmpWorld.y) < 46) pluckHarpString(st)
    }

    // 3. Prism Observatory & Orbiting Mirror Satellites
    prismCrystal.rotation.y += dt * 0.35
    prismCage.rotation.y -= dt * 0.22
    for (const sat of mirrorSats) {
        sat.angle += dt * 0.28
        sat.group.position.set(
            PRISM_POS.x + Math.cos(sat.angle) * 68,
            PRISM_POS.y + Math.sin(sat.angle * 2) * 18,
            PRISM_POS.z + Math.sin(sat.angle) * 68
        )
        sat.group.lookAt(PRISM_POS)
        if (!sat.aligned && sat.group.position.distanceTo(pilot.position) < 12) alignMirror(sat)
    }

    // 4. Signal Forge Citadel
    forgeCore.rotation.y += dt * 1.1; forgeRing.rotation.z += dt * 0.45
    forgeSign.lookAt(camera.position)
    interactBtn.hidden = pilot.position.distanceTo(FORGE_POS) > 58 || ascending || panel.open

    // 5. Sentinel Combat Arena (Drones + Volatile Cores)
    for (const d of drones) {
        if (!d.alive) continue
        d.angle += dt * d.speed
        d.group.position.set(
            ARENA_POS.x + Math.cos(d.angle) * d.radius,
            ARENA_POS.y + d.height + Math.sin(time * 2 + d.angle) * 6,
            ARENA_POS.z + Math.sin(d.angle) * d.radius
        )
        d.group.rotation.y += dt * 1.8
    }
    for (const c of volatileCores) {
        if (!c.alive) {
            if (time >= c.respawnAt) { c.alive = true; c.group.position.copy(c.home); c.group.visible = true }
            continue
        }
        c.group.rotation.y += dt * 1.1; c.group.rotation.x += dt * 0.65
        if (c.group.position.distanceTo(pilot.position) < 6.5) detonateCore(c, false, false)
    }

    // 6. Pooled Plasma Bolts hit detection
    for (let i = 0; i < MAX_BOLTS; i++) {
        const b = boltPool[i]
        if (!b.active) continue
        b.age += dt
        b.mesh.position.addScaledVector(b.vel, dt)
        let hit = b.age > 1.6
        if (!hit) for (const c of volatileCores) if (c.alive && c.group.position.distanceTo(b.mesh.position) < 5.0) { detonateCore(c, false, false); hit = true; break }
        if (!hit) for (const d of drones) if (d.alive && d.group.position.distanceTo(b.mesh.position) < 5.2) { destroyDrone(d, false); hit = true; break }
        if (!hit) for (const sat of mirrorSats) if (!sat.aligned && sat.group.position.distanceTo(b.mesh.position) < 7.5) { alignMirror(sat); hit = true; break }
        if (!hit) for (const st of harpStrings) {
            st.mesh.getWorldPosition(tmpWorld)
            if (Math.hypot(b.mesh.position.x - tmpWorld.x, b.mesh.position.z - tmpWorld.z) < 4.5 && Math.abs(b.mesh.position.y - tmpWorld.y) < 46) {
                pluckHarpString(st); hit = true; break
            }
        }
        if (!hit) for (const L of monolithLetters) if (L.group.position.distanceTo(b.mesh.position) < 5.6) {
            L.vel.addScaledVector(tmpDesired.copy(b.vel).normalize(), 38)
            L.angVel.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4)
            audio.smash()
            if (!L.smashed) { L.smashed = true; bumpFlow(1, 100); achievements.unlock('smash_name') }
            hit = true; break
        }
        if (hit) { b.active = false; b.mesh.visible = false }
    }

    // 7. Pooled Homing Missiles
    for (let i = 0; i < MAX_MISSILES; i++) {
        const m = missilePool[i]
        if (!m.active) continue
        m.age += dt
        if (m.target && (m.target.kind === 'letter' || (m.target.kind === 'mirror' ? !m.target.obj.aligned : m.target.obj.alive))) {
            tmpDesired.copy(m.target.pos).sub(m.mesh.position).normalize().multiplyScalar(240)
            m.vel.lerp(tmpDesired, 1 - Math.exp(-5.5 * dt))
            tmpLook.copy(m.mesh.position).add(m.vel)
            m.mesh.lookAt(tmpLook)
        }
        m.mesh.position.addScaledVector(m.vel, dt)
        if (Math.random() < 0.65) spawnSparks(m.mesh.position, 0xffb35c, 1, 2, 8, 0.25)

        let exploded = m.age > 3.6
        if (!exploded) for (const c of volatileCores) if (c.alive && c.group.position.distanceTo(m.mesh.position) < 6.4) { detonateCore(c, false, true); exploded = true; break }
        if (!exploded) for (const d of drones) if (d.alive && d.group.position.distanceTo(m.mesh.position) < 6.5) { destroyDrone(d, true); exploded = true; break }
        if (!exploded) for (const sat of mirrorSats) if (!sat.aligned && sat.group.position.distanceTo(m.mesh.position) < 8.5) { alignMirror(sat); achievements.unlock('missile_hit'); exploded = true; break }
        if (!exploded) for (const L of monolithLetters) if (L.group.position.distanceTo(m.mesh.position) < 6.5) {
            achievements.unlock('missile_hit')
            spawnExplosion(m.mesh.position.clone(), { color: 0xffb35c, radius: 22, count: 32, impulse: 68, intensity: 1.2 })
            exploded = true; break
        }
        if (exploded) {
            if (m.age > 3.6) spawnExplosion(m.mesh.position.clone(), { color: 0xffb35c, radius: 14, count: 16, impulse: 28, intensity: 0.7 })
            m.active = false; m.mesh.visible = false
        }
    }

    // 8. Pooled Shockwaves & Single-Draw-Call Instanced Sparks
    for (let i = 0; i < EXPLOSION_POOL_SIZE; i++) {
        const fl = flashPool[i]
        if (fl.active) {
            fl.age += dt
            const p = fl.age / fl.maxAge
            if (p >= 1) { fl.active = false; fl.mesh.visible = false }
            else {
                fl.mesh.scale.setScalar(1 + fl.maxScale * (1 - Math.pow(1 - p, 3)))
                fl.mesh.material.opacity = (1 - p) * 0.85
            }
        }
        const wv = wavePool[i]
        if (wv.active) {
            wv.age += dt
            const p = wv.age / wv.maxAge
            if (p >= 1) { wv.active = false; wv.mesh.visible = false }
            else {
                wv.mesh.scale.setScalar(1 + wv.maxScale * (1 - Math.pow(1 - p, 3)))
                wv.mesh.material.opacity = (1 - p) * 0.72
            }
        }
    }

    let sparksDirty = false
    for (let i = 0; i < MAX_SPARKS; i++) {
        const sp = sparkSlots[i]
        if (!sp.active) continue
        sparksDirty = true
        sp.age += dt
        const p = sp.age / sp.maxAge
        if (p >= 1) {
            sp.active = false
            sparkInstanced.setMatrixAt(i, zeroDummy.matrix)
        } else {
            sp.pos.addScaledVector(sp.vel, dt)
            dummy.position.copy(sp.pos)
            dummy.rotation.set(sp.age * 4, sp.age * 3, 0)
            dummy.scale.setScalar((1 - p) * 0.95)
            dummy.updateMatrix()
            sparkInstanced.setMatrixAt(i, dummy.matrix)
        }
    }
    if (sparksDirty) sparkInstanced.instanceMatrix.needsUpdate = true

    // 9. Singularity, Distant Planet, Sparse Shards & Warp Streaks
    accretionDisk.rotation.z += dt * 0.06
    slingGroup.rotation.z += dt * 0.035
    distantGiant.rotation.y += dt * 0.004
    motes.rotation.y += dt * 0.002

    for (let i = 0; i < SHARD_COUNT; i++) {
        const s = shards[i]
        s.rot.x += s.spin.x * dt; s.rot.y += s.spin.y * dt
        dummy.position.copy(s.pos); dummy.rotation.copy(s.rot); dummy.scale.copy(s.scale); dummy.updateMatrix()
        shardMesh.setMatrixAt(i, dummy.matrix)
    }
    shardMesh.instanceMatrix.needsUpdate = true

    const streakLen = 0.3 + (flight.speed / 210) * 7.2
    streakMat.opacity = T.MathUtils.clamp(flight.speed / 160, 0.05, 0.52)
    for (let i = 0; i < STREAK_COUNT; i++) {
        const s = streakOffsets[i]
        const wx = pilot.position.x + ((((s.x - pilot.position.x + 52) % 105) + 105) % 105) - 52
        const wy = pilot.position.y + ((((s.y - pilot.position.y + 32) % 64) + 64) % 64) - 32
        const wz = pilot.position.z + ((((s.z - pilot.position.z + 52) % 105) + 105) % 105) - 52
        dummy.position.set(wx, wy, wz); dummy.quaternion.copy(pilot.quaternion); dummy.scale.set(1, 1, streakLen); dummy.updateMatrix()
        streaks.setMatrixAt(i, dummy.matrix)
    }
    streaks.instanceMatrix.needsUpdate = true

    sharedSky.update(dt, time, pilot.position)
    sky.position.copy(pilot.position)

    chaseCam.update(dt, pilot, {
        active: true,
        speed: flight.speed,
        driftActive: flight.driftActive,
        driftCharge: flight.driftCharge,
        lateralSpeed: flight.lateralSpeed,
        snapFlash: kinematics.snapFlash,
        transitBoostFov: ascending ? 14 : 0
    })

    // Active lock target + 3D diegetic HUD brackets & waypoint chevrons
    currentLockTarget = findNearestLockTarget()
    spatialHud.update({
        camera,
        waypointPos: target.p,
        waypointDist: dist,
        waypointAccent: target.accent,
        lockTarget: currentLockTarget,
        pilotPos: pilot.position,
        driftActive: flight.driftActive,
        driftCharge: flight.driftCharge,
        snapFlash: kinematics.snapFlash,
        hidden: ascending || panel.open,
        nowMs: ms
    })

    $('targetEdition').textContent = target.edition
    $('targetName').textContent = target.name
    $('range').textContent = Math.round(dist) + ' m' + (auto ? ' · AUTOPILOT' : flight.driftActive ? ' · DRIFT' : '')
    $('speed').textContent = Math.round(flight.speed)

    renderer.render(scene, camera)
    requestAnimationFrame(frame)
}

// Embed API (same as the Atlas's; DRIFT MONOLITH is always launched, so launch requests are ignored)
const tuOrbit = installEmbedAPI({ page: 'drift', audio, $ })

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
    tuOrbit.markError(err)
})
