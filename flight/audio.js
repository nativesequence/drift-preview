// Generative spatial Web Audio engine for Things Unimagined · DRIFT.
// Zero external asset dependencies; unlocks cleanly on first pointer/key gesture.
const FLOW_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]

export class DriftAudio {
    constructor() {
        this.ctx = null
        this.enabled = false
        this.master = null
        this.engineOsc1 = null
        this.engineOsc2 = null
        this.engineFilter = null
        this.engineGain = null
        this.padOscs = []
        this.padGain = null
        this.noiseGain = null
        this.noiseFilter = null
    }

    init() {
        if (this.ctx) return
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (!AudioCtx) return
        this.ctx = new AudioCtx()

        this.master = this.ctx.createGain()
        this.master.gain.value = 0.0001
        this.master.connect(this.ctx.destination)

        // Subtle propulsion harmonic drone
        this.engineFilter = this.ctx.createBiquadFilter()
        this.engineFilter.type = 'lowpass'
        this.engineFilter.frequency.value = 180
        this.engineFilter.Q.value = 2.4

        this.engineGain = this.ctx.createGain()
        this.engineGain.gain.value = 0.14

        this.engineOsc1 = this.ctx.createOscillator()
        this.engineOsc1.type = 'sawtooth'
        this.engineOsc1.frequency.value = 55

        this.engineOsc2 = this.ctx.createOscillator()
        this.engineOsc2.type = 'triangle'
        this.engineOsc2.frequency.value = 82.41

        this.engineOsc1.connect(this.engineFilter)
        this.engineOsc2.connect(this.engineFilter)
        this.engineFilter.connect(this.engineGain)
        this.engineGain.connect(this.master)
        this.engineOsc1.start()
        this.engineOsc2.start()

        // Celestial proximity chord pad
        this.padGain = this.ctx.createGain()
        this.padGain.gain.value = 0.02
        const padFilter = this.ctx.createBiquadFilter()
        padFilter.type = 'lowpass'
        padFilter.frequency.value = 680
        this.padGain.connect(padFilter)
        padFilter.connect(this.master)

        for (const freq of [130.81, 196.0, 293.66]) {
            const osc = this.ctx.createOscillator()
            osc.type = 'sine'
            osc.frequency.value = freq
            osc.connect(this.padGain)
            osc.start()
            this.padOscs.push(osc)
        }

        // Filtered noise bed for boost rush, zero-G drift slip & atmospheric entry
        const bufferSize = this.ctx.sampleRate * 2
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
        const data = noiseBuffer.getChannelData(0)
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

        const noise = this.ctx.createBufferSource()
        noise.buffer = noiseBuffer
        noise.loop = true

        this.noiseFilter = this.ctx.createBiquadFilter()
        this.noiseFilter.type = 'bandpass'
        this.noiseFilter.frequency.value = 320
        this.noiseFilter.Q.value = 0.9

        this.noiseGain = this.ctx.createGain()
        this.noiseGain.gain.value = 0.0001

        noise.connect(this.noiseFilter)
        this.noiseFilter.connect(this.noiseGain)
        this.noiseGain.connect(this.master)
        noise.start()
    }

    setEnabled(on) {
        this.enabled = Boolean(on)
        if (this.enabled) {
            this.init()
            if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {})
        }
        if (this.master && this.ctx) {
            const now = this.ctx.currentTime
            this.master.gain.cancelScheduledValues(now)
            this.master.gain.setTargetAtTime(this.enabled ? 0.28 : 0.0001, now, 0.18)
        }
        return this.enabled
    }

    toggle() {
        return this.setEnabled(!this.enabled)
    }

    update({
        speed = 0,
        boost = false,
        drift = false,
        slip = 0,
        dist = 200,
        chord = [130.81, 196.0, 293.66],
        descending = false,
        flowLevel = 1
    }) {
        if (!this.enabled || !this.ctx || !this.engineOsc1) return
        const now = this.ctx.currentTime
        const norm = Math.min(1.3, speed / 95)
        const flowPitch = (Math.max(1, flowLevel) - 1) * 3.5
        const slipNorm = Math.min(1, Math.abs(slip) * 1.4)

        // Engine harmonic pitch & cutoff sweep with velocity, drift slip & flow state
        this.engineOsc1.frequency.setTargetAtTime(48 + norm * 42 + (boost ? 14 : 0) + (drift ? -6 + slipNorm * 12 : 0) + flowPitch, now, 0.12)
        this.engineOsc2.frequency.setTargetAtTime(72 + norm * 63 + (boost ? 21 : 0) + (drift ? slipNorm * 18 : 0) + flowPitch * 1.5, now, 0.12)
        this.engineFilter.frequency.setTargetAtTime(140 + norm * 720 + (boost ? 480 : 0) + (drift ? 280 * slipNorm : 0), now, 0.1)
        this.engineGain.gain.setTargetAtTime(0.08 + Math.min(1, norm) * 0.16, now, 0.15)

        // Celestial proximity pad swells as you near a monolith or climb Flow
        const proximity = Math.max(0, 1 - dist / 240)
        const flowPad = Math.min(0.04, (Math.max(1, flowLevel) - 1) * 0.006)
        this.padGain.gain.setTargetAtTime(0.02 + proximity * 0.11 + flowPad, now, 0.3)
        for (let i = 0; i < this.padOscs.length && i < chord.length; i++) {
            this.padOscs[i].frequency.setTargetAtTime(chord[i], now, 0.6)
        }

        // Boost warp, zero-G drift whisper & atmospheric descent noise rush
        const driftRush = drift ? (0.04 + 0.11 * slipNorm) * Math.min(1, norm + 0.3) : 0
        const rush = descending ? 0.28 : Math.max(driftRush, boost ? 0.11 * Math.min(1, norm) : 0.015 * Math.min(1, norm))
        this.noiseGain.gain.setTargetAtTime(Math.max(0.0001, rush), now, 0.12)
        this.noiseFilter.frequency.setTargetAtTime(
            descending ? 540 : drift ? 460 + slipNorm * 580 : 240 + Math.min(1, norm) * 600,
            now,
            0.12
        )
        this.noiseFilter.Q.setTargetAtTime(drift ? 2.4 : 0.9, now, 0.15)
    }

    chime(freq = 587.33, duration = 0.85, gainPeak = 0.14) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + duration)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(gainPeak, now + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + duration + 0.05)
    }

    snapBoost(charge = 1) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const c = Math.max(0.3, Math.min(1, charge))

        // Warm sub surge
        const sub = this.ctx.createOscillator()
        const sg = this.ctx.createGain()
        sub.type = 'triangle'
        sub.frequency.setValueAtTime(92, now)
        sub.frequency.exponentialRampToValueAtTime(220 + c * 110, now + 0.26)
        sg.gain.setValueAtTime(0.0001, now)
        sg.gain.linearRampToValueAtTime(0.22 * c, now + 0.025)
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
        sub.connect(sg)
        sg.connect(this.master)
        sub.start(now)
        sub.stop(now + 0.36)

        // Bright harmonic snap chime
        this.chime(440 + c * 220, 0.52, 0.11 * c)
    }

    nearMiss(pan = 0, intensity = 1) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(940 + intensity * 240, now)
        osc.frequency.exponentialRampToValueAtTime(230, now + 0.24)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.14 * Math.min(1.2, intensity), now + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26)

        if (typeof this.ctx.createStereoPanner === 'function') {
            const panner = this.ctx.createStereoPanner()
            panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan * 0.78)), now)
            osc.connect(g)
            g.connect(panner)
            panner.connect(this.master)
        } else {
            osc.connect(g)
            g.connect(this.master)
        }
        osc.start(now)
        osc.stop(now + 0.28)
    }

    targetLock() {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(1174.66, now)
        osc.frequency.setValueAtTime(1567.98, now + 0.032)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.045, now + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + 0.1)
    }

    flowChime(level = 1) {
        if (!this.enabled || !this.ctx || !this.master) return
        const idx = Math.max(0, Math.min(FLOW_SCALE.length - 1, (level | 0) - 1))
        const f = FLOW_SCALE[idx]
        this.chime(f, 0.65, 0.11)
        if (level >= 4) {
            setTimeout(() => this.chime(f * 1.25, 0.55, 0.075), 60)
        }
    }

    slipstream(level = 1) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const idx = Math.max(0, Math.min(FLOW_SCALE.length - 1, (level | 0) - 1))
        const root = FLOW_SCALE[idx] * 0.5
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(root, now)
        osc.frequency.exponentialRampToValueAtTime(root * 2, now + 0.42)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.15, now + 0.035)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + 0.5)
        this.flowChime(level)
    }

    laser() {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(920, now)
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.12)
        g.gain.setValueAtTime(0.14, now)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + 0.14)
    }

    missileLaunch() {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(160, now)
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.28)
        g.gain.setValueAtTime(0.18, now)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + 0.34)
    }

    explode(intensity = 1) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        // Sub-bass shockwave thump
        const sub = this.ctx.createOscillator()
        const sg = this.ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(115 * intensity, now)
        sub.frequency.exponentialRampToValueAtTime(24, now + 0.55)
        sg.gain.setValueAtTime(Math.min(0.45, 0.34 * intensity), now)
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.6)
        sub.connect(sg)
        sg.connect(this.master)
        sub.start(now)
        sub.stop(now + 0.62)

        // Filtered noise burst
        const len = Math.floor(this.ctx.sampleRate * 0.45)
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
        const src = this.ctx.createBufferSource()
        src.buffer = buf
        const flt = this.ctx.createBiquadFilter()
        flt.type = 'lowpass'
        flt.frequency.setValueAtTime(1100, now)
        flt.frequency.exponentialRampToValueAtTime(140, now + 0.44)
        const ng = this.ctx.createGain()
        ng.gain.setValueAtTime(Math.min(0.35, 0.25 * intensity), now)
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)
        src.connect(flt)
        flt.connect(ng)
        ng.connect(this.master)
        src.start(now)
    }

    smash() {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'square'
        osc.frequency.setValueAtTime(280 + Math.random() * 140, now)
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.16)
        g.gain.setValueAtTime(0.14, now)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + 0.19)
    }

    fanfare() {
        if (!this.enabled || !this.ctx || !this.master) return
        ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            setTimeout(() => this.chime(f, 0.7, 0.12), i * 85)
        })
    }
}
