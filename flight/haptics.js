// Guarded mobile micro-haptics & persisted steering sensitivity preferences.
// Shared seamlessly across Orbital Atlas (/orbit/) and DRIFT MONOLITH (/exhibitions/drift/).
const HAPTICS_KEY = 'tu-drift-haptics-v1'
const SENS_KEY = 'tu-drift-sensitivity-v1'

export const SENSITIVITY_PRESETS = [
    { id: 'low', label: 'Low', mult: 0.72 },
    { id: 'standard', label: 'Standard', mult: 1.0 },
    { id: 'responsive', label: 'Responsive', mult: 1.38 }
]

export class FlightPreferences {
    constructor() {
        this.hapticsEnabled = true
        this.sensitivityId = 'standard'
        this._lastVibMs = 0
        this._systemReduced = false
        this._motionOverride = null
        this._reducedMotionListeners = []
        try {
            const motion = localStorage.getItem('tu-drift-motion')
            if (motion === '1' || motion === '0') this._motionOverride = motion === '1'
            const savedHap = localStorage.getItem(HAPTICS_KEY)
            if (savedHap === '0' || savedHap === 'false') this.hapticsEnabled = false
            const savedSens = localStorage.getItem(SENS_KEY)
            if (SENSITIVITY_PRESETS.some(p => p.id === savedSens)) this.sensitivityId = savedSens
        } catch {}
        try {
            if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
                const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
                this._systemReduced = Boolean(mq.matches)
                const onChange = e => {
                    this._systemReduced = Boolean(e.matches)
                    if (this._motionOverride === null) this.notifyMotion()
                }
                if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onChange)
                else if (typeof mq.addListener === 'function') mq.addListener(onChange)
            }
        } catch {}
    }

    get reducedMotion() {
        return this._motionOverride ?? this._systemReduced
    }

    get motionMode() {
        return this._motionOverride === null ? 'system' : this._motionOverride ? 'reduced' : 'full'
    }

    setMotion(mode, save = true) {
        this._motionOverride = mode === 'system' ? null : mode === 'reduced'
        if (save) {
            try {
                if (this._motionOverride === null) localStorage.removeItem('tu-drift-motion')
                else localStorage.setItem('tu-drift-motion', this._motionOverride ? '1' : '0')
            } catch {}
        }
        this.notifyMotion()
    }

    notifyMotion() {
        for (const fn of this._reducedMotionListeners) {
            try { fn(this.reducedMotion) } catch {}
        }
    }

    onReducedMotionChange(fn) {
        if (typeof fn === 'function') this._reducedMotionListeners.push(fn)
    }

    get hapticsSupported() {
        return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
    }

    get sensitivityPreset() {
        return SENSITIVITY_PRESETS.find(p => p.id === this.sensitivityId) || SENSITIVITY_PRESETS[1]
    }

    get sensitivityMult() {
        return this.sensitivityPreset.mult
    }

    setSensitivity(id) {
        const preset = SENSITIVITY_PRESETS.find(p => p.id === id)
        if (!preset) return this.sensitivityPreset
        this.sensitivityId = preset.id
        try { localStorage.setItem(SENS_KEY, preset.id) } catch {}
        return preset
    }

    setHapticsEnabled(on) {
        this.hapticsEnabled = Boolean(on)
        try { localStorage.setItem(HAPTICS_KEY, this.hapticsEnabled ? '1' : '0') } catch {}
        if (this.hapticsEnabled) this.pulse(10)
        return this.hapticsEnabled
    }

    toggleHaptics() {
        return this.setHapticsEnabled(!this.hapticsEnabled)
    }

    pulse(pattern) {
        if (!this.hapticsEnabled || !this.hapticsSupported) return
        const now = performance.now()
        if (now - this._lastVibMs < 45) return
        this._lastVibMs = now
        try { navigator.vibrate(pattern) } catch {}
    }

    driftSnap() { this.pulse([16, 20, 28]) }
    nearMiss() { this.pulse(14) }
    slingshot() { this.pulse([20, 22, 36, 20, 50]) }
    harpPluck() { this.pulse(12) }
    monolithShatter() { this.pulse([22, 18, 30]) }
    reassemble() { this.pulse([12, 24, 18, 24, 34]) }
    slipstream() { this.pulse([14, 18, 22]) }
    overdrive() { this.pulse([24, 28, 32, 28, 48]) }
    cameraSwitch() { this.pulse(8) }
}
