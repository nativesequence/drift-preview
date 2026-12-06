// Asynchronous Ghost Flights & Compact Base64URL Spline Codec for Things Unimagined · DRIFT MONOLITH.
// Samples at 4 Hz (0.25s) with error-carried 0.8m position deltas (supports 400+ m/s Slingshots with zero drift),
// absolute quantized yaw/pitch, vessel trim index, finish centis, and optional Daily Route seed + 6 gate splits.
// Zero server dependency: encodes into a compact ?ghost= deep link and renders a single spectral ghost ship only when active.
import { createShip, disposeShip } from './ship.js'
import { HULLS, SKINS, hullByIndex } from './achievements.js'
import { seedToDayOffset, dayOffsetToSeed } from './daily.js'

const CODEC_VERSION = 1
const FLAG_DAILY = 0x10
const HULL_SHIFT = 5
const HULL_MASK = 0x03
const SAMPLE_HZ = 4
const SAMPLE_STEP_SEC = 1 / SAMPLE_HZ
const MAX_SAMPLES = 180 // 45 seconds max at 4 Hz
const POS_ORIGIN_SCALE = 2 // 0.5m precision on start position (Int16 -> +/- 16,383m)
const POS_DELTA_STEP = 0.8 // 0.8m step * 127 = +/-101.6m per 0.25s (~406 m/s)

function clampInt(v, min, max) {
    return Math.max(min, Math.min(max, Math.round(v)))
}

function bytesToBase64Url(bytes) {
    let bin = ''
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlToBytes(str) {
    if (typeof str !== 'string' || !str.length || str.length > 4096) return null
    const clean = str.trim().replace(/-/g, '+').replace(/_/g, '/')
    if (!/^[A-Za-z0-9+/]+$/.test(clean)) return null
    const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4))
    try {
        const bin = atob(clean + pad)
        const out = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
        return out
    } catch {
        return null
    }
}

export function encodeGhost({
    samples,
    trimId = 'brass',
    hullId = 'interceptor',
    finishSec = 0,
    dailySeed = null,
    gateSplits = null
}) {
    if (!Array.isArray(samples) || samples.length < 2) return ''
    const list = samples.slice(0, MAX_SAMPLES)
    const isDaily = Boolean(dailySeed)
    const splitList = isDaily && Array.isArray(gateSplits) ? gateSplits.slice(0, 6) : []
    const trimIdx = Math.max(0, SKINS.findIndex(s => s.id === trimId))
    const hullIdx = Math.max(0, HULLS.findIndex(h => h.id === hullId)) & HULL_MASK
    const finishCentis = clampInt((finishSec || (list.length - 1) * SAMPLE_STEP_SEC) * 100, 0, 65535)

    // Header: 12 base bytes + (14 bytes if daily: 2-byte dayOffset + 6*2-byte gate splits)
    const headerLen = 12 + (isDaily ? 14 : 0)
    const bodyLen = (list.length - 1) * 5
    const buf = new Uint8Array(headerLen + bodyLen)
    const dv = new DataView(buf.buffer)

    buf[0] = (CODEC_VERSION & 0x0f) | (isDaily ? FLAG_DAILY : 0) | (hullIdx << HULL_SHIFT)
    buf[1] = ((trimIdx & 0x0f) << 4) | (SAMPLE_HZ & 0x0f)
    dv.setUint16(2, finishCentis, false)

    // Quantized start pose
    const s0 = list[0]
    const qx0 = clampInt(s0.x * POS_ORIGIN_SCALE, -32767, 32767)
    const qy0 = clampInt(s0.y * POS_ORIGIN_SCALE, -32767, 32767)
    const qz0 = clampInt(s0.z * POS_ORIGIN_SCALE, -32767, 32767)
    dv.setInt16(4, qx0, false)
    dv.setInt16(6, qy0, false)
    dv.setInt16(8, qz0, false)
    dv.setInt8(10, clampInt((Math.atan2(Math.sin(s0.yaw), Math.cos(s0.yaw)) / Math.PI) * 127, -127, 127))
    dv.setInt8(11, clampInt((s0.pitch / (Math.PI * 0.5)) * 127, -127, 127))

    let off = 12
    if (isDaily) {
        dv.setUint16(off, seedToDayOffset(dailySeed), false)
        off += 2
        for (let g = 0; g < 6; g++) {
            dv.setUint16(off, clampInt((splitList[g] || 0) * 100, 0, 65535), false)
            off += 2
        }
    }

    // Error-carried quantized delta encoding -> zero cumulative spatial drift across 45s flight
    let accX = qx0 / POS_ORIGIN_SCALE
    let accY = qy0 / POS_ORIGIN_SCALE
    let accZ = qz0 / POS_ORIGIN_SCALE

    for (let i = 1; i < list.length; i++) {
        const pt = list[i]
        const dx = clampInt((pt.x - accX) / POS_DELTA_STEP, -127, 127)
        const dy = clampInt((pt.y - accY) / POS_DELTA_STEP, -127, 127)
        const dz = clampInt((pt.z - accZ) / POS_DELTA_STEP, -127, 127)
        accX += dx * POS_DELTA_STEP
        accY += dy * POS_DELTA_STEP
        accZ += dz * POS_DELTA_STEP

        const yawNorm = Math.atan2(Math.sin(pt.yaw), Math.cos(pt.yaw))
        dv.setInt8(off, dx)
        dv.setInt8(off + 1, dy)
        dv.setInt8(off + 2, dz)
        dv.setInt8(off + 3, clampInt((yawNorm / Math.PI) * 127, -127, 127))
        dv.setInt8(off + 4, clampInt((pt.pitch / (Math.PI * 0.5)) * 127, -127, 127))
        off += 5
    }

    return bytesToBase64Url(buf)
}

export function decodeGhost(code) {
    const bytes = base64UrlToBytes(code)
    if (!bytes || bytes.length < 17) return null
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

    const version = bytes[0] & 0x0f
    if (version !== CODEC_VERSION) return null
    const isDaily = (bytes[0] & FLAG_DAILY) !== 0
    const hullIdx = (bytes[0] >>> HULL_SHIFT) & HULL_MASK
    const trimIdx = (bytes[1] >>> 4) & 0x0f
    const sampleHz = Math.max(1, bytes[1] & 0x0f)
    const finishSec = dv.getUint16(2, false) / 100

    const headerLen = 12 + (isDaily ? 14 : 0)
    if (bytes.length < headerLen + 5) return null
    const rem = bytes.length - headerLen
    if (rem % 5 !== 0) return null
    const sampleCount = 1 + rem / 5
    if (sampleCount < 2 || sampleCount > MAX_SAMPLES + 2) return null

    let curX = dv.getInt16(4, false) / POS_ORIGIN_SCALE
    let curY = dv.getInt16(6, false) / POS_ORIGIN_SCALE
    let curZ = dv.getInt16(8, false) / POS_ORIGIN_SCALE
    const yaw0 = (dv.getInt8(10) / 127) * Math.PI
    const pitch0 = (dv.getInt8(11) / 127) * (Math.PI * 0.5)

    let off = 12
    let dailySeed = null
    let gateSplits = null
    if (isDaily) {
        dailySeed = dayOffsetToSeed(dv.getUint16(off, false))
        off += 2
        gateSplits = []
        for (let g = 0; g < 6; g++) {
            const val = dv.getUint16(off, false) / 100
            if (val > 0) gateSplits.push(val)
            off += 2
        }
    }

    const samples = [{ x: curX, y: curY, z: curZ, yaw: yaw0, pitch: pitch0 }]
    for (let i = 1; i < sampleCount; i++) {
        curX += dv.getInt8(off) * POS_DELTA_STEP
        curY += dv.getInt8(off + 1) * POS_DELTA_STEP
        curZ += dv.getInt8(off + 2) * POS_DELTA_STEP
        const yaw = (dv.getInt8(off + 3) / 127) * Math.PI
        const pitch = (dv.getInt8(off + 4) / 127) * (Math.PI * 0.5)
        samples.push({ x: curX, y: curY, z: curZ, yaw, pitch })
        off += 5
    }

    const skin = SKINS[trimIdx] || SKINS[0]
    const hull = hullByIndex(hullIdx)
    return {
        code: code.trim(),
        isDaily,
        dailySeed,
        gateSplits,
        trimId: skin.id,
        trimName: skin.name,
        trimHex: skin.hex,
        hullId: hull.id,
        hullName: hull.name,
        sampleHz,
        durationSec: (samples.length - 1) / sampleHz,
        finishSec: finishSec || (samples.length - 1) / sampleHz,
        samples
    }
}

export class GhostRecorder {
    constructor() {
        this.recording = false
        this.samples = []
        this.elapsed = 0
        this._accum = 0
        this.trimId = 'brass'
        this.hullId = 'interceptor'
        this.dailySeed = null
        this.lastCode = ''
        this.lastFinishSec = 0
    }

    start({ trimId = 'brass', hullId = 'interceptor', dailySeed = null, pos, yaw = 0, pitch = 0 }) {
        this.recording = true
        this.samples = []
        this.elapsed = 0
        this._accum = 0
        this.trimId = trimId
        this.hullId = hullId
        this.dailySeed = dailySeed
        if (pos) {
            this.samples.push({ x: pos.x, y: pos.y, z: pos.z, yaw, pitch })
        }
    }

    update(dt, pos, yaw, pitch) {
        if (!this.recording) return false
        this.elapsed += dt
        this._accum += dt
        while (this._accum >= SAMPLE_STEP_SEC && this.samples.length < MAX_SAMPLES) {
            this._accum -= SAMPLE_STEP_SEC
            this.samples.push({ x: pos.x, y: pos.y, z: pos.z, yaw, pitch })
        }
        if (this.samples.length >= MAX_SAMPLES) {
            this.finish()
            return true
        }
        return false
    }

    finish({ finishSec = null, gateSplits = null, finalPos = null, yaw = 0, pitch = 0 } = {}) {
        if (!this.recording) return this.lastCode
        if (finalPos && this.samples.length < MAX_SAMPLES) {
            this.samples.push({ x: finalPos.x, y: finalPos.y, z: finalPos.z, yaw, pitch })
        }
        this.recording = false
        this.lastFinishSec = finishSec ?? this.elapsed
        this.lastCode = encodeGhost({
            samples: this.samples,
            trimId: this.trimId,
            hullId: this.hullId,
            finishSec: this.lastFinishSec,
            dailySeed: this.dailySeed,
            gateSplits
        })
        return this.lastCode
    }

    abort() {
        this.recording = false
        this.samples = []
        this.elapsed = 0
        this._accum = 0
    }
}

function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t
    const t3 = t2 * t
    return 0.5 * (
        (2 * p1) +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    )
}

function lerpAngle(a, b, t) {
    const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
    return a + d * t
}

export class GhostRacer {
    constructor(T, scene) {
        this.T = T
        this.scene = scene
        this.ghost = null
        this.active = false
        this.elapsed = 0
        this.group = null
        this.ship = null
        this.hullId = null
        this.trailLine = null
        this.trailPts = []
        this.maxPts = 36
        this._lastSplitDelta = null
        this._tmpEuler = new T.Euler(0, 0, 0, 'YXZ')
        this._tmpPrev = new T.Vector3()
    }

    _ensureMesh(accentHex, hullId = 'interceptor') {
        const T = this.T
        if (!this.group) {
            this.group = new T.Group()
            this.hullId = hullId
            this.ship = createShip(T, { spectral: true, accentHex, hullId })
            this.group.add(this.ship)
            this.group.visible = false
            this.scene.add(this.group)

            const positions = new Float32Array(this.maxPts * 3)
            const geo = new T.BufferGeometry()
            geo.setAttribute('position', new T.BufferAttribute(positions, 3))
            this.trailLine = new T.Line(
                geo,
                new T.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.62, depthWrite: false })
            )
            this.trailLine.frustumCulled = false
            this.trailLine.visible = false
            this.scene.add(this.trailLine)
        } else {
            if (this.hullId !== hullId) {
                this.group.remove(this.ship)
                disposeShip(this.ship)
                this.hullId = hullId
                this.ship = createShip(T, { spectral: true, accentHex, hullId })
                this.group.add(this.ship)
            } else {
                this.ship.userData.setSpectralTint(accentHex)
            }
            this.trailLine.material.color.setHex(accentHex)
        }
    }

    load(codeOrObj) {
        const parsed = typeof codeOrObj === 'string' ? decodeGhost(codeOrObj) : codeOrObj
        if (!parsed || !parsed.samples || parsed.samples.length < 2) return null
        this.ghost = parsed
        this._lastSplitDelta = null
        return parsed
    }

    startPlayback({ loop = false } = {}) {
        if (!this.ghost) return false
        this._ensureMesh(this.ghost.trimHex || 0x8be8ff, this.ghost.hullId || 'interceptor')
        this.active = true
        this.loop = Boolean(loop)
        this.elapsed = 0
        this._lastSplitDelta = null
        this.trailPts = []
        const s0 = this.ghost.samples[0]
        this.group.position.set(s0.x, s0.y, s0.z)
        this._tmpEuler.set(s0.pitch, s0.yaw, 0, 'YXZ')
        this.group.quaternion.setFromEuler(this._tmpEuler)
        this.group.visible = true
        this.trailLine.visible = true
        return true
    }

    stop() {
        this.active = false
        if (this.group) this.group.visible = false
        if (this.trailLine) this.trailLine.visible = false
        this.trailPts = []
        this._lastSplitDelta = null
    }

    recordGateSplit(gateIdx, myElapsedSec) {
        if (!this.ghost || !this.ghost.gateSplits || this.ghost.gateSplits[gateIdx] == null) return null
        const delta = myElapsedSec - this.ghost.gateSplits[gateIdx]
        this._lastSplitDelta = delta
        return delta
    }

    // Continuous live delta estimate between pilot and ghost during Daily Route or free race
    computeLiveSplitDelta({ myGateIdx = 0, myDistToGate = 0, myElapsed = 0, gates = null } = {}) {
        if (!this.active || !this.ghost) return this._lastSplitDelta
        // If we have exact gate splits & gates, compute interpolated progress-time delta cleanly
        if (gates && this.ghost.gateSplits && this.ghost.gateSplits.length >= gates.length) {
            const g = gates[Math.min(myGateIdx, gates.length - 1)]
            const prevPos = myGateIdx > 0 ? gates[myGateIdx - 1].pos : this.ghost.samples[0]
            const legLen = Math.max(20, Math.hypot(g.pos.x - prevPos.x, g.pos.y - prevPos.y, g.pos.z - prevPos.z))
            const frac = Math.max(0, Math.min(1, 1 - myDistToGate / legLen))
            const prevSplit = myGateIdx > 0 ? (this.ghost.gateSplits[myGateIdx - 1] || 0) : 0
            const nextSplit = this.ghost.gateSplits[myGateIdx] ?? this.ghost.finishSec
            const expectedGhostTime = prevSplit + (nextSplit - prevSplit) * frac
            return myElapsed - expectedGhostTime
        }
        return this._lastSplitDelta
    }

    update(dt, time, { paused = false } = {}) {
        if (!this.active || !this.ghost || !this.group) return null
        if (!paused) this.elapsed += dt

        const samples = this.ghost.samples
        const dur = this.ghost.durationSec
        if (this.elapsed >= dur) {
            if (this.loop) {
                this.elapsed = this.elapsed % Math.max(0.25, dur)
                this.trailPts = []
            } else {
                this.elapsed = dur
            }
        }

        const fIdx = Math.min(samples.length - 1.0001, this.elapsed * this.ghost.sampleHz)
        const i1 = Math.max(0, Math.floor(fIdx))
        const i0 = Math.max(0, i1 - 1)
        const i2 = Math.min(samples.length - 1, i1 + 1)
        const i3 = Math.min(samples.length - 1, i1 + 2)
        const t = fIdx - i1

        this._tmpPrev.copy(this.group.position)
        const x = catmull(samples[i0].x, samples[i1].x, samples[i2].x, samples[i3].x, t)
        const y = catmull(samples[i0].y, samples[i1].y, samples[i2].y, samples[i3].y, t)
        const z = catmull(samples[i0].z, samples[i1].z, samples[i2].z, samples[i3].z, t)
        this.group.position.set(x, y, z)

        const yaw = lerpAngle(samples[i1].yaw, samples[i2].yaw, t)
        const pitch = samples[i1].pitch + (samples[i2].pitch - samples[i1].pitch) * t
        const yawRate = Math.atan2(Math.sin(samples[i2].yaw - samples[i1].yaw), Math.cos(samples[i2].yaw - samples[i1].yaw)) * this.ghost.sampleHz
        const roll = Math.max(-0.55, Math.min(0.55, -yawRate * 0.36))

        this._tmpEuler.set(pitch, yaw, roll, 'YXZ')
        this.group.quaternion.setFromEuler(this._tmpEuler)

        const speed = dt > 0.0001 ? this.group.position.distanceTo(this._tmpPrev) / dt : 80
        this.ship.userData.thrust(Math.min(1.6, speed / 120), time, 0.25)

        if (!paused) {
            this.trailPts.push(this.group.position.clone())
            if (this.trailPts.length > this.maxPts) this.trailPts.shift()
            const attr = this.trailLine.geometry.getAttribute('position')
            const arr = attr.array
            for (let i = 0; i < this.maxPts; i++) {
                const pt = this.trailPts[Math.min(i, this.trailPts.length - 1)] || this.group.position
                arr[i * 3] = pt.x
                arr[i * 3 + 1] = pt.y
                arr[i * 3 + 2] = pt.z
            }
            attr.needsUpdate = true
        }

        return {
            pos: this.group.position,
            elapsed: this.elapsed,
            finished: !this.loop && this.elapsed >= dur
        }
    }
}
