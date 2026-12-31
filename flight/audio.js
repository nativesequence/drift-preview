// Generative spatial Web Audio engine for Things Unimagined · DRIFT.
// Zero external asset dependencies; unlocks cleanly on first pointer/key gesture.
const FLOW_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]

export class DriftAudio {
    constructor() {
        this.ctx = null
        this.enabled = false
        this.userMuted = false
        this.volume = 1
        try {
            this.userMuted = localStorage.getItem('tu-drift-muted') === '1'
            const saved = Number.parseFloat(localStorage.getItem('tu-drift-volume'))
            if (saved >= 0 && saved <= 1) this.volume = saved
        } catch {}
        this.master = null
        this.engineOsc1 = null
        this.engineOsc2 = null
        this.engineFilter = null
        this.engineGain = null
        this.padOscs = []
        this.padGain = null
        this.padFilter = null
        this.noiseGain = null
        this.noiseFilter = null
        this.mediaDest = null
    }

    init() {
        if (this.ctx) return
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (!AudioCtx) return
        this.ctx = new AudioCtx()

        this.master = this.ctx.createGain()
        this.master.gain.value = 0.0001
        this.master.connect(this.ctx.destination)
        document.addEventListener('visibilitychange', () => this.applyLevel())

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
        this.padFilter = this.ctx.createBiquadFilter()
        this.padFilter.type = 'lowpass'
        this.padFilter.frequency.value = 680
        this.padGain.connect(this.padFilter)
        this.padFilter.connect(this.master)

        for (const freq of [130.81, 196.0, 293.66]) {
            const osc = this.ctx.createOscillator()
            osc.type = 'sine'
            osc.frequency.value = freq
            osc.connect(this.padGain)
            osc.start()
            this.padOscs.push(osc)
        }

        // Filtered noise bed for boost rush, zero-G drift slip, gravity well & atmospheric entry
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

    applyLevel() {
        if (!this.master) return
        const now = this.ctx.currentTime
        this.master.gain.cancelScheduledValues(now)
        const level = this.enabled && !document.hidden ? 0.28 * this.volume : 0
        this.master.gain.setTargetAtTime(level, now, 0.035)
    }

    setVolume(value) {
        if (!Number.isFinite(value)) return
        this.volume = Math.max(0, Math.min(1, value))
        try { localStorage.setItem('tu-drift-volume', String(this.volume)) } catch {}
        this.applyLevel()
    }

    setEnabled(on) {
        this.enabled = Boolean(on) && !this.userMuted
        if (this.enabled) {
            this.init()
            if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {})
            if (!this.ctx) this.enabled = false
        }
        this.applyLevel()
        return this.enabled
    }

    // Only an explicit mute changes the preference. Closing the portal is temporary.
    toggle() {
        this.userMuted = this.enabled
        try { localStorage.setItem('tu-drift-muted', this.userMuted ? '1' : '0') } catch {}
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
        flowLevel = 1,
        gravWell = 0,
        gravRadial = 0,
        overdrive = false,
        porcelain = false,
        porcelainAwaken = 0,
        ink = false,
        inkAwaken = 0,
        inkSkim = 0,
        inkAltitude = 40
    }) {
        if (!this.enabled || !this.ctx || !this.engineOsc1) return
        const now = this.ctx.currentTime
        const norm = Math.min(1.65, speed / 95)
        const flowPitch = (Math.max(1, flowLevel) - 1) * 3.5
        const slipNorm = Math.min(1, Math.abs(slip) * 1.4)
        const grav = (porcelain || ink) ? 0 : Math.max(0, Math.min(1, gravWell))
        // Gravitational redshift/time-dilation bends pitch down deep in the well, with Doppler lift on outward escape
        const gravMult = 1 - grav * 0.24 + Math.max(-0.1, Math.min(0.16, gravRadial * 0.14))

        if (ink) {
            // The Ink Sea soundscape: deep bowed low-cello drone near the swells, quiet airy wind stillness at high altitude
            const iNorm = Math.min(1.25, speed / 145)
            const altStill = Math.max(0, Math.min(1, (inkAltitude - 24) / 56))
            const seaPresence = 1 - altStill * 0.72
            const celloRoot = 65.41 + inkAwaken * 8.01 + inkSkim * 7.5 + (boost ? 6.0 : 0) // Deep C2 -> D2 cello drone
            this.engineOsc1.frequency.setTargetAtTime(celloRoot, now, 0.24)
            this.engineOsc2.frequency.setTargetAtTime(celloRoot * 1.5, now, 0.24)
            this.engineFilter.frequency.setTargetAtTime(125 + iNorm * 220 + inkSkim * 240 + inkAwaken * 95 - altStill * 60, now, 0.22)
            this.engineFilter.Q.setTargetAtTime(2.6 + inkSkim * 1.8, now, 0.2)
            this.engineGain.gain.setTargetAtTime((0.032 + iNorm * 0.068 + inkSkim * 0.055) * seaPresence, now, 0.25)

            const proximity = Math.max(0, 1 - dist / 260)
            this.padGain.gain.setTargetAtTime((0.014 + proximity * 0.088 + inkAwaken * 0.048) * (0.45 + 0.55 * seaPresence), now, 0.42)
            if (this.padFilter) {
                this.padFilter.frequency.setTargetAtTime(420 + inkAwaken * 360 + proximity * 210, now, 0.42)
            }
            // Pentatonic sumi cello & fifth harmonic voicing (D3, A3, E4 -> awakened D3, A3, F#4)
            const inkChord = inkAwaken > 0.85 ? [146.83, 220.0, 369.99] : [130.81, 196.0, 293.66]
            for (let i = 0; i < this.padOscs.length && i < inkChord.length; i++) {
                this.padOscs[i].frequency.setTargetAtTime(inkChord[i], now, 0.6)
            }

            // Sea-skimming liquid brush rush below 22m; soft high-altitude rice-paper wind above
            const skimRush = inkSkim > 0.05 ? 0.035 + inkSkim * 0.12 : 0
            const highWind = altStill * (0.012 + iNorm * 0.022)
            const inkNoise = descending ? 0.16 : Math.max(skimRush, highWind, drift ? 0.028 * slipNorm : 0.008)
            this.noiseGain.gain.setTargetAtTime(Math.max(0.0001, inkNoise), now, 0.18)
            this.noiseFilter.frequency.setTargetAtTime(inkSkim > 0.08 ? 520 + inkSkim * 680 : 280 + altStill * 360, now, 0.18)
            this.noiseFilter.Q.setTargetAtTime(inkSkim > 0.08 ? 2.2 : 1.1, now, 0.2)
            return
        }

        if (porcelain) {
            // Minimalist Porcelain Expanse acoustic palette: airy open-fifth harmonic breeze & deliberate stillness
            const pNorm = Math.min(1.15, speed / 145)
            const openRoot = 73.42 + porcelainAwaken * 14.68 + pNorm * 22 + (boost ? 12 : 0)
            this.engineOsc1.frequency.setTargetAtTime(openRoot, now, 0.22)
            this.engineOsc2.frequency.setTargetAtTime(openRoot * 1.5, now, 0.22)
            this.engineFilter.frequency.setTargetAtTime(160 + pNorm * 260 + porcelainAwaken * 120, now, 0.25)
            this.engineFilter.Q.setTargetAtTime(1.1, now, 0.2)
            // Quiet breathing floor so deliberate stillness holds between ceramic arches
            this.engineGain.gain.setTargetAtTime(0.028 + pNorm * 0.055 + (drift ? 0.018 * slipNorm : 0), now, 0.28)

            const proximity = Math.max(0, 1 - dist / 260)
            this.padGain.gain.setTargetAtTime(0.014 + proximity * 0.095 + porcelainAwaken * 0.045, now, 0.42)
            if (this.padFilter) {
                this.padFilter.frequency.setTargetAtTime(520 + porcelainAwaken * 440 + proximity * 260, now, 0.42)
            }
            const pChord = porcelainAwaken > 0.85 ? [196.0, 293.66, 440.0] : [146.83, 220.0, 329.63]
            for (let i = 0; i < this.padOscs.length && i < pChord.length; i++) {
                this.padOscs[i].frequency.setTargetAtTime(pChord[i], now, 0.65)
            }

            const breeze = descending ? 0.16 : (drift ? 0.025 + 0.045 * slipNorm : 0.008 + pNorm * 0.028)
            this.noiseGain.gain.setTargetAtTime(Math.max(0.0001, breeze), now, 0.24)
            this.noiseFilter.frequency.setTargetAtTime(340 + pNorm * 380 + (drift ? slipNorm * 260 : 0), now, 0.22)
            this.noiseFilter.Q.setTargetAtTime(1.6, now, 0.22)
            return
        }

        // Engine harmonic pitch & cutoff sweep with velocity, drift slip, gravity warp & flow state
        const f1 = (48 + norm * 38 + (boost ? 14 : 0) + (drift ? -6 + slipNorm * 12 : 0) + flowPitch) * gravMult
        const f2 = (72 + norm * 57 + (boost ? 21 : 0) + (drift ? slipNorm * 18 : 0) + flowPitch * 1.5) * gravMult
        this.engineOsc1.frequency.setTargetAtTime(Math.max(28, f1), now, 0.1)
        this.engineOsc2.frequency.setTargetAtTime(Math.max(42, f2), now, 0.1)

        const baseCutoff = 140 + Math.min(1.35, norm) * 720 + (boost ? 480 : 0) + (drift ? 280 * slipNorm : 0)
        const gravCutoff = baseCutoff * (1 - grav * 0.42) + (overdrive ? 160 : 0)
        this.engineFilter.frequency.setTargetAtTime(Math.max(95, gravCutoff), now, 0.09)
        this.engineFilter.Q.setTargetAtTime(2.4 + grav * 4.2, now, 0.12)
        this.engineGain.gain.setTargetAtTime(0.08 + Math.min(1.1, norm) * 0.16 + grav * 0.05, now, 0.14)

        // Celestial proximity pad swells as you near a monolith, climb Flow, or awaken Resonance Overdrive
        const proximity = Math.max(0, 1 - dist / 240)
        const flowPad = Math.min(0.04, (Math.max(1, flowLevel) - 1) * 0.006)
        this.padGain.gain.setTargetAtTime(0.02 + proximity * 0.11 + flowPad + (overdrive ? 0.035 : 0), now, 0.28)
        if (this.padFilter) {
            this.padFilter.frequency.setTargetAtTime(overdrive ? 1120 : 680 - grav * 260, now, 0.35)
        }
        for (let i = 0; i < this.padOscs.length && i < chord.length; i++) {
            const targetChordFreq = chord[i] * (1 - grav * 0.16 + (overdrive ? 0.0 : 0))
            this.padOscs[i].frequency.setTargetAtTime(Math.max(55, targetChordFreq), now, 0.45)
        }

        // Boost warp, zero-G drift whisper, gravity-well turbulence & atmospheric descent noise rush
        const driftRush = drift ? (0.04 + 0.11 * slipNorm) * Math.min(1, norm + 0.3) : 0
        const gravRush = grav > 0.05 ? grav * 0.14 : 0
        const rush = descending ? 0.28 : Math.max(driftRush, gravRush, boost ? 0.11 * Math.min(1.2, norm) : 0.015 * Math.min(1, norm))
        this.noiseGain.gain.setTargetAtTime(Math.max(0.0001, rush), now, 0.12)
        this.noiseFilter.frequency.setTargetAtTime(
            descending ? 540 : grav > 0.18 ? 160 + (1 - grav) * 320 : drift ? 460 + slipNorm * 580 : 240 + Math.min(1.2, norm) * 600,
            now,
            0.11
        )
        this.noiseFilter.Q.setTargetAtTime(grav > 0.15 ? 3.2 : drift ? 2.4 : 0.9, now, 0.14)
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

    // Multi-oscillator spatial harmonic chord accompaniment for Chromatic Harp
    harpChord(freq = 392.0, pan = 0, overdrive = false) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const dest = typeof this.ctx.createStereoPanner === 'function'
            ? (() => {
                const p = this.ctx.createStereoPanner()
                p.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan * 0.72)), now)
                p.connect(this.master)
                return p
            })()
            : this.master

        const partials = [
            { mult: 1.0, type: 'sine', peak: 0.17, dur: 1.75, delay: 0 },
            { mult: 1.5, type: 'triangle', peak: 0.085, dur: 1.45, delay: 0.015 },
            { mult: 2.0, type: 'sine', peak: 0.065, dur: 1.2, delay: 0.03 }
        ]
        if (overdrive) {
            partials.push({ mult: 3.0, type: 'sine', peak: 0.055, dur: 1.35, delay: 0.055 })
        }

        for (const pt of partials) {
            const osc = this.ctx.createOscillator()
            const g = this.ctx.createGain()
            const t0 = now + pt.delay
            osc.type = pt.type
            osc.frequency.setValueAtTime(freq * pt.mult, t0)
            osc.frequency.exponentialRampToValueAtTime(freq * pt.mult * 1.004, t0 + pt.dur)
            g.gain.setValueAtTime(0.0001, t0)
            g.gain.linearRampToValueAtTime(pt.peak, t0 + 0.022)
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + pt.dur)
            osc.connect(g)
            g.connect(dest)
            osc.start(t0)
            osc.stop(t0 + pt.dur + 0.06)
        }
    }

    // Rising magnetic harmonic swell for DRIFT Monolith Gravitational Reassembly
    reassembleSwell(duration = 2.45) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const pairs = [
            [110, 261.63, 'triangle', 0.14],
            [164.81, 392.0, 'sine', 0.11],
            [220, 523.25, 'sine', 0.075]
        ]
        for (const [f0, f1, type, peak] of pairs) {
            const osc = this.ctx.createOscillator()
            const g = this.ctx.createGain()
            osc.type = type
            osc.frequency.setValueAtTime(f0, now)
            osc.frequency.exponentialRampToValueAtTime(f1, now + duration * 0.92)
            g.gain.setValueAtTime(0.0001, now)
            g.gain.linearRampToValueAtTime(peak, now + duration * 0.85)
            g.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.35)
            osc.connect(g)
            g.connect(this.master)
            osc.start(now)
            osc.stop(now + duration + 0.4)
        }
        setTimeout(() => {
            this.chime(523.25, 0.95, 0.12)
            this.chime(783.99, 1.1, 0.09)
        }, Math.round(duration * 880))
    }

    // Dramatic periapsis exit release for Singularity Slingshot Overdrive
    slingshotBurst(intensity = 1) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const s = Math.max(0.5, Math.min(1.3, intensity))

        const sub = this.ctx.createOscillator()
        const sg = this.ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(52, now)
        sub.frequency.exponentialRampToValueAtTime(196 * s, now + 0.48)
        sg.gain.setValueAtTime(0.0001, now)
        sg.gain.linearRampToValueAtTime(0.28, now + 0.04)
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.72)
        sub.connect(sg)
        sg.connect(this.master)
        sub.start(now)
        sub.stop(now + 0.76)

        ;[392.0, 587.33, 783.99, 1174.66].forEach((f, i) => {
            setTimeout(() => this.chime(f, 1.05, 0.11), i * 55)
        })
    }

    // Sector-wide Prism Observatory Resonance Overdrive awakening chord
    overdriveAwaken() {
        if (!this.enabled || !this.ctx || !this.master) return
        const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
        notes.forEach((f, i) => {
            setTimeout(() => this.chime(f, 1.45, 0.11), i * 75)
        })
    }

    // Fractured monolith interior passage surge
    monolithPassage(pan = 0) {
        if (!this.enabled || !this.ctx || !this.master) return
        this.nearMiss(pan, 1.15)
        this.harpChord(523.25, pan, true)
    }

    // Daily Route gate clear harmonic progression
    gatePass(gateIdx = 0, isFinish = false) {
        if (!this.enabled || !this.ctx || !this.master) return
        const freq = FLOW_SCALE[Math.max(0, Math.min(FLOW_SCALE.length - 1, gateIdx | 0))]
        this.chime(freq, 0.72, 0.14)
        if (isFinish) {
            setTimeout(() => this.chime(freq * 1.25, 0.9, 0.12), 75)
            setTimeout(() => this.chime(freq * 1.5, 1.15, 0.13), 155)
        }
    }

    // Distant live Shared Sky Signal Forge global resonance chime
    forgeGlobalEcho(chordId = 'lydian') {
        this.forgeSculptureBloom(chordId, 0.78)
    }

    // Bespoke multi-voice harmonic bloom for Signal Forge Generative Signature Composer
    forgeSculptureBloom(chordId = 'lydian', intensity = 1.0) {
        if (!this.enabled || !this.ctx || !this.master) return
        const chords = {
            lydian: [261.63, 329.63, 369.99, 392.0, 493.88, 587.33, 659.25], // C Lydian
            dorian: [293.66, 349.23, 440.0, 493.88, 523.25, 659.25, 880.0],  // D Dorian
            aeolian: [220.0, 261.63, 329.63, 392.0, 493.88, 587.33, 659.25]  // A Aeolian
        }
        const notes = chords[chordId] || chords.lydian
        const now = this.ctx.currentTime
        const scale = Math.max(0.4, Math.min(1.2, intensity))

        // Warm kiln resonant sub-bloom
        const sub = this.ctx.createOscillator()
        const sg = this.ctx.createGain()
        sub.type = 'triangle'
        sub.frequency.setValueAtTime(notes[0] * 0.5, now)
        sub.frequency.exponentialRampToValueAtTime(notes[0], now + 0.75)
        sg.gain.setValueAtTime(0.0001, now)
        sg.gain.linearRampToValueAtTime(0.16 * scale, now + 0.08)
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.8)
        sub.connect(sg)
        sg.connect(this.master)
        sub.start(now)
        sub.stop(now + 1.85)

        notes.forEach((freq, i) => {
            const t0 = now + i * 0.075
            const osc = this.ctx.createOscillator()
            const g = this.ctx.createGain()
            osc.type = i % 2 === 0 ? 'sine' : 'triangle'
            osc.frequency.setValueAtTime(freq, t0)
            osc.frequency.exponentialRampToValueAtTime(freq * 1.006, t0 + 1.65)
            g.gain.setValueAtTime(0.0001, t0)
            g.gain.linearRampToValueAtTime((i < 3 ? 0.11 : 0.085) * scale, t0 + 0.03)
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.65)
            osc.connect(g)
            g.connect(this.master)
            osc.start(t0)
            osc.stop(t0 + 1.7)
        })
    }

    // Crisp precision harmonic discharge for Sentinel Kinetic Arena rings & pure-flight disarms
    kineticPulse(overdrive = false) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const freqs = overdrive ? [587.33, 880.0, 1174.66] : [493.88, 739.99]
        freqs.forEach((f, i) => {
            const osc = this.ctx.createOscillator()
            const g = this.ctx.createGain()
            const t0 = now + i * 0.045
            osc.type = i === 0 ? 'triangle' : 'sine'
            osc.frequency.setValueAtTime(f, t0)
            osc.frequency.exponentialRampToValueAtTime(f * 1.25, t0 + 0.36)
            g.gain.setValueAtTime(0.0001, t0)
            g.gain.linearRampToValueAtTime(0.12, t0 + 0.015)
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42)
            osc.connect(g)
            g.connect(this.master)
            osc.start(t0)
            osc.stop(t0 + 0.45)
        })
    }

    // Resonant ceramic bell chime for The Porcelain Expanse Resonance Arches
    porcelainBell(stepIdx = 0, isAwakeningComplete = false) {
        if (!this.enabled || !this.ctx || !this.master) return
        const roots = [392.0, 493.88, 587.33] // G4, B4, D5 open sunlit triad
        const baseFreq = roots[Math.max(0, Math.min(roots.length - 1, stepIdx | 0))]
        const strikeBell = (freq, delay, gainScale = 1) => {
            const t0 = this.ctx.currentTime + delay
            const partials = [
                { mult: 1.0, peak: 0.14 * gainScale, dur: 2.6 },
                { mult: 2.756, peak: 0.045 * gainScale, dur: 1.55 },
                { mult: 4.07, peak: 0.025 * gainScale, dur: 1.1 }
            ]
            for (const p of partials) {
                const osc = this.ctx.createOscillator()
                const g = this.ctx.createGain()
                osc.type = 'sine'
                osc.frequency.setValueAtTime(freq * p.mult, t0)
                g.gain.setValueAtTime(0.0001, t0)
                g.gain.linearRampToValueAtTime(p.peak, t0 + 0.018)
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dur)
                osc.connect(g)
                g.connect(this.master)
                osc.start(t0)
                osc.stop(t0 + p.dur + 0.06)
            }
        }
        strikeBell(baseFreq, 0, 1.0)
        strikeBell(baseFreq * 1.5, 0.14, 0.65)
        if (isAwakeningComplete) {
            ;[392.0, 493.88, 587.33, 739.99, 783.99, 987.77, 1174.66].forEach((f, idx) => {
                strikeBell(f, 0.22 + idx * 0.12, 0.72)
            })
        }
    }

    // Gentle buoyant ascending thermal whisper inside Porcelain arches
    porcelainThermal() {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(293.66, now)
        osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.85)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.065, now + 0.14)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.92)
        osc.connect(g)
        g.connect(this.master)
        osc.start(now)
        osc.stop(now + 0.98)
    }

    // Resonant liquid-drop + muted taiko brush overtone while skimming The Ink Sea
    inkSkim(intensity = 0.8) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const s = Math.max(0.3, Math.min(1.2, intensity))

        // Liquid-drop pitched blip
        const drop = this.ctx.createOscillator()
        const dg = this.ctx.createGain()
        drop.type = 'sine'
        drop.frequency.setValueAtTime(330 + s * 140, now)
        drop.frequency.exponentialRampToValueAtTime(587.33 + s * 120, now + 0.16)
        dg.gain.setValueAtTime(0.0001, now)
        dg.gain.linearRampToValueAtTime(0.075 * s, now + 0.015)
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
        drop.connect(dg)
        dg.connect(this.master)
        drop.start(now)
        drop.stop(now + 0.26)

        // Subtle warm taiko resonance beneath
        const drum = this.ctx.createOscillator()
        const tg = this.ctx.createGain()
        drum.type = 'triangle'
        drum.frequency.setValueAtTime(98, now)
        drum.frequency.exponentialRampToValueAtTime(54, now + 0.28)
        tg.gain.setValueAtTime(0.0001, now)
        tg.gain.linearRampToValueAtTime(0.11 * s, now + 0.012)
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
        drum.connect(tg)
        tg.connect(this.master)
        drum.start(now)
        drum.stop(now + 0.36)
    }

    // Deep taiko pulse + bowed cello harmonic resolution for The Ink Sea Calligraphic Seals
    inkGate(stepIdx = 0, isFinal = false) {
        if (!this.enabled || !this.ctx || !this.master) return
        const now = this.ctx.currentTime
        const roots = [146.83, 196.0, 220.0] // D3, G3, A3
        const root = roots[Math.max(0, Math.min(roots.length - 1, stepIdx | 0))]

        // Deep ceremonial taiko thrum
        const taiko = this.ctx.createOscillator()
        const tg = this.ctx.createGain()
        taiko.type = 'sine'
        taiko.frequency.setValueAtTime(112, now)
        taiko.frequency.exponentialRampToValueAtTime(46, now + 0.65)
        tg.gain.setValueAtTime(0.0001, now)
        tg.gain.linearRampToValueAtTime(0.28, now + 0.016)
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.78)
        taiko.connect(tg)
        tg.connect(this.master)
        taiko.start(now)
        taiko.stop(now + 0.82)

        // Bowed low-cello fifth & liquid overtone chime
        const voices = [
            { freq: root, type: 'sawtooth', peak: 0.085, dur: 2.1, delay: 0.04 },
            { freq: root * 1.5, type: 'triangle', peak: 0.095, dur: 1.9, delay: 0.09 },
            { freq: root * 3.0, type: 'sine', peak: 0.08, dur: 1.45, delay: 0.14 }
        ]
        for (const v of voices) {
            const osc = this.ctx.createOscillator()
            const flt = this.ctx.createBiquadFilter()
            const g = this.ctx.createGain()
            const t0 = now + v.delay
            osc.type = v.type
            osc.frequency.setValueAtTime(v.freq, t0)
            flt.type = 'lowpass'
            flt.frequency.setValueAtTime(920, t0)
            g.gain.setValueAtTime(0.0001, t0)
            g.gain.linearRampToValueAtTime(v.peak, t0 + 0.08)
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + v.dur)
            osc.connect(flt)
            flt.connect(g)
            g.connect(this.master)
            osc.start(t0)
            osc.stop(t0 + v.dur + 0.08)
        }

        if (isFinal) {
            ;[293.66, 392.0, 440.0, 587.33, 739.99, 880.0].forEach((f, idx) => {
                setTimeout(() => this.chime(f, 1.35, 0.095), 180 + idx * 105)
            })
        }
    }

    // Tap master gain cleanly into a MediaStream for Tier-2 video clip recording
    getCaptureStream() {
        if (!this.enabled) return null
        if (!this.ctx) this.init()
        if (!this.ctx || !this.master || typeof this.ctx.createMediaStreamDestination !== 'function') return null
        if (!this.mediaDest) {
            this.mediaDest = this.ctx.createMediaStreamDestination()
            this.master.connect(this.mediaDest)
        }
        return this.mediaDest.stream
    }
}

// Tree-shakeable tactile physics impact audio installer (imported solely by DRIFT MONOLITH / lazy physics chunk; +0 bytes in orbit.js)
export function attachPhysicsAudio(audio) {
    if (!audio || audio._physicsAudioAttached) return audio
    audio._physicsAudioAttached = true

    const pannedDest = pan => {
        const ctx = audio.ctx
        if (typeof ctx.createStereoPanner === 'function') {
            const p = ctx.createStereoPanner()
            p.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, pan * 0.78)), ctx.currentTime)
            p.connect(audio.master)
            return p
        }
        return audio.master
    }

    const tone = (dest, type, f0, f1, peak, dur, attack = 0.005) => {
        const ctx = audio.ctx
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = type
        osc.frequency.setValueAtTime(f0, now)
        if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, now + dur)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(peak, now + attack)
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
        osc.connect(g)
        g.connect(dest)
        osc.start(now)
        osc.stop(now + dur + 0.03)
    }

    audio.ceramicClink = (intensity = 0.7, pan = 0) => {
        if (!audio.enabled || !audio.ctx || !audio.master) return
        const s = Math.max(0.18, Math.min(1.2, intensity))
        const dest = pannedDest(pan)
        const base = 1120 + Math.random() * 580
        tone(dest, 'sine', base, base * 0.985, 0.105 * s, 0.28, 0.004)
        tone(dest, 'sine', base * 2.38, base * 2.34, 0.048 * s, 0.16, 0.004)
    }

    audio.brassChime = (intensity = 0.7, pan = 0) => {
        if (!audio.enabled || !audio.ctx || !audio.master) return
        const s = Math.max(0.18, Math.min(1.2, intensity))
        const dest = pannedDest(pan)
        const base = 540 + Math.random() * 240
        tone(dest, 'triangle', base, base, 0.09 * s, 0.62, 0.006)
        tone(dest, 'sine', base * 2.0, base * 2.0, 0.052 * s, 0.48, 0.006)
        tone(dest, 'sine', base * 2.76, base * 2.76, 0.032 * s, 0.34, 0.006)
    }

    audio.asteroidThud = (intensity = 0.7, pan = 0) => {
        if (!audio.enabled || !audio.ctx || !audio.master) return
        const s = Math.max(0.2, Math.min(1.25, intensity))
        const dest = pannedDest(pan)
        tone(dest, 'sine', 128 + s * 28, 42, 0.2 * s, 0.28, 0.008)
        tone(dest, 'triangle', 340 + Math.random() * 110, 118, 0.08 * s, 0.14, 0.004)
    }

    return audio
}
