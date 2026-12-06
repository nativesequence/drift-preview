// Deterministic Daily Seeded Meridian Route for Things Unimagined · DRIFT MONOLITH.
// Generates one shared global 6-gate circuit per UTC date (YYYY-MM-DD) or explicit ?seed= param,
// rendered with 2 pooled InstancedMesh draw calls (hidden when inactive -> 0 idle draw-call overhead)
// and local Personal Best persistence with zero punitive streak mechanics.

const DAILY_PB_KEY = 'tu-drift-daily-pb-v1'

export function getUtcDateSeed(date = new Date()) {
    const y = date.getUTCFullYear()
    const m = String(date.getUTCMonth() + 1).padStart(2, '0')
    const d = String(date.getUTCDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

export function sanitizeSeed(raw) {
    if (typeof raw !== 'string') return null
    const clean = raw.trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24)
    return clean.length >= 4 ? clean : null
}

export function resolveDailySeed(search = typeof location !== 'undefined' ? location.search : '') {
    try {
        const param = new URLSearchParams(search).get('seed')
        const clean = sanitizeSeed(param)
        if (clean) return { seed: clean, fromUrl: true }
    } catch {}
    return { seed: getUtcDateSeed(), fromUrl: false }
}

// Compact YYYY-MM-DD <-> days since 2026-01-01 conversion for URL ghost headers
const EPOCH_MS = Date.UTC(2026, 0, 1)
export function seedToDayOffset(seed) {
    if (typeof seed !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(seed)) return 0xffff
    const [y, m, d] = seed.split('-').map(Number)
    const ms = Date.UTC(y, m - 1, d)
    if (!Number.isFinite(ms)) return 0xffff
    const days = Math.round((ms - EPOCH_MS) / 86_400_000)
    return days >= 0 && days < 65000 ? days : 0xffff
}

export function dayOffsetToSeed(days) {
    if (typeof days !== 'number' || !Number.isFinite(days) || days < 0 || days >= 65000) return null
    const dt = new Date(EPOCH_MS + days * 86_400_000)
    return getUtcDateSeed(dt)
}

function hashSeed(str) {
    let h = 2166136261 >>> 0
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
    }
    return h || 1
}

function mulberry32(seedInt) {
    let a = seedInt >>> 0
    return function next() {
        a = (a + 0x6d2b79f5) >>> 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

export function formatRouteTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00.00'
    const mins = Math.floor(sec / 60)
    const rem = sec - mins * 60
    const whole = Math.floor(rem)
    const centis = Math.floor((rem - whole) * 100)
    return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(centis).padStart(2, '0')}`
}

export function formatSplitDelta(deltaSec) {
    if (!Number.isFinite(deltaSec)) return ''
    const sign = deltaSec <= 0 ? '-' : '+'
    return `${sign}${Math.abs(deltaSec).toFixed(2)}s`
}

// Generate deterministic 6-gate circuit weaving cleanly past Meridian's landmarks
export function buildDailyCircuit(T, seedStr, anchors) {
    const rng = mulberry32(hashSeed(`tu-meridian-daily-v1:${seedStr}`))
    const ringOrder = [
        { key: 'harp', name: 'HARP PASS', pos: anchors.HARP_POS, clearance: 72 },
        { key: 'prism', name: 'PRISM APEX', pos: anchors.PRISM_POS, clearance: 82 },
        { key: 'singularity', name: 'HORIZON SKIM', pos: anchors.SINGULARITY_POS, clearance: 112 },
        { key: 'arena', name: 'ARENA ARC', pos: anchors.ARENA_POS, clearance: 74 },
        { key: 'forge', name: 'FORGE HEARTH', pos: anchors.FORGE_POS, clearance: 68 }
    ]

    const startIdx = Math.floor(rng() * ringOrder.length)
    const dir = rng() < 0.5 ? 1 : -1

    // Gate 1 starts dramatically near DRIFT Monolith Origin, then sweeps through 5 outer landmark gates
    const gates = []
    const g1 = new T.Vector3(
        anchors.DRIFT_POS.x + (rng() - 0.5) * 46,
        anchors.DRIFT_POS.y + 18 + rng() * 18,
        anchors.DRIFT_POS.z - 22 - rng() * 24
    )
    gates.push({ index: 0, label: 'GATE 01 · ORIGIN LAUNCH', pos: g1, lookAt: new T.Vector3() })

    for (let step = 0; step < 5; step++) {
        const entry = ringOrder[(startIdx + dir * step + ringOrder.length * 4) % ringOrder.length]
        // Pull outer gates to ~66% radial scale so the 6-gate loop flows at ~15-30s high-speed pace
        const towardOrigin = new T.Vector3().subVectors(anchors.DRIFT_POS, entry.pos).normalize()
        const angle = rng() * Math.PI * 2
        const sideOffset = new T.Vector3(Math.cos(angle) * 32, (rng() - 0.5) * 46, Math.sin(angle) * 32)
        const base = new T.Vector3().lerpVectors(anchors.DRIFT_POS, entry.pos, 0.68)
        base.addScaledVector(towardOrigin, -entry.clearance * 0.15).add(sideOffset)

        // Enforce strict minimum clearance from the Singularity event horizon
        const toSing = base.clone().sub(anchors.SINGULARITY_POS)
        if (toSing.length() < 108) {
            toSing.normalize().multiplyScalar(112)
            base.copy(anchors.SINGULARITY_POS).add(toSing)
        }

        const isFinish = step === 4
        gates.push({
            index: step + 1,
            label: isFinish ? `FINISH · ${entry.name}` : `GATE 0${step + 2} · ${entry.name}`,
            pos: base,
            lookAt: new T.Vector3()
        })
    }

    // Deterministic launch pose 92m behind Gate 1 aimed squarely through Gate 1 toward Gate 2
    const leg1Dir = new T.Vector3().subVectors(gates[1].pos, gates[0].pos).normalize()
    const spawnPos = gates[0].pos.clone().addScaledVector(leg1Dir, -92)
    spawnPos.y = Math.max(-24, spawnPos.y)
    const aimDir = new T.Vector3().subVectors(gates[0].pos, spawnPos).normalize()
    const spawnYaw = Math.atan2(-aimDir.x, -aimDir.z)
    const spawnPitch = T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(aimDir.y, -0.85, 0.85)), -0.75, 0.75)

    for (let i = 0; i < gates.length; i++) {
        const nextPos = i < gates.length - 1 ? gates[i + 1].pos : anchors.DRIFT_POS
        gates[i].lookAt.copy(nextPos)
    }

    return {
        seed: seedStr,
        gates,
        spawnPos,
        spawnYaw,
        spawnPitch,
        spawnSpeed: 84
    }
}

export class DailyRouteSystem {
    constructor(T, scene, {
        anchors,
        obsidianMat,
        onGatePass = () => {},
        onFinish = () => {},
        onStateChange = () => {}
    }) {
        this.T = T
        this.scene = scene
        this.anchors = anchors
        this.onGatePass = onGatePass
        this.onFinish = onFinish
        this.onStateChange = onStateChange

        const resolved = resolveDailySeed()
        this.seed = resolved.seed
        this.seedFromUrl = resolved.fromUrl
        this.circuit = buildDailyCircuit(T, this.seed, anchors)

        this.active = false
        this.currentGate = 0
        this.elapsed = 0
        this.peakSpeed = 0
        this.gateSplits = []
        this.lastResult = null
        this._records = this._loadRecords()

        // 2 pooled InstancedMesh draw calls for the 6 octagonal Daily Route gates (hidden when inactive!)
        const count = 6
        const outerGeo = new T.TorusGeometry(18.4, 0.78, 8, 8)
        outerGeo.rotateZ(Math.PI / 8)
        const innerGeo = new T.TorusGeometry(16.8, 0.32, 8, 8)
        innerGeo.rotateZ(Math.PI / 8)

        this.outerMesh = new T.InstancedMesh(outerGeo, obsidianMat, count)
        this.innerMat = new T.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.92,
            depthWrite: false
        })
        this.innerMesh = new T.InstancedMesh(innerGeo, this.innerMat, count)
        this.outerMesh.frustumCulled = false
        this.innerMesh.frustumCulled = false
        this.outerMesh.visible = false
        this.innerMesh.visible = false

        this._dummy = new T.Object3D()
        this._colActive = new T.Color(0xc7da58)
        this._colFinish = new T.Color(0xffe082)
        this._colUpcoming = new T.Color(0x52c4e8)
        this._colPassed = new T.Color(0x2d4a36)

        // Pre-initialize instance colors & matrices so both WebGPU and WebGL2 bind instanceColor cleanly
        for (let i = 0; i < count; i++) {
            this.outerMesh.setMatrixAt(i, this._dummy.matrix)
            this.innerMesh.setMatrixAt(i, this._dummy.matrix)
            this.innerMesh.setColorAt(i, this._colUpcoming)
        }
        this.outerMesh.instanceMatrix.needsUpdate = true
        this.innerMesh.instanceMatrix.needsUpdate = true
        if (this.innerMesh.instanceColor) this.innerMesh.instanceColor.needsUpdate = true

        scene.add(this.outerMesh, this.innerMesh)
        this._syncGateTransforms(0)
    }

    _loadRecords() {
        try {
            const parsed = JSON.parse(localStorage.getItem(DAILY_PB_KEY) || '{}')
            return parsed && typeof parsed === 'object' ? parsed : {}
        } catch {
            return {}
        }
    }

    _saveRecords() {
        try {
            // Keep most recent 24 daily seeds so localStorage never bloats
            const keys = Object.keys(this._records).sort().slice(-24)
            const trimmed = {}
            for (const k of keys) trimmed[k] = this._records[k]
            this._records = trimmed
            localStorage.setItem(DAILY_PB_KEY, JSON.stringify(trimmed))
        } catch {}
    }

    setSeed(seedStr) {
        const clean = sanitizeSeed(seedStr) || getUtcDateSeed()
        if (clean === this.seed && this.circuit) return this.circuit
        this.seed = clean
        this.circuit = buildDailyCircuit(this.T, this.seed, this.anchors)
        this._syncGateTransforms(0)
        this.onStateChange(this.getStatus())
        return this.circuit
    }

    getBest(seedStr = this.seed) {
        return this._records[seedStr] || null
    }

    getAllBests() {
        return Object.values(this._records)
            .filter(r => r && r.seed && typeof r.timeSec === 'number')
            .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    }

    saveBest(seedStr, { timeSec, peakSpeed, ghostCode = null, gateSplits = [] }) {
        const prev = this._records[seedStr]
        const improved = !prev || timeSec < prev.timeSec
        if (improved) {
            this._records[seedStr] = {
                seed: seedStr,
                timeSec: +timeSec.toFixed(3),
                peakSpeed: Math.round(peakSpeed),
                ghostCode: ghostCode || prev?.ghostCode || null,
                gateSplits: gateSplits.map(v => +v.toFixed(3)),
                savedAt: Date.now()
            }
            this._saveRecords()
        } else if (ghostCode && !prev.ghostCode) {
            prev.ghostCode = ghostCode
            this._saveRecords()
        }
        return { improved, best: this._records[seedStr] }
    }

    start(pilot, kinematics, chaseCam, contrails, { seed = null } = {}) {
        if (seed) this.setSeed(seed)
        this.active = true
        this.currentGate = 0
        this.elapsed = 0
        this.peakSpeed = 0
        this.gateSplits = []

        const c = this.circuit
        pilot.position.copy(c.spawnPos)
        kinematics.yaw = c.spawnYaw
        kinematics.pitch = c.spawnPitch
        kinematics.roll = 0
        kinematics.resetDrift()
        kinematics.snapBoost = 0
        kinematics.externalBoost = 0
        kinematics.speed = c.spawnSpeed
        pilot.rotation.set(c.spawnPitch, c.spawnYaw, 0, 'YXZ')
        kinematics.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
        kinematics.right.set(1, 0, 0).applyQuaternion(pilot.quaternion)
        kinematics.up.set(0, 1, 0).applyQuaternion(pilot.quaternion)
        kinematics.velocity.copy(kinematics.forward).multiplyScalar(c.spawnSpeed)
        if (chaseCam) {
            if (chaseCam.isPhotoMode()) chaseCam.setMode('chase')
            chaseCam.initialized = false
        }
        if (contrails) contrails.reset(pilot)

        this.outerMesh.visible = true
        this.innerMesh.visible = true
        this._syncGateTransforms(0)
        this.onStateChange(this.getStatus())
        return c
    }

    abort() {
        if (!this.active) return
        this.active = false
        this.outerMesh.visible = false
        this.innerMesh.visible = false
        this.onStateChange(this.getStatus())
    }

    getCurrentGate() {
        if (!this.active) return null
        return this.circuit.gates[this.currentGate] || null
    }

    _syncGateTransforms(time) {
        const gates = this.circuit.gates
        for (let i = 0; i < gates.length; i++) {
            const g = gates[i]
            const passed = this.active && i < this.currentGate
            const isCurrent = this.active && i === this.currentGate
            const isFinish = i === gates.length - 1

            this._dummy.position.copy(g.pos)
            this._dummy.lookAt(g.lookAt)

            if (passed) {
                this._dummy.scale.setScalar(0.0001)
                this._dummy.updateMatrix()
                this.outerMesh.setMatrixAt(i, this._dummy.matrix)
                this.innerMesh.setMatrixAt(i, this._dummy.matrix)
                this.innerMesh.setColorAt(i, this._colPassed)
            } else {
                const pulse = isCurrent ? 1 + Math.sin(time * 5.2) * 0.065 : 0.82
                this._dummy.scale.setScalar(pulse)
                this._dummy.updateMatrix()
                this.outerMesh.setMatrixAt(i, this._dummy.matrix)
                this._dummy.scale.setScalar(pulse * (isCurrent ? 1.03 : 0.96))
                this._dummy.updateMatrix()
                this.innerMesh.setMatrixAt(i, this._dummy.matrix)
                this.innerMesh.setColorAt(i, isCurrent ? (isFinish ? this._colFinish : this._colActive) : this._colUpcoming)
            }
        }
        this.outerMesh.instanceMatrix.needsUpdate = true
        this.innerMesh.instanceMatrix.needsUpdate = true
        if (this.innerMesh.instanceColor) this.innerMesh.instanceColor.needsUpdate = true
    }

    update(dt, time, pilotPos, liveSpeed, { paused = false } = {}) {
        if (!this.active) return null
        if (!paused) {
            this.elapsed += dt
            if (liveSpeed > this.peakSpeed) this.peakSpeed = liveSpeed
        }
        this._syncGateTransforms(time)

        const gate = this.circuit.gates[this.currentGate]
        if (!gate || paused) return null

        if (pilotPos.distanceTo(gate.pos) < 25.5) {
            const passedIdx = this.currentGate
            const splitTime = this.elapsed
            this.gateSplits.push(splitTime)
            this.currentGate++
            const isFinish = this.currentGate >= this.circuit.gates.length

            this.onGatePass({
                gateIdx: passedIdx,
                totalGates: this.circuit.gates.length,
                label: gate.label,
                pos: gate.pos,
                splitTime,
                isFinish
            })

            if (isFinish) {
                this.active = false
                this.outerMesh.visible = false
                this.innerMesh.visible = false
                const result = {
                    seed: this.seed,
                    timeSec: splitTime,
                    peakSpeed: this.peakSpeed,
                    gateSplits: this.gateSplits.slice()
                }
                this.lastResult = result
                this.onFinish(result)
            } else {
                this._syncGateTransforms(time)
            }
            this.onStateChange(this.getStatus())
            return { passedIdx, splitTime, isFinish }
        }
        return null
    }

    getStatus() {
        const best = this.getBest()
        return {
            active: this.active,
            seed: this.seed,
            seedFromUrl: this.seedFromUrl,
            currentGate: this.currentGate,
            totalGates: this.circuit.gates.length,
            elapsed: this.elapsed,
            peakSpeed: Math.round(this.peakSpeed),
            bestTime: best ? best.timeSec : null,
            hasBestGhost: Boolean(best && best.ghostCode)
        }
    }
}
