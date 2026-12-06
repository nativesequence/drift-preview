// Things Unimagined · DRIFT MONOLITH - Meridian Frontier (Phase 2 Showpiece Playground)
// Clean 2,400m+ open cosmos with 4 transformed showpiece landmarks (Monolith Shattering & Reassembly,
// Chromatic Harp TSL Strings & Melody Capture, Singularity Lensing & Curved Orbital Slingshot,
// Prism Observatory & 60s Sector-Wide Resonance Overdrive), Signal Forge, Sentinel Arena,
// Slipstream Boost Rings, multi-mode camera, Flow Resonance, and pooled VFX.
import * as T from 'three/webgpu'
import {
    Fn,
    abs,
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
    vec3,
    vec4
} from 'three/tsl'
import { createShip, createContrails } from './ship.js'
import { DriftAudio } from './audio.js'
import { SharedSky } from './presence.js'
import { ACHIEVEMENTS, PASSPORT_STATIONS, SKINS, AchievementStore } from './achievements.js'
import { installEmbedAPI } from './embed.js'
import { FlightKinematics } from './kinematics.js'
import { CAMERA_MODES, ChaseCamera } from './camera.js'
import { SpatialHud } from './hud.js'
import { FlightPreferences, SENSITIVITY_PRESETS } from './haptics.js'
import { MelodyRecorder } from './melody.js'
import { CaptureController, shareOrCopyUrl } from './capture.js'
import { DailyRouteSystem, formatRouteTime, formatSplitDelta } from './daily.js'
import { GhostRecorder, GhostRacer, decodeGhost } from './ghost.js'
import {
    createMonolithSystem,
    createHarpSystem,
    createSingularitySystem,
    createPrismSystem
} from './landmarks.js'

const $ = id => document.getElementById(id)
const canvas = $('space')
const panel = $('panel')
const shroud = $('shroud')
const toastEl = $('toast')
const achBanner = $('achBanner')
const interactBtn = $('interactBtn')
const melodyHud = $('melodyHud')
const melodyNotesEl = $('melodyNotes')
const melodyReplayBtn = $('melodyReplayBtn')
const melodyShareBtn = $('melodyShareBtn')
const dailyHud = $('dailyHud')
const dailyLabelEl = $('dailyLabel')
const dailyTimerEl = $('dailyTimer')
const dailyDeltaEl = $('dailyDelta')
const dailyAbortBtn = $('dailyAbortBtn')
const arrivalPrompt = $('arrivalPrompt')
const arrivalTextEl = $('arrivalText')
const arrivalActionBtn = $('arrivalActionBtn')
const arrivalDismissBtn = $('arrivalDismissBtn')
const photoCaptureBar = $('photoCaptureBar')
const quickSnapBtn = $('quickSnapBtn')
const quickCaptureBtn = $('quickCaptureBtn')
const quickCinemaBtn = $('quickCinemaBtn')
const slingHud = $('slingHud')
const slingFillEl = $('slingFill')
const slingPctEl = $('slingPct')
const overdrivePill = $('overdrivePill')
const camBtn = $('camBtn')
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

// Shared uniform driven by Prism Observatory 60s Resonance Overdrive ("The Awakening")
const overdriveU = uniform(0.0)

// ---------------------------------------------------------------------------
// 1. Vast TSL Deep-Space Nebula Sky (Overdrive-Reactive) + Stars + Distant Giant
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
    const glow = band.mul(pow(max(float(0.0001), n.sub(0.24)).mul(1.65), float(2.1)))

    const voidCol = mix(vec3(0.01, 0.014, 0.028), vec3(0.022, 0.032, 0.052), overdriveU)
    const roseGold = mix(vec3(0.26, 0.12, 0.22), vec3(0.44, 0.27, 0.16), b)
    const deepTeal = vec3(0.06, 0.25, 0.36)
    const baseNebula = mix(roseGold, deepTeal, a)

    // Prism Observatory Resonance Overdrive shifts sky toward luminous champagne-gold & crystalline cyan
    const overdriveNebula = mix(vec3(0.86, 0.64, 0.28), vec3(0.22, 0.78, 0.94), a.mul(0.6).add(c.mul(0.4)))
    const nebulaCol = mix(baseNebula, overdriveNebula, overdriveU.mul(0.82))
    const nebulaIntensity = glow.mul(float(1.0).add(overdriveU.mul(0.65)))

    const sunDir = vec3(0.62, 0.34, -0.7).normalize()
    const sunHalo = pow(max(float(0.0001), dot(d, sunDir)), float(18.0)).mul(float(0.5).add(overdriveU.mul(0.35)))
    const aurora = exp(abs(d.y.sub(0.14)).mul(-6.2)).mul(c).mul(overdriveU).mul(0.22)
    return voidCol
        .add(nebulaIntensity.mul(nebulaCol))
        .add(vec3(1.0, 0.78, 0.48).mul(sunHalo))
        .add(mix(vec3(0.98, 0.82, 0.46), vec3(0.46, 0.94, 1.0), b).mul(aurora))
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
        return pow(max(float(0.0001), float(1.0).sub(max(float(0.0), dot(normalWorld.normalize(), vd)))), float(3.2)).mul(0.8)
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

// Shared architectural materials & landmark positions
const obsidianMat = new T.MeshStandardMaterial({ color: 0x151b27, metalness: 0.86, roughness: 0.24 })
const brassMat = new T.MeshStandardMaterial({ color: 0xd9a166, metalness: 0.8, roughness: 0.22 })

const DRIFT_POS = new T.Vector3(0, 6, -72)
const HARP_POS = new T.Vector3(380, 48, -380)
const SINGULARITY_POS = new T.Vector3(-460, -24, -540)
const PRISM_POS = new T.Vector3(40, 120, -960)
const FORGE_POS = new T.Vector3(520, -35, 240)
const ARENA_POS = new T.Vector3(-480, 75, 260)

// ---------------------------------------------------------------------------
// Audio, Preferences, Toast, Achievements & Flow Resonance Core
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

let achTimer = null
function showAchBanner(def) {
    if (!achBanner) return
    achBanner.innerHTML = `<small>ACHIEVEMENT UNLOCKED</small><strong>★ ${def.title}</strong>`
    achBanner.classList.add('show')
    audio.fanfare()
    clearTimeout(achTimer)
    achTimer = setTimeout(() => achBanner.classList.remove('show'), 3600)
}

const achievements = new AchievementStore({
    onUnlock: def => showAchBanner(def),
    onChange: (count, total) => { const el = $('achBtn'); if (el) el.textContent = `★ ${count}/${total}` }
})
achievements.recordPassport('meridian')
$('achBtn').textContent = `★ ${achievements.unlocked.size}/${ACHIEVEMENTS.length}`

// Diegetic Flow Resonance Multiplier (x1 -> x8, 2x points during Prism Resonance Overdrive)
const FLOW_MAX = 8
const FLOW_DURATION = 7.5
let flowLevel = 1
let flowTimer = 0
let flowChainScore = 0
let combatScore = 0
let overdriveActive = false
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
    const maxDur = overdriveActive ? 10.5 : FLOW_DURATION
    flowHudEl.classList.toggle('active', activeFlow && flowLevel > 1)
    flowHudEl.classList.toggle('hot', flowLevel >= 5 || overdriveActive)
    if (flowMultEl) flowMultEl.textContent = overdriveActive ? `x${flowLevel} · 2X` : `x${flowLevel}`
    if (flowBarEl) flowBarEl.style.transform = `scaleX(${Math.max(0, Math.min(1, flowTimer / maxDur)).toFixed(3)})`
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
    flowTimer = overdriveActive ? 10.5 : FLOW_DURATION
    if (basePoints > 0) {
        const overdriveMult = overdriveActive ? 2 : 1
        const gained = basePoints * flowLevel * overdriveMult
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

// ---------------------------------------------------------------------------
// POOLED VFX (Explosions, Shockwaves, Instanced Sparks, Bolts & Missiles)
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

// Shared Flight Kinematics, Multi-Mode Camera & Spatial HUD
const kinematics = new FlightKinematics(T, {
    cruiseSpeed: 32,
    warpSpeed: 210,
    initialSpeed: 32,
    yawRate: 1.5,
    pitchRate: 1.2,
    snapBoostMax: 95,
    snapDecay: 52,
    externalDecay: 58,
    maxExternalBoost: 245,
    nearMissMinSpeed: 92,
    nearMissBoost: 48,
    rollScale: 0.68,
    sensitivity: prefs.sensitivityMult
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

let monolith = null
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
    if (monolith) monolith.applyExplosionImpulse(pos, radius, impulse)
}

// ---------------------------------------------------------------------------
// Melody Recorder + Showpiece Landmarks 1-4 (from flight/landmarks.js)
// ---------------------------------------------------------------------------
function updateMelodyHud(st) {
    if (!melodyHud) return
    const show = st.ready && !panel.open && !ascending
    melodyHud.hidden = !show
    if (melodyNotesEl) {
        if (st.replaying) {
            melodyNotesEl.textContent = st.duetPlucks > 0 ? `♪ HARP DUET · ${st.duetPlucks} HARMONIES` : '♪ PLAYING SKY MELODY · FLY TO DUET'
        } else {
            melodyNotesEl.textContent = `♪ ${st.count} NOTES · ${st.label}`
        }
    }
    if (melodyReplayBtn) melodyReplayBtn.textContent = st.replaying ? 'STOP' : (st.fromUrl ? 'PLAY & DUET' : 'REPLAY')
}

const melody = new MelodyRecorder({ onChange: updateMelodyHud })

monolith = createMonolithSystem(T, scene, {
    isMobile,
    DRIFT_POS,
    overdriveU,
    audio,
    haptics: prefs,
    onFlow: bumpFlow,
    onUnlock: id => achievements.unlock(id),
    onShake: (amt, cap) => chaseCam.addShake(amt, cap),
    onSparks: spawnSparks,
    onToast: showToast,
    onBoost: (amt, floor) => kinematics.addExternalBoost(amt, floor)
})

const harp = createHarpSystem(T, scene, {
    HARP_POS,
    overdriveU,
    obsidianMat,
    brassMat,
    melody,
    audio,
    haptics: prefs,
    onFlow: bumpFlow,
    onUnlock: id => achievements.unlock(id),
    onSparks: spawnSparks,
    onToast: showToast
})

const singularity = createSingularitySystem(T, scene, {
    SINGULARITY_POS,
    overdriveU,
    obsidianMat,
    audio,
    haptics: prefs,
    onFlow: bumpFlow,
    onUnlock: id => achievements.unlock(id),
    onShake: (amt, cap) => chaseCam.addShake(amt, cap),
    onSparks: spawnSparks,
    onToast: showToast
})

const prism = createPrismSystem(T, scene, {
    PRISM_POS,
    landmarkTargets: [
        DRIFT_POS,
        HARP_POS,
        SINGULARITY_POS,
        FORGE_POS,
        ARENA_POS,
        new T.Vector3(PRISM_POS.x, PRISM_POS.y + 680, PRISM_POS.z)
    ],
    overdriveU,
    obsidianMat,
    audio,
    haptics: prefs,
    onFlow: bumpFlow,
    onUnlock: id => achievements.unlock(id),
    onExplosion: spawnExplosion,
    onToast: showToast,
    onOverdriveStart: () => {
        overdriveActive = true
        updateFlowHud()
    },
    onOverdriveEnd: () => {
        overdriveActive = false
        updateFlowHud()
    }
})

// ---------------------------------------------------------------------------
// LANDMARK 5 (SOUTHEAST): SIGNAL FORGE CITADEL - Honest Local Hearth / Verified Global Relay
// ---------------------------------------------------------------------------
const LOCAL_FORGE_KEY = 'tu-drift-local-echoes-v2'
let localEchoes = 0
let globalForgeCount = null
let globalForgeLive = false
let forgeBeamFlare = 0
let sharedSky = null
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
    const isLive = globalForgeLive && typeof globalForgeCount === 'number'
    const shownCount = isLive ? globalForgeCount : localEchoes
    forgeCtx.clearRect(0, 0, 512, 176)
    forgeCtx.fillStyle = 'rgba(8, 12, 20, 0.9)'
    forgeCtx.strokeStyle = isLive ? 'rgba(199, 218, 88, 0.85)' : 'rgba(230, 168, 104, 0.8)'
    forgeCtx.lineWidth = 4
    forgeCtx.beginPath(); forgeCtx.roundRect(10, 10, 492, 156, 22); forgeCtx.fill(); forgeCtx.stroke()
    forgeCtx.fillStyle = isLive ? '#c7da58' : '#e6a868'; forgeCtx.font = '600 20px ui-monospace, monospace'; forgeCtx.textAlign = 'center'
    forgeCtx.fillText(isLive ? 'SIGNAL FORGE · GLOBAL ECHOES' : 'SIGNAL FORGE · LOCAL ECHOES', 256, 48)
    forgeCtx.fillStyle = '#f1eee7'; forgeCtx.font = '700 56px ui-monospace, monospace'
    forgeCtx.fillText(shownCount.toLocaleString(), 256, 112)
    forgeCtx.fillStyle = 'rgba(241, 238, 231, 0.62)'; forgeCtx.font = '500 14px ui-monospace, monospace'
    forgeCtx.fillText(isLive ? 'SHARED SKY · VERIFIED RELAY' : 'PERSONAL HEARTH · LOCAL STORAGE', 256, 146)
    forgeTex.needsUpdate = true
}
redrawForgeSign()
const forgeSign = new T.Mesh(new T.PlaneGeometry(22, 7.5), new T.MeshBasicMaterial({ map: forgeTex, transparent: true, side: T.DoubleSide }))
forgeSign.position.y = 20.5
forgeGroup.add(forgeSign)

function triggerForgeShockwave({ color = 0xffd166, radius = 26, count = 38, intensity = 0.85 } = {}) {
    forgeBeamFlare = 1.0
    spawnExplosion(FORGE_POS.clone().add(new T.Vector3(0, 12, 0)), { color, radius, count, impulse: 28, intensity })
}

function igniteForge() {
    localEchoes++
    try { localStorage.setItem(LOCAL_FORGE_KEY, String(localEchoes)) } catch {}
    bumpFlow(1, 75)
    achievements.unlock('forge_ignite')
    audio.chime(659.25, 0.9, 0.16)
    prefs.slipstream()
    triggerForgeShockwave()
    const sentLive = sharedSky ? sharedSky.sendForgeEcho() : false
    redrawForgeSign()
    if (sentLive) {
        showToast('SIGNAL FORGE · TRANSMITTING GLOBAL ECHO')
    } else {
        showToast(`LOCAL ECHO FORGED · #${localEchoes.toLocaleString()}`)
    }
}

// ---------------------------------------------------------------------------
// LANDMARK 6 (SOUTHWEST): SENTINEL COMBAT ARENA - Target Drones + 6 Volatile Cores
// ---------------------------------------------------------------------------
const drones = []
let droneWave = 1
let waveDestroyed = 0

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

function detonateCore(core, isChain = false, byMissile = false) {
    if (!core.alive) return
    core.alive = false; core.group.visible = false; core.respawnAt = time + 14
    bumpFlow(1, isChain ? 150 : 100)
    achievements.unlock('first_boom')
    if (isChain) achievements.unlock('chain_boom')
    if (byMissile) achievements.unlock('missile_hit')
    prefs.monolithShatter()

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
    prefs.nearMiss()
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
// ARCHITECTURAL SLIPSTREAM BOOST RINGS (10 Rings = 3 InstancedMesh Draw Calls)
// Supercharged into pulsing champagne-gold during Prism Resonance Overdrive
// ---------------------------------------------------------------------------
function lerpPos(a, b, t, yOff = 0) {
    return new T.Vector3().lerpVectors(a, b, t).add(new T.Vector3(0, yOff, 0))
}

const SLIPSTREAM_DEFS = [
    { id: 'sr-1', pos: lerpPos(DRIFT_POS, HARP_POS, 0.34, 14), lookAt: HARP_POS, label: 'HARP APPROACH' },
    { id: 'sr-2', pos: lerpPos(DRIFT_POS, HARP_POS, 0.68, 22), lookAt: HARP_POS, label: 'HARP CREST' },
    { id: 'sr-3', pos: lerpPos(HARP_POS, PRISM_POS, 0.35, 18), lookAt: PRISM_POS, label: 'NORTHERN ARC' },
    { id: 'sr-4', pos: lerpPos(HARP_POS, PRISM_POS, 0.70, 12), lookAt: PRISM_POS, label: 'PRISM APPROACH' },
    { id: 'sr-5', pos: lerpPos(PRISM_POS, SINGULARITY_POS, 0.36, 10), lookAt: SINGULARITY_POS, label: 'HORIZON DROP' },
    { id: 'sr-6', pos: lerpPos(PRISM_POS, SINGULARITY_POS, 0.68, -8), lookAt: SINGULARITY_POS, label: 'SLINGSHOT ENTRY' },
    { id: 'sr-7', pos: lerpPos(SINGULARITY_POS, ARENA_POS, 0.38, 16), lookAt: ARENA_POS, label: 'WESTERN DRIFT' },
    { id: 'sr-8', pos: lerpPos(SINGULARITY_POS, ARENA_POS, 0.72, 10), lookAt: ARENA_POS, label: 'ARENA VECTOR' },
    { id: 'sr-9', pos: lerpPos(ARENA_POS, FORGE_POS, 0.50, 20), lookAt: FORGE_POS, label: 'SOUTHERN BRIDGE' },
    { id: 'sr-10', pos: lerpPos(FORGE_POS, DRIFT_POS, 0.52, 18), lookAt: DRIFT_POS, label: 'MERIDIAN RETURN' }
]

const slipRings = SLIPSTREAM_DEFS.map(d => ({ ...d, cooldown: 0, pulse: 0 }))
const slipOuterMesh = new T.InstancedMesh(new T.TorusGeometry(13.5, 0.52, 10, 56), obsidianMat, slipRings.length)
const slipGlowMat = new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.86 })
const slipGlowMesh = new T.InstancedMesh(new T.TorusGeometry(12.6, 0.18, 8, 56), slipGlowMat, slipRings.length)
const slipTrimMesh = new T.InstancedMesh(new T.TorusGeometry(14.3, 0.12, 8, 56), brassMat, slipRings.length)
const ringDummy = new T.Object3D()
const slipBaseCol = new T.Color(0x8be8ff)
const slipGoldCol = new T.Color(0xffe082)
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

const staticNearMiss = [
    ...shards.map(s => ({ id: s.id, label: 'MONOLITH SHARD', pos: s.pos, innerR: Math.max(s.scale.x, s.scale.y) + 1.5, outerR: Math.max(s.scale.x, s.scale.y) + 14 })),
    ...monolith.letters.map(L => ({ id: L.id, label: `LETTER ${L.ch}`, pos: L.group.position, innerR: 6.5, outerR: 16.5 })),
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
// Landmarks Registry, Player Vessel, Contrails & Shared Sky
// ---------------------------------------------------------------------------
const LANDMARKS = [
    { id: 'drift', edition: '01 · ORIGIN', name: 'DRIFT MONOLITH', subtitle: 'Porcelain & brass shatter sculpture · R to reassemble', p: DRIFT_POS, chord: [130.81, 196.0, 293.66], accent: '#d9a166' },
    { id: 'harp', edition: '02 · EAST', name: 'Chromatic Harp', subtitle: 'TSL resonant strings, shockwaves & melody replay', p: HARP_POS, chord: [146.83, 220.0, 329.63], accent: '#6bf2b2' },
    { id: 'singularity', edition: '03 · WEST', name: 'Singularity Slingshot', subtitle: 'Lensed gravity well · 350 m/s curved overdrive', p: SINGULARITY_POS, chord: [110.0, 164.81, 246.94], accent: '#ffb35c' },
    { id: 'prism', edition: '04 · DEEP NORTH', name: 'Prism Observatory', subtitle: 'Align 3 mirrors for 60s Sector Overdrive', p: PRISM_POS, chord: [164.81, 246.94, 369.99], accent: '#8be8ff' },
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

let sessionPeakSpeed = 32
let lastSharedGhostUrl = ''
let incomingGhost = null
let activeArrival = null // { kind: 'ghost'|'melody'|'daily', text, actionLabel, onAction }

function applyActiveTrim() {
    const skin = achievements.currentSkin()
    craft.userData.applyTrim(skin)
    contrails.setColors(skin.trailL, skin.trailR)
    if (sharedSky) sharedSky.setTrim(skin.hex)
}
applyActiveTrim()

let tuOrbit = null
sharedSky = new SharedSky(T, scene, {
    sector: 'meridian',
    trimHex: achievements.currentSkin().hex,
    onCount: ({ pilots, live }) => {
        const el = $('skyStatus')
        if (el) el.innerHTML = `<span class="dot ${live ? 'live' : ''}"></span>${pilots} ${pilots === 1 ? 'PILOT' : 'PILOTS'}`
        if (tuOrbit && typeof tuOrbit.reportPresence === 'function') {
            tuOrbit.reportPresence({ pilots, live })
        }
    },
    onForgeSync: ({ count, live }) => {
        globalForgeLive = Boolean(live)
        if (typeof count === 'number') globalForgeCount = count
        redrawForgeSign()
    },
    onForgeEcho: ({ count, isSelf }) => {
        globalForgeLive = true
        globalForgeCount = count
        redrawForgeSign()
        if (isSelf) {
            showToast(`GLOBAL ECHO FORGED · #${count.toLocaleString()}`)
        } else {
            triggerForgeShockwave({ color: 0xffe082, radius: 34, count: 44, intensity: 0.92 })
            audio.forgeGlobalEcho()
            showToast(`SHARED SKY · GLOBAL ECHO #${count.toLocaleString()} IGNITED`)
        }
    }
})

// ---------------------------------------------------------------------------
// Phase 3: Daily Seeded Route, Asynchronous Ghost Racing & Capture Ladder
// ---------------------------------------------------------------------------
const ghostRecorder = new GhostRecorder()
const ghostRacer = new GhostRacer(T, scene)
let freeGhostActive = false

function buildGhostShareUrl(code, seedStr = null) {
    if (!code) return ''
    const u = new URL(location.origin + location.pathname)
    if (seedStr) u.searchParams.set('seed', seedStr)
    u.searchParams.set('ghost', code)
    return u.toString()
}

const dailyRoute = new DailyRouteSystem(T, scene, {
    anchors: { DRIFT_POS, HARP_POS, SINGULARITY_POS, PRISM_POS, FORGE_POS, ARENA_POS },
    obsidianMat,
    onGatePass: ({ gateIdx, totalGates, label, pos, splitTime, isFinish }) => {
        kinematics.addExternalBoost(52, 185)
        bumpFlow(1, 180, false)
        audio.gatePass(gateIdx, isFinish)
        prefs.slipstream()
        chaseCam.addShake(isFinish ? 0.6 : 0.36, 1.5)
        spawnSparks(pos, isFinish ? 0xffe082 : 0xc7da58, isFinish ? 36 : 22, 20, 74, 0.55)
        const splitDelta = ghostRacer.recordGateSplit(gateIdx, splitTime)
        const deltaTxt = splitDelta != null ? ` · ${formatSplitDelta(splitDelta)}` : ''
        if (!isFinish) {
            showToast(`${label} · ${gateIdx + 1}/${totalGates}${deltaTxt}`)
        }
    },
    onFinish: result => {
        const ghostCode = ghostRecorder.finish({
            finishSec: result.timeSec,
            gateSplits: result.gateSplits,
            finalPos: pilot.position,
            yaw: kinematics.yaw,
            pitch: kinematics.pitch
        })
        const racedGhost = ghostRacer.active ? ghostRacer.ghost : null
        const ghostDelta = racedGhost ? result.timeSec - racedGhost.finishSec : null
        ghostRacer.stop()
        const { improved, best } = dailyRoute.saveBest(result.seed, {
            timeSec: result.timeSec,
            peakSpeed: result.peakSpeed,
            ghostCode,
            gateSplits: result.gateSplits
        })
        lastSharedGhostUrl = buildGhostShareUrl(ghostCode, result.seed)
        audio.overdriveAwaken()
        prefs.overdrive()
        showToast(`DAILY ROUTE COMPLETE · ${formatRouteTime(result.timeSec)}${improved ? ' · NEW PB' : ''}`)
        openDailyFinishModal({ result, ghostCode, improved, best, ghostDelta, racedGhost })
    },
    onStateChange: () => updateDailyHud()
})

const capture = new CaptureController({
    canvas,
    audio,
    chaseCam,
    surface: 'drift',
    onToast: showToast,
    getMeta: () => {
        const lm = LANDMARKS[selected]
        const mel = melody.getStatus()
        const best = dailyRoute.getBest()
        const curSpeed = chaseCam.isPhotoMode() ? 0 : Math.round(Math.max(kinematics.speed, kinematics.velocity.length()))
        const deepPath = mel.ready
            ? `/exhibitions/drift/?melody=${mel.code}`
            : dailyRoute.active || best
                ? `/exhibitions/drift/?seed=${dailyRoute.seed}`
                : '/exhibitions/drift/'
        return {
            title: 'DRIFT MONOLITH',
            kicker: 'EXHIBITION 002 · MERIDIAN FRONTIER',
            location: dailyRoute.active ? `DAILY ROUTE · ${dailyRoute.seed}` : lm.name,
            speed: curSpeed,
            peakSpeed: Math.round(sessionPeakSpeed),
            flow: flowLevel,
            dailySeed: dailyRoute.active || dailyRoute.lastResult ? dailyRoute.seed : null,
            dailyTime: dailyRoute.lastResult ? formatRouteTime(dailyRoute.lastResult.timeSec) : null,
            melodyLabel: mel.ready ? mel.label : null,
            trim: achievements.currentSkin().name,
            overdrive: overdriveActive,
            deepPath
        }
    }
})

// ---------------------------------------------------------------------------
// Weapons, Camera Cycle, Melody Replay & Controls
// ---------------------------------------------------------------------------
let lastFireMs = 0
let lastMissileMs = 0
let currentLockTarget = null
const tmpFwd = new T.Vector3()
const tmpRight = new T.Vector3()
const tmpTo = new T.Vector3()

function ensureAudioUnlocked() {
    if (!audio.enabled) {
        audio.setEnabled(true)
        $('audioBtn').classList.add('on'); $('audioBtn').setAttribute('aria-pressed', 'true')
    }
}

function fireCannons() {
    if (chaseCam.isPhotoMode()) return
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
    for (const m of prism.mirrorSats) if (!m.aligned) testCandidate('mirror', m.id, m, m.group.position)
    for (const l of monolith.letters) testCandidate('letter', l.id, l, l.group.position)
    return best
}

function fireMissile() {
    if (chaseCam.isPhotoMode()) return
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

function toggleMelodyReplay() {
    if (melody.replaying) {
        melody.stopReplay()
        showToast('SKY MELODY STOPPED')
        return
    }
    ensureAudioUnlocked()
    dismissArrival()
    if (melody.startReplay()) {
        showToast(melody.fromUrl ? `PLAYING SKY MELODY · FLY THROUGH STRINGS TO DUET` : `REPLAYING SKY MELODY · ${melody.getLabel()}`)
    } else {
        showToast('PLUCK 4 HARP STRINGS TO CAPTURE A MELODY')
    }
}
if (melodyReplayBtn) melodyReplayBtn.onclick = toggleMelodyReplay

async function shareMelodyLink() {
    const url = melody.getShareUrl()
    if (!url) {
        showToast('PLUCK 4 HARP STRINGS TO SHARE A MELODY')
        return
    }
    const res = await shareOrCopyUrl({
        url,
        title: 'DRIFT MONOLITH - Sky Melody',
        text: `Play & duet with this Chromatic Harp melody (${melody.getLabel()}) in Things Unimagined.`
    })
    if (res.ok) showToast(res.method === 'share' ? 'SKY MELODY SHARED' : 'SKY MELODY LINK COPIED')
}
if (melodyShareBtn) melodyShareBtn.onclick = shareMelodyLink

function updateDailyHud() {
    if (!dailyHud) return
    const show = dailyRoute.active && !panel.open && !ascending && !chaseCam.isPhotoMode()
    dailyHud.hidden = !show
    if (!show) return
    const st = dailyRoute.getStatus()
    if (dailyLabelEl) {
        dailyLabelEl.textContent = `DAILY ${st.seed} · GATE ${Math.min(st.currentGate + 1, st.totalGates)}/${st.totalGates}`
    }
    if (dailyTimerEl) dailyTimerEl.textContent = formatRouteTime(st.elapsed)
    if (dailyDeltaEl) {
        if (ghostRacer.active) {
            const curGate = dailyRoute.getCurrentGate()
            const dGate = curGate ? pilot.position.distanceTo(curGate.pos) : 0
            const delta = ghostRacer.computeLiveSplitDelta({
                myGateIdx: st.currentGate,
                myDistToGate: dGate,
                myElapsed: st.elapsed,
                gates: dailyRoute.circuit.gates
            })
            if (delta != null) {
                dailyDeltaEl.hidden = false
                dailyDeltaEl.textContent = `${formatSplitDelta(delta)} ${delta <= 0 ? 'AHEAD' : 'BEHIND'}`
                dailyDeltaEl.classList.toggle('ahead', delta <= 0)
                dailyDeltaEl.classList.toggle('behind', delta > 0)
            } else {
                dailyDeltaEl.hidden = true
            }
        } else {
            dailyDeltaEl.hidden = true
        }
    }
}

function showArrivalPrompt({ kind, text, actionLabel, onAction }) {
    activeArrival = { kind, text, actionLabel, onAction }
    if (!arrivalPrompt) return
    if (arrivalTextEl) arrivalTextEl.textContent = text
    if (arrivalActionBtn) arrivalActionBtn.textContent = actionLabel
    arrivalPrompt.hidden = false
}

function dismissArrival() {
    activeArrival = null
    if (arrivalPrompt) arrivalPrompt.hidden = true
    melody.clearArrival()
}
if (arrivalActionBtn) arrivalActionBtn.onclick = () => { if (activeArrival?.onAction) activeArrival.onAction() }
if (arrivalDismissBtn) arrivalDismissBtn.onclick = dismissArrival

function startDailyRoute({ seed = null, ghostCode = null } = {}) {
    dismissArrival()
    ensureAudioUnlocked()
    auto = false
    freeGhostActive = false
    capture.setSlowMo(false)
    if (panel.open) panel.close()

    const circuit = dailyRoute.start(pilot, kinematics, chaseCam, contrails, { seed })
    ghostRecorder.start({
        trimId: achievements.currentSkin().id,
        dailySeed: circuit.seed,
        pos: pilot.position,
        yaw: kinematics.yaw,
        pitch: kinematics.pitch
    })

    // Load racing ghost: explicit arg -> incoming URL ghost (matching seed) -> local PB ghost
    let raceCode = ghostCode
    if (!raceCode && incomingGhost && (!incomingGhost.dailySeed || incomingGhost.dailySeed === circuit.seed)) {
        raceCode = incomingGhost
    }
    if (!raceCode) {
        const best = dailyRoute.getBest(circuit.seed)
        if (best?.ghostCode) raceCode = best.ghostCode
    }
    if (raceCode && ghostRacer.load(raceCode)) {
        ghostRacer.startPlayback({ loop: false })
        showToast(`DAILY ${circuit.seed} · RACING GHOST (${formatRouteTime(ghostRacer.ghost.finishSec)})`)
    } else {
        ghostRacer.stop()
        showToast(`DAILY ROUTE ${circuit.seed} · 6 GATES · GO`)
    }
    updateDailyHud()
}

function abortDailyRoute() {
    dailyRoute.abort()
    ghostRecorder.abort()
    ghostRacer.stop()
    updateDailyHud()
    showToast('DAILY ROUTE EXITED')
}
if (dailyAbortBtn) dailyAbortBtn.onclick = abortDailyRoute

function startFreeGhostPlayback(ghostObj) {
    if (!ghostObj || !ghostRacer.load(ghostObj)) return
    dismissArrival()
    ensureAudioUnlocked()
    auto = false
    if (panel.open) panel.close()
    const s0 = ghostObj.samples[0]
    pilot.position.set(s0.x, s0.y, s0.z + 8)
    kinematics.yaw = s0.yaw
    kinematics.pitch = s0.pitch
    kinematics.speed = 64
    pilot.rotation.set(s0.pitch, s0.yaw, 0, 'YXZ')
    kinematics.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
    kinematics.velocity.copy(kinematics.forward).multiplyScalar(64)
    chaseCam.initialized = false
    contrails.reset(pilot)
    ghostRacer.startPlayback({ loop: true })
    showToast(`SPECTRAL GHOST ACTIVE · ${ghostObj.trimName.toUpperCase()}`)
}

function toggleFreeGhostRecord() {
    if (dailyRoute.active) {
        showToast('GHOST ALREADY RECORDING FOR DAILY ROUTE')
        return
    }
    if (freeGhostActive) {
        freeGhostActive = false
        const code = ghostRecorder.finish({ finalPos: pilot.position, yaw: kinematics.yaw, pitch: kinematics.pitch })
        if (code) {
            lastSharedGhostUrl = buildGhostShareUrl(code, null)
            ghostRacer.load(code)
            showToast('GHOST RECORDED · READY TO SHARE OR RACE')
        }
        return
    }
    freeGhostActive = true
    ghostRecorder.start({
        trimId: achievements.currentSkin().id,
        dailySeed: null,
        pos: pilot.position,
        yaw: kinematics.yaw,
        pitch: kinematics.pitch
    })
    showToast('RECORDING 45S GHOST FLIGHT · OPEN CAPTURE TO FINISH')
}

async function shareGhostLink(code, seedStr = null) {
    const url = buildGhostShareUrl(code, seedStr)
    if (!url) return
    lastSharedGhostUrl = url
    const res = await shareOrCopyUrl({
        url,
        title: seedStr ? `DRIFT MONOLITH - Daily Route ${seedStr}` : 'DRIFT MONOLITH - Ghost Flight',
        text: seedStr
            ? `Race my ghost on today's DRIFT MONOLITH Daily Route (${seedStr}) in Things Unimagined.`
            : 'Fly alongside my spectral Ghost trail in DRIFT MONOLITH at Things Unimagined.'
    })
    if (res.ok) showToast(res.method === 'share' ? 'GHOST CHALLENGE SHARED' : 'GHOST CHALLENGE LINK COPIED')
}

function openDailyFinishModal({ result, ghostCode, improved, best, ghostDelta, racedGhost }) {
    release()
    $('panelEyebrow').textContent = `DAILY MERIDIAN ROUTE · ${result.seed}${improved ? ' · NEW PERSONAL BEST' : ''}`
    $('panelTitle').textContent = `Finished in ${formatRouteTime(result.timeSec)}`
    const body = $('panelBody')
    body.replaceChildren()

    const summary = document.createElement('p')
    summary.className = 'panel-desc'
    const deltaNote = ghostDelta != null && racedGhost
        ? ` Ghost split: ${formatSplitDelta(ghostDelta)} (${ghostDelta <= 0 ? 'ahead of' : 'behind'} ${formatRouteTime(racedGhost.finishSec)}).`
        : ''
    summary.textContent = `Peak speed ${Math.round(result.peakSpeed)} m/s. Personal best for ${result.seed}: ${best ? formatRouteTime(best.timeSec) : formatRouteTime(result.timeSec)}.${deltaNote}`
    body.append(summary)

    if (ghostCode) {
        const shareRow = document.createElement('button')
        shareRow.className = 'row'
        shareRow.innerHTML = `<small>PLAYABLE DEEP LINK · ZERO SERVER NEEDED</small><span class="row-title">Share Ghost Challenge</span><span class="row-badge">COPY LINK -></span>`
        shareRow.onclick = () => shareGhostLink(ghostCode, result.seed)
        body.append(shareRow)
    }

    const cardRow = document.createElement('button')
    cardRow.className = 'row'
    cardRow.innerHTML = `<small>TIER 1 PNG POSTCARD · ${capture.aspect}</small><span class="row-title">Save Flight Postcard</span><span class="row-badge">SAVE PNG</span>`
    cardRow.onclick = () => {
        panel.close()
        capture.capturePostcard({
            extraMeta: {
                dailySeed: result.seed,
                dailyTime: formatRouteTime(result.timeSec),
                location: `DAILY ROUTE · ${result.seed}`
            }
        })
    }
    body.append(cardRow)

    const retryRow = document.createElement('button')
    retryRow.className = 'row'
    retryRow.innerHTML = `<small>ASYNCHRONOUS SPECTRAL REPLAY</small><span class="row-title">Race Your Ghost Again</span><span class="row-badge">RACE -></span>`
    retryRow.onclick = () => startDailyRoute({ seed: result.seed, ghostCode })
    body.append(retryRow)

    const doneRow = document.createElement('button')
    doneRow.className = 'row'
    doneRow.innerHTML = `<small>MERIDIAN FRONTIER</small><span class="row-title">Continue Free Flight</span><span class="row-badge">RESUME</span>`
    doneRow.onclick = () => panel.close()
    body.append(doneRow)

    if (!panel.open) panel.showModal()
}

function openCaptureModal() {
    release()
    const st = capture.getStatus()
    $('panelEyebrow').textContent = 'CAPTURE LADDER · DRIFT DIRECTOR (KEY K)'
    $('panelTitle').textContent = 'Capture & Share'
    const body = $('panelBody')
    body.replaceChildren()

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
        if (dailyRoute.active) { showToast('SLOW-MO PAUSED DURING DAILY ROUTE'); return }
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

    // Tier 1: PNG Flight Postcard
    const snapRow = document.createElement('button')
    snapRow.className = 'row'
    snapRow.innerHTML = `<small>TIER 1 · 100% CROSS-BROWSER PNG · APERTURE STAMP</small><span class="row-title">Save Flight Postcard (${st.aspect})</span><span class="row-badge">SNAP PNG</span>`
    snapRow.onclick = () => {
        panel.close()
        capture.capturePostcard({ aspect: capture.aspect })
    }
    body.append(snapRow)

    // Tier 2: 8-second MediaRecorder clip
    const clipRow = document.createElement('button')
    clipRow.className = 'row'
    if (st.clipSupported) {
        clipRow.innerHTML = `<small>TIER 2 · MEDIARECORDER + SPATIAL AUDIO TAP</small><span class="row-title">${st.recording ? 'Stop Recording Clip' : 'Record 8s Flight Clip'}</span><span class="row-badge">${st.recording ? 'STOP ●' : 'REC 8S'}</span>`
        clipRow.onclick = () => {
            panel.close()
            if (capture.recording) capture.stopClip()
            else capture.startClip(8)
        }
    } else {
        clipRow.innerHTML = '<small>TIER 2 · UNSUPPORTED IN THIS BROWSER</small><span class="row-title" style="opacity:.6">Use Clean Cinema Mode for Native Screen Record</span><span class="row-badge">TIER 3 ↓</span>'
        clipRow.onclick = () => {
            panel.close()
            capture.setCinemaMode(true, { guides916: capture.aspect === '9:16' })
        }
    }
    body.append(clipRow)

    // Tier 3: Clean Cinema Mode fallback
    const cinRow = document.createElement('button')
    cinRow.className = 'row'
    cinRow.innerHTML = `<small>TIER 3 · ZERO-HUD SCREEN-RECORD MODE · KEY H</small><span class="row-title">${st.cinemaMode ? 'Exit Clean Cinema Mode' : `Enter Clean Cinema Mode${st.aspect === '9:16' ? ' (9:16 Guides)' : ''}`}</span><span class="row-badge">${st.cinemaMode ? 'EXIT' : 'CINEMA'}</span>`
    cinRow.onclick = () => {
        panel.close()
        capture.setCinemaMode(!capture.cinemaMode, { guides916: capture.aspect === '9:16' })
    }
    body.append(cinRow)

    // Free-flight Ghost capture / share
    const ghostRow = document.createElement('button')
    ghostRow.className = 'row'
    if (freeGhostActive) {
        ghostRow.innerHTML = `<small>RECORDING SPECTRAL TRAIL · ${ghostRecorder.elapsed.toFixed(1)}S / 45S</small><span class="row-title">Finish & Encode Ghost Flight</span><span class="row-badge">FINISH</span>`
        ghostRow.onclick = () => { toggleFreeGhostRecord(); openCaptureModal() }
    } else if (ghostRecorder.lastCode) {
        ghostRow.innerHTML = `<small>LAST RECORDED GHOST · ${formatRouteTime(ghostRecorder.lastFinishSec)}</small><span class="row-title">Share Ghost Flight Link</span><span class="row-badge">SHARE -></span>`
        ghostRow.onclick = () => shareGhostLink(ghostRecorder.lastCode, ghostRecorder.dailySeed)
    } else {
        ghostRow.innerHTML = '<small>ASYNCHRONOUS GHOST CODEC · UP TO 45S</small><span class="row-title">Record Free-Flight Ghost Trail</span><span class="row-badge">RECORD</span>'
        ghostRow.onclick = () => { panel.close(); toggleFreeGhostRecord() }
    }
    body.append(ghostRow)

    if (melody.hasPhrase()) {
        const melShareRow = document.createElement('button')
        melShareRow.className = 'row'
        melShareRow.innerHTML = `<small>CHROMATIC HARP · ?melody=${melody.getCode()}</small><span class="row-title">Share Sky Melody Deep Link</span><span class="row-badge">SHARE ♪</span>`
        melShareRow.onclick = () => shareMelodyLink()
        body.append(melShareRow)
    }

    if (!panel.open) panel.showModal()
}

if (quickSnapBtn) quickSnapBtn.onclick = () => capture.capturePostcard({ aspect: capture.aspect })
if (quickCaptureBtn) quickCaptureBtn.onclick = openCaptureModal
if (quickCinemaBtn) quickCinemaBtn.onclick = () => capture.setCinemaMode(true, { guides916: capture.aspect === '9:16' })

let boost = false, driftHeld = false, firingHeld = false, auto = false, ascending = false
let selected = 0, time = 0, last = 0
let touch = null, steerX = 0, steerY = 0
let gyroEnabled = false, gyroX = 0, gyroY = 0, gyroBaseBeta = null

const keys = new Set()
const offset = new T.Vector3()
const tmpDesired = new T.Vector3()
const tmpLook = new T.Vector3()

$('instructions').textContent = isMobile
    ? 'Drag to steer · Hold DRIFT to slide · Tap CAM for Photo & Postcards'
    : 'C / Ctrl: Drift · Space: Fire · E: Missile · R: Reform · V: Camera · K: Capture · H: Cinema'
setTimeout(() => { $('instructions').hidden = true }, 6500)

if (new URLSearchParams(location.search).get('entry') === 'descent') {
    shroud.classList.add('ascending')
    shroud.querySelector('.shroud-label').textContent = 'MERIDIAN FRONTIER · OPEN SPACE'
    setTimeout(() => shroud.classList.remove('ascending'), 850)
}
updateMelodyHud(melody.getStatus())

// Handle incoming playable deep links (?ghost=, ?melody=, ?seed=)
;(function initDeepLinks() {
    const params = new URLSearchParams(location.search)
    const ghostParam = params.get('ghost')
    if (ghostParam) {
        const decoded = decodeGhost(ghostParam)
        if (decoded) {
            incomingGhost = decoded
            if (decoded.isDaily && decoded.dailySeed) {
                dailyRoute.setSeed(decoded.dailySeed)
                showArrivalPrompt({
                    kind: 'ghost',
                    text: `GHOST CHALLENGE · ${decoded.dailySeed} · ${formatRouteTime(decoded.finishSec)}`,
                    actionLabel: 'RACE GHOST',
                    onAction: () => startDailyRoute({ seed: decoded.dailySeed, ghostCode: decoded })
                })
                return
            }
            showArrivalPrompt({
                kind: 'ghost',
                text: `SPECTRAL GHOST · ${formatRouteTime(decoded.finishSec)} · ${decoded.trimName.toUpperCase()}`,
                actionLabel: 'FLY WITH GHOST',
                onAction: () => startFreeGhostPlayback(decoded)
            })
            return
        }
    }

    if (melody.arrivalPending) {
        // Position the visitor gracefully facing the Chromatic Harp so the incoming melody is immediate
        selected = 1
        pilot.position.set(HARP_POS.x + 28, HARP_POS.y + 4, HARP_POS.z + 78)
        const toHarp = HARP_POS.clone().sub(pilot.position).normalize()
        kinematics.yaw = Math.atan2(-toHarp.x, -toHarp.z)
        kinematics.pitch = Math.asin(T.MathUtils.clamp(toHarp.y, -0.8, 0.8))
        kinematics.speed = 24
        pilot.rotation.set(kinematics.pitch, kinematics.yaw, 0, 'YXZ')
        kinematics.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
        kinematics.velocity.copy(kinematics.forward).multiplyScalar(24)
        chaseCam.initialized = false
        contrails.reset(pilot)
        showArrivalPrompt({
            kind: 'melody',
            text: `SKY MELODY RECEIVED · ${melody.getLabel()}`,
            actionLabel: 'PLAY & DUET',
            onAction: () => toggleMelodyReplay()
        })
        return
    }

    if (dailyRoute.seedFromUrl) {
        showArrivalPrompt({
            kind: 'daily',
            text: `DAILY ROUTE · ${dailyRoute.seed} · 6 GATES`,
            actionLabel: 'START ROUTE',
            onAction: () => startDailyRoute({ seed: dailyRoute.seed })
        })
    }
})()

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
canvas.onlostpointercapture = () => { touch = null; steerX = steerY = 0 }
canvas.addEventListener('wheel', e => {
    if (!chaseCam.isPhotoMode()) return
    e.preventDefault()
    chaseCam.zoomBy(e.deltaY * 0.012)
}, { passive: false })

$('boost').onpointerdown = e => {
    if (ascending) return
    if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
    $('instructions').hidden = true; boost = true
    e.currentTarget.setPointerCapture(e.pointerId); $('boost').classList.add('on')
}
$('boost').onlostpointercapture = () => { boost = false; $('boost').classList.remove('on') }

const driftBtn = $('driftBtn')
if (driftBtn) {
    driftBtn.onpointerdown = e => {
        if (ascending) return
        if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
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

// Capture-phase Escape so Cinema Mode exits cleanly before homepage embed portal Escape handler
window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && capture.cinemaMode && !panel.open) {
        e.preventDefault()
        e.stopImmediatePropagation()
        capture.setCinemaMode(false)
    }
}, true)

window.onkeydown = e => {
    if (panel.open || ascending) return
    if (e.code === 'KeyH') { e.preventDefault(); capture.toggleCinemaMode(); return }
    if (e.code === 'KeyK') { e.preventDefault(); openCaptureModal(); return }
    if (e.code === 'KeyV') { e.preventDefault(); selectCameraMode(null, true); return }
    if (e.code === 'KeyR') { e.preventDefault(); ensureAudioUnlocked(); monolith.startReassembly({ auto: false }); return }
    if (e.code === 'KeyP') { e.preventDefault(); toggleMelodyReplay(); return }
    if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); fireCannons(); return }
    if (e.code === 'KeyE' || e.code === 'KeyM') { e.preventDefault(); fireMissile(); return }
    if (e.code === 'Enter' && !interactBtn.hidden) { e.preventDefault(); igniteForge(); return }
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

function openSectorModal() {
    release()
    const pb = achievements.getFlowBest()
    const dailySt = dailyRoute.getStatus()
    $('panelEyebrow').textContent = `MERIDIAN FRONTIER · FLOW PB x${pb.mult}${overdriveActive ? ' · OVERDRIVE ACTIVE' : ''}`
    $('panelTitle').textContent = `Sector Map · Score ${combatScore.toLocaleString()}`
    const body = $('panelBody')
    body.replaceChildren()
    appendControlsSettings(body, openSectorModal)

    const dailyRow = document.createElement('button'); dailyRow.className = 'row'
    const pbLabel = dailySt.bestTime != null ? `PB ${formatRouteTime(dailySt.bestTime)}` : '6 GATES'
    dailyRow.innerHTML = `<small>DAILY SEEDED ROUTE · ${dailySt.seed} · ZERO STREAKS</small><span class="row-title">${dailySt.active ? 'Restart Daily Meridian Route' : 'Fly Today\'s Daily Route'}</span><span class="row-badge">${pbLabel}</span>`
    dailyRow.onclick = () => startDailyRoute({ seed: dailySt.seed })
    body.append(dailyRow)

    const capRow = document.createElement('button'); capRow.className = 'row'
    capRow.innerHTML = `<small>POSTCARD PNG · 8S CLIP · CINEMA MODE · GHOST (KEY K)</small><span class="row-title">Capture & Share Studio</span><span class="row-badge">OPEN -></span>`
    capRow.onclick = () => openCaptureModal()
    body.append(capRow)

    LANDMARKS.forEach((lm, i) => {
        const el = document.createElement('button'); el.className = 'row'
        const d = Math.round(lm.p.distanceTo(pilot.position))
        el.innerHTML = `<small>${lm.edition} · ${lm.subtitle}</small><span class="row-title">${lm.name}</span><span class="row-badge">${d} m</span>`
        el.onclick = () => {
            if (chaseCam.isPhotoMode()) selectCameraMode('chase', false)
            selected = i; auto = true; panel.close()
        }
        body.append(el)
    })

    if (melody.hasPhrase()) {
        const melRow = document.createElement('button'); melRow.className = 'row'
        melRow.innerHTML = `<small>CHROMATIC HARP · ?melody=${melody.getCode()}</small><span class="row-title">Replay & Share Sky Melody</span><span class="row-badge">PLAY ♪</span>`
        melRow.onclick = () => { panel.close(); toggleMelodyReplay() }
        body.append(melRow)
    }

    const reform = document.createElement('button'); reform.className = 'row'
    reform.innerHTML = '<small>GRAVITATIONAL REASSEMBLY · KEY R</small><span class="row-title">Reform DRIFT MONOLITH Letters</span><span class="row-badge">REASSEMBLE</span>'
    reform.onclick = () => { panel.close(); ensureAudioUnlocked(); monolith.startReassembly({ auto: false }) }
    body.append(reform)

    const asc = document.createElement('button'); asc.className = 'row'
    asc.innerHTML = '<small>RETURN TO ORBITAL ATLAS</small><span class="row-title">Ascend to DRIFT Orbit</span><span class="row-badge">ASCEND -></span>'
    asc.onclick = () => { panel.close(); beginAscent() }
    body.append(asc)
    if (!panel.open) panel.showModal()
}
$('nav').onclick = openSectorModal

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
    if (!panel.open) panel.showModal()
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
    const rawDt = Math.min((ms - last) / 1000, 0.055)
    const dt = rawDt * capture.getTimeScale(dailyRoute.active)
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
    let singState = { inWell: false, dist: 999, gravWell: 0, gravRadial: 0, charge: 0, tidalPull: 0 }

    const photoMode = chaseCam.isPhotoMode()

    if (!panel.open) {
        if (firingHeld && !photoMode) fireCannons()

        // Flow Resonance decay timer
        if (flowTimer > 0 && !photoMode) {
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
        if (auto && !ascending && !photoMode) {
            autoWanted = Math.min(185, Math.max(0, (dist - 35) * 0.95))
            if (dist < 42) auto = false
        }

        flight = kinematics.step(dt, pilot, {
            active: true,
            steerX: photoMode ? 0 : x,
            steerY: photoMode ? 0 : y,
            boost: power,
            driftHeld: wantDrift,
            auto: auto && !ascending,
            autoDelta: delta,
            autoDist: dist,
            autoWanted,
            overridePitch: ascending ? 0.85 : null,
            overrideSpeed: ascending ? 220 : null,
            pauseLinear: photoMode
        })

        if (flight.snapTriggered) {
            audio.snapBoost(flight.snapCharge)
            prefs.driftSnap()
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
        if (!ascending && !photoMode) {
            const nm = kinematics.checkNearMisses(pilot.position, staticNearMiss, ms)
            if (nm) {
                audio.nearMiss(nm.side, 0.75 + nm.tightness * 0.5)
                prefs.nearMiss()
                chaseCam.addShake(0.32 + nm.tightness * 0.32, 1.3)
                spawnSparks(pilot.position, 0xffd56b, 14, 24, 62, 0.38)
                bumpFlow(1, 80)
                showToast(`NEAR MISS · ${nm.label} · x${flowLevel}`)
            }
        }

        // Architectural Slipstream Boost Rings (supercharged during Prism Resonance Overdrive!)
        const odVal = overdriveU.value
        slipGlowMat.color.copy(slipBaseCol).lerp(slipGoldCol, odVal)
        const catchRadius = overdriveActive ? 22.0 : 16.5
        let ringsChanged = odVal > 0.02
        for (let i = 0; i < slipRings.length; i++) {
            const r = slipRings[i]
            r.cooldown = Math.max(0, r.cooldown - dt)
            const odPulse = odVal > 0.02 ? Math.sin(time * 4.5 + i * 0.65) * 0.08 * odVal : 0
            if (r.pulse > 0 || odVal > 0.02) {
                r.pulse = Math.max(0, r.pulse - dt * 2.1)
                ringDummy.position.copy(r.pos)
                ringDummy.lookAt(r.lookAt)
                ringDummy.scale.setScalar(1 + r.pulse * 0.32 + odPulse)
                ringDummy.updateMatrix()
                slipGlowMesh.setMatrixAt(i, ringDummy.matrix)
                ringsChanged = true
            }
            if (!ascending && !photoMode && r.cooldown <= 0 && pilot.position.distanceTo(r.pos) < catchRadius) {
                r.cooldown = 3.2
                r.pulse = 1.0
                kinematics.addExternalBoost(overdriveActive ? 128 : 95, overdriveActive ? 268 : 228)
                chaseCam.addShake(0.45, 1.5)
                bumpFlow(1, 120, false)
                audio.slipstream(flowLevel)
                prefs.slipstream()
                spawnSparks(r.pos, overdriveActive ? 0xffe082 : 0x8be8ff, 22, 22, 74, 0.48)
                showToast(`SLIPSTREAM${overdriveActive ? ' OVERDRIVE' : ''} · ${r.label} · x${flowLevel}`)
            }
        }
        if (ringsChanged) slipGlowMesh.instanceMatrix.needsUpdate = true

        // Soft 1,650m frontier boundary
        if (pilot.position.length() > 1650) {
            pilot.position.setLength(1650)
            showToast('FRONTIER EDGE · TURNING INWARD')
        }
        if (pilot.position.length() > 800) achievements.unlock('deep_voyage')

        // Singularity Curved Orbital Slingshot Physics & Lensing
        singState = singularity.update(dt, pilot, camera, kinematics, {
            driftActive: flight.driftActive,
            paused: ascending || photoMode
        })

        craft.rotation.z = kinematics.roll
        craft.position.y = 0.08 * Math.sin(time * 2.2)
        const flare = photoMode ? 0.12 : (flight.driftActive ? flight.driftCharge * 0.5 : 0) + kinematics.snapFlash * 0.95 + Math.min(0.45, (flowLevel - 1) * 0.07) + singState.charge * 0.65
        craft.userData.thrust(photoMode ? 0.22 : flight.speed / 135, time, flare)

        audio.update({
            speed: Math.max(flight.speed, kinematics.velocity.length()),
            boost: power || kinematics.externalBoost > 10 || kinematics.snapBoost > 10,
            drift: flight.driftActive,
            slip: flight.slipAngle,
            dist,
            chord: target.chord,
            descending: ascending,
            flowLevel,
            gravWell: singState.gravWell,
            gravRadial: singState.gravRadial,
            overdrive: overdriveActive
        })
        sharedSky.broadcastPose(pilot.position, kinematics.yaw, kinematics.pitch, craft.rotation.z, flight.speed, ms)
    }

    // Twin wingtip ribbon contrails (hidden cleanly in cockpit view or stationary photo mode)
    contrails.update(pilot, craft, {
        speed: Math.max(flight.speed, kinematics.velocity.length()),
        refSpeed: 180,
        flowLevel,
        driftActive: flight.driftActive,
        snapFlash: kinematics.snapFlash,
        visible: !chaseCam.isCockpitMode() && !photoMode
    })

    // Showpiece Landmarks 1, 2, 4 Updates
    monolith.update(dt, time, pilot, Math.max(flight.speed, kinematics.velocity.length()), kinematics.right)
    harp.update(dt, pilot.position, kinematics.right, ms)
    prism.update(dt, time, pilot.position)

    // Landmark 5: Signal Forge Citadel
    forgeCore.rotation.y += dt * 1.1; forgeRing.rotation.z += dt * 0.45
    if (forgeBeamFlare > 0) {
        forgeBeamFlare = Math.max(0, forgeBeamFlare - rawDt * 0.65)
        forgeBeam.material.opacity = 0.14 + forgeBeamFlare * 0.56
    }
    forgeSign.lookAt(camera.position)
    interactBtn.hidden = pilot.position.distanceTo(FORGE_POS) > 58 || ascending || panel.open || photoMode

    // Landmark 6: Sentinel Combat Arena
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
        if (!photoMode && c.group.position.distanceTo(pilot.position) < 6.5) detonateCore(c, false, false)
    }

    // Pooled Plasma Bolts hit detection
    for (let i = 0; i < MAX_BOLTS; i++) {
        const b = boltPool[i]
        if (!b.active) continue
        b.age += dt
        b.mesh.position.addScaledVector(b.vel, dt)
        let hit = b.age > 1.6
        if (!hit) for (const c of volatileCores) if (c.alive && c.group.position.distanceTo(b.mesh.position) < 5.0) { detonateCore(c, false, false); hit = true; break }
        if (!hit) for (const d of drones) if (d.alive && d.group.position.distanceTo(b.mesh.position) < 5.2) { destroyDrone(d, false); hit = true; break }
        if (!hit) for (const sat of prism.mirrorSats) if (!sat.aligned && sat.group.position.distanceTo(b.mesh.position) < 7.5) { prism.alignMirror(sat); hit = true; break }
        if (!hit && harp.testBoltHit(b.mesh.position, pilot.position, kinematics.right, ms)) hit = true
        if (!hit) for (const L of monolith.letters) if (L.group.position.distanceTo(b.mesh.position) < 5.8) {
            monolith.fractureLetter(L, tmpDesired.copy(b.vel).normalize(), 38, false)
            hit = true; break
        }
        if (hit) { b.active = false; b.mesh.visible = false }
    }

    // Pooled Homing Missiles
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
        if (!exploded) for (const sat of prism.mirrorSats) if (!sat.aligned && sat.group.position.distanceTo(m.mesh.position) < 8.5) { prism.alignMirror(sat); achievements.unlock('missile_hit'); exploded = true; break }
        if (!exploded) for (const L of monolith.letters) if (L.group.position.distanceTo(m.mesh.position) < 6.5) {
            achievements.unlock('missile_hit')
            spawnExplosion(m.mesh.position.clone(), { color: 0xffb35c, radius: 22, count: 32, impulse: 68, intensity: 1.2 })
            exploded = true; break
        }
        if (exploded) {
            if (m.age > 3.6) spawnExplosion(m.mesh.position.clone(), { color: 0xffb35c, radius: 14, count: 16, impulse: 28, intensity: 0.7 })
            m.active = false; m.mesh.visible = false
        }
    }

    // Pooled Shockwaves & Single-Draw-Call Instanced Sparks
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

    // Distant Planet, Sparse Shards & Warp Streaks
    distantGiant.rotation.y += dt * 0.004
    motes.rotation.y += dt * 0.002

    for (let i = 0; i < SHARD_COUNT; i++) {
        const s = shards[i]
        s.rot.x += s.spin.x * dt; s.rot.y += s.spin.y * dt
        dummy.position.copy(s.pos); dummy.rotation.copy(s.rot); dummy.scale.copy(s.scale); dummy.updateMatrix()
        shardMesh.setMatrixAt(i, dummy.matrix)
    }
    shardMesh.instanceMatrix.needsUpdate = true

    const liveSpeed = Math.max(flight.speed, kinematics.velocity.length())
    if (!photoMode && liveSpeed > sessionPeakSpeed) sessionPeakSpeed = liveSpeed
    const streakLen = 0.3 + Math.min(1.6, liveSpeed / 210) * 7.2
    streakMat.opacity = photoMode ? 0.08 : T.MathUtils.clamp(liveSpeed / 160, 0.05, 0.56)
    for (let i = 0; i < STREAK_COUNT; i++) {
        const s = streakOffsets[i]
        const wx = pilot.position.x + ((((s.x - pilot.position.x + 52) % 105) + 105) % 105) - 52
        const wy = pilot.position.y + ((((s.y - pilot.position.y + 32) % 64) + 64) % 64) - 32
        const wz = pilot.position.z + ((((s.z - pilot.position.z + 52) % 105) + 105) % 105) - 52
        dummy.position.set(wx, wy, wz); dummy.quaternion.copy(pilot.quaternion); dummy.scale.set(1, 1, streakLen); dummy.updateMatrix()
        streaks.setMatrixAt(i, dummy.matrix)
    }
    streaks.instanceMatrix.needsUpdate = true

    // Phase 3: Daily Seeded Route & Asynchronous Ghost Updates
    const simPaused = panel.open || photoMode || ascending
    if (dailyRoute.active) {
        dailyRoute.update(dt, time, pilot.position, liveSpeed, { paused: simPaused })
    }
    if ((dailyRoute.active || freeGhostActive) && !simPaused) {
        const capped = ghostRecorder.update(dt, pilot.position, kinematics.yaw, kinematics.pitch)
        if (capped && freeGhostActive) {
            freeGhostActive = false
            lastSharedGhostUrl = buildGhostShareUrl(ghostRecorder.lastCode, null)
            showToast('45S GHOST RECORDED · PRESS K TO SHARE')
        }
    }
    if (ghostRacer.active) {
        ghostRacer.update(dt, time, { paused: simPaused })
    }
    updateDailyHud()

    sharedSky.update(dt, time, pilot.position)
    sky.position.copy(pilot.position)

    chaseCam.update(photoMode ? rawDt : dt, pilot, {
        craft,
        active: true,
        speed: liveSpeed,
        driftActive: flight.driftActive,
        driftCharge: flight.driftCharge,
        lateralSpeed: flight.lateralSpeed,
        snapFlash: kinematics.snapFlash,
        transitBoostFov: ascending ? 14 : 0,
        tidalPull: singState.tidalPull,
        photoSteerX: photoMode ? x : 0,
        photoSteerY: photoMode ? y : 0
    })

    // Active lock target + 3D diegetic HUD brackets & waypoint chevrons (tracks next Daily gate while racing)
    const activeGate = dailyRoute.getCurrentGate()
    const wpPos = activeGate ? activeGate.pos : target.p
    const wpDist = activeGate ? pilot.position.distanceTo(activeGate.pos) : dist
    const wpAccent = activeGate ? '#c7da58' : target.accent

    currentLockTarget = photoMode ? null : findNearestLockTarget()
    spatialHud.update({
        camera,
        waypointPos: wpPos,
        waypointDist: wpDist,
        waypointAccent: wpAccent,
        lockTarget: currentLockTarget,
        pilotPos: pilot.position,
        driftActive: flight.driftActive,
        driftCharge: flight.driftCharge,
        snapFlash: kinematics.snapFlash,
        hidden: ascending || panel.open || photoMode || capture.cinemaMode,
        nowMs: ms
    })

    // Diegetic Slingshot Overdrive, Prism Overdrive, Melody & Photo Capture HUD indicators
    if (slingHud) {
        const showSling = singState.inWell && !panel.open && !ascending && !photoMode
        slingHud.hidden = !showSling
        if (showSling) {
            const pct = Math.round(singState.charge * 100)
            if (slingFillEl) slingFillEl.style.transform = `scaleX(${singState.charge.toFixed(3)})`
            if (slingPctEl) slingPctEl.textContent = pct > 5 ? `OVERDRIVE ${pct}%` : 'GRAVITY WELL'
        }
    }
    if (overdrivePill) {
        const rem = prism.getOverdriveRemaining()
        overdrivePill.hidden = rem <= 0
        if (rem > 0) overdrivePill.textContent = `✦ OVERDRIVE · ${Math.ceil(rem)}S`
    }
    if (photoCaptureBar) {
        photoCaptureBar.hidden = !photoMode || panel.open || ascending || capture.cinemaMode
    }
    if (melodyHud) {
        const blockedByOther = !interactBtn.hidden || (arrivalPrompt && !arrivalPrompt.hidden) || dailyRoute.active || photoMode || singState.inWell
        melodyHud.hidden = !melody.hasPhrase() || panel.open || ascending || blockedByOther
    }

    if (activeGate) {
        $('targetEdition').textContent = `DAILY · ${dailyRoute.seed}`
        $('targetName').textContent = activeGate.label
        $('range').textContent = Math.round(wpDist) + ' m' + (flight.driftActive ? ' · DRIFT' : '')
    } else {
        $('targetEdition').textContent = target.edition
        $('targetName').textContent = target.name
        $('range').textContent = Math.round(dist) + ' m' + (photoMode ? ' · PHOTO' : auto ? ' · AUTOPILOT' : flight.driftActive ? ' · DRIFT' : '')
    }
    $('speed').textContent = Math.round(photoMode ? 0 : liveSpeed)

    renderer.render(scene, camera)
    // Tier 1 Flight Postcard synchronous same-tick capture (must run immediately after renderer.render)
    capture.onPostRender()
    requestAnimationFrame(frame)
}

// Opt-in verification hook (?debug=1 only; zero footprint in normal visitor sessions)
if (new URLSearchParams(location.search).get('debug') === '1') {
    window.__driftDebug = {
        setPose(x, y, z, yaw = 0, pitch = 0, speed = 42) {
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
        shatterMonolith() {
            monolith.letters.forEach((L, i) => {
                monolith.fractureLetter(L, new T.Vector3((i - 2) * 0.45, (i % 2 ? 0.5 : -0.35), -1).normalize(), 46, true)
            })
        },
        reassembleMonolith: () => monolith.startReassembly({ auto: false }),
        pluckHarp: idx => harp.pluckString(harp.strings[idx], { pilotPos: pilot.position, rightVec: kinematics.right }),
        replayMelody: () => toggleMelodyReplay(),
        getMelodyShareUrl: () => melody.getShareUrl(),
        alignAllMirrors: () => prism.mirrorSats.forEach(s => prism.alignMirror(s)),
        setCamera: id => selectCameraMode(id, true),
        setTrim(id) {
            const skin = SKINS.find(s => s.id === id)
            if (!skin) return false
            achievements.skinId = skin.id
            craft.userData.applyTrim(skin)
            contrails.setColors(skin.trailL, skin.trailR)
            if (sharedSky) sharedSky.setTrim(skin.hex)
            return true
        },
        igniteForge: () => igniteForge(),
        startDailyRoute: (seed = null) => startDailyRoute({ seed }),
        abortDailyRoute: () => abortDailyRoute(),
        passCurrentGate() {
            const g = dailyRoute.getCurrentGate()
            if (!g) return false
            // Move pilot cleanly through the current gate while recording realistic intermediate samples
            const dir = g.lookAt.clone().sub(g.pos).normalize()
            pilot.position.copy(g.pos)
            kinematics.yaw = Math.atan2(-dir.x, -dir.z)
            kinematics.pitch = Math.asin(T.MathUtils.clamp(dir.y, -0.8, 0.8))
            kinematics.speed = 160
            pilot.rotation.set(kinematics.pitch, kinematics.yaw, 0, 'YXZ')
            kinematics.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
            kinematics.velocity.copy(kinematics.forward).multiplyScalar(160)
            return true
        },
        triggerArrivalAction: () => { if (activeArrival?.onAction) activeArrival.onAction() },
        capturePostcard: (aspect = '16:9') => capture.capturePostcard({ aspect, share: false, download: false }),
        setCinemaMode: (on, opts) => capture.setCinemaMode(on, opts),
        openCaptureModal: () => openCaptureModal(),
        getState: () => ({
            speed: chaseCam.isPhotoMode() ? 0 : Math.round(Math.max(kinematics.speed, kinematics.velocity.length())),
            pos: pilot.position.toArray().map(v => +v.toFixed(1)),
            cameraMode: chaseCam.mode,
            smashed: monolith.getSmashedCount(),
            reassembling: monolith.isReassembling(),
            melody: melody.getStatus(),
            overdrive: prism.isOverdrive(),
            overdriveRem: +prism.getOverdriveRemaining().toFixed(1),
            overdriveU: +overdriveU.value.toFixed(2),
            flowLevel,
            combatScore,
            sensitivity: prefs.sensitivityId,
            capture: capture.getStatus(),
            daily: dailyRoute.getStatus(),
            ghost: {
                active: ghostRacer.active,
                elapsed: +ghostRacer.elapsed.toFixed(2),
                pos: ghostRacer.group ? ghostRacer.group.position.toArray().map(v => +v.toFixed(1)) : null,
                finishSec: ghostRacer.ghost ? ghostRacer.ghost.finishSec : null,
                trimId: ghostRacer.ghost ? ghostRacer.ghost.trimId : null,
                lastCodeLen: ghostRecorder.lastCode ? ghostRecorder.lastCode.length : 0,
                lastShareUrl: lastSharedGhostUrl
            },
            arrival: activeArrival ? { kind: activeArrival.kind, text: activeArrival.text, actionLabel: activeArrival.actionLabel } : null,
            forge: {
                localEchoes,
                globalForgeCount,
                globalForgeLive,
                beamFlare: +forgeBeamFlare.toFixed(2)
            },
            presence: sharedSky.getStatus()
        })
    }
}

// Embed API (same as the Atlas's; DRIFT MONOLITH is always launched, so launch requests are ignored)
tuOrbit = installEmbedAPI({ page: 'drift', audio, $ })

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
