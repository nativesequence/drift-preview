// Ultra-lean lazy bridge for Hybrid "Kinematic Ship, Dynamic World" Rapier Physics.
// Keeps meridian.js cold bundle growth < 15 KB by deferring all Rapier worlds,
// colliders, joints, contact routing, and wake impulses into ./rapier-physics.js.
export class DriftPhysicsBridge {
    constructor({ isMobile = false, disabled = false } = {}) {
        this.isMobile = Boolean(isMobile)
        this.disabled = Boolean(disabled)
        this.maxDynamicBodies = this.isMobile ? 64 : 110
        this.backend = 'fallback'
        this.bootState = this.disabled ? 'disabled' : 'idle'
        this.bootScheduled = false
        this._rt = null
        this._systems = null
        this._activeRegion = 'meridian'
    }

    isRapier() {
        return this.backend === 'rapier' && this._rt !== null
    }

    get debug() {
        return this._rt ? this._rt.debug : null
    }

    setSystems(systems) {
        this._systems = systems
        if (this._rt && systems) {
            this._rt.bindAllSystems(systems)
            this._rt.setActiveRegion(this._activeRegion)
            if (systems.pilot) this._rt.syncShipImmediate(this._activeRegion, systems.pilot.position, systems.pilot.quaternion)
        }
    }

    scheduleBoot() {
        if (this.bootScheduled || this.disabled) return
        this.bootScheduled = true
        this.bootState = 'loading'
        const run = () => { this._bootAsync() }
        if (typeof queueMicrotask === 'function') queueMicrotask(run)
        else setTimeout(run, 0)
    }

    async _bootAsync() {
        if (this.disabled) return
        try {
            // The optional file export carries its own inert module. Museum pages
            // keep their self-only CSP and lazy, cacheable Rapier request.
            const embedded = document.documentElement.dataset.portable === '1' && document.getElementById('drift-rapier')
            const chunkUrl = embedded
                ? URL.createObjectURL(new Blob([embedded.textContent], { type: 'text/javascript' }))
                : new URL('./rapier-physics.js', import.meta.url).href
            let mod
            try {
                mod = await import(/* @vite-ignore */ chunkUrl)
            } finally {
                if (embedded) URL.revokeObjectURL(chunkUrl)
            }
            const R = await mod.loadRapier()
            if (!R || typeof mod.createRapierRuntime !== 'function') throw new Error('Invalid Rapier chunk')
            const rt = mod.createRapierRuntime(R, { isMobile: this.isMobile })
            this._rt = rt
            if (this._systems) {
                rt.bindAllSystems(this._systems)
                rt.setActiveRegion(this._activeRegion)
                if (this._systems.pilot) {
                    rt.syncShipImmediate(this._activeRegion, this._systems.pilot.position, this._systems.pilot.quaternion)
                }
            }
            this.backend = 'rapier'
            this.bootState = 'ready'
        } catch {
            this.backend = 'fallback'
            this.bootState = 'failed'
        }
    }

    setActiveRegion(region) {
        this._activeRegion = region
        if (this._rt) this._rt.setActiveRegion(region)
    }

    syncShipImmediate(region, pos, quat) {
        if (this._rt) this._rt.syncShipImmediate(region || this._activeRegion, pos, quat)
    }

    step(dt, region, opts) {
        this._activeRegion = region
        if (!this._rt) return false
        return this._rt.step(dt, region, opts)
    }

    getTelemetry() {
        if (this._rt) return this._rt.getTelemetry()
        return {
            backend: this.backend,
            bootState: this.bootState,
            stepAvgMs: 0,
            stepLastMs: 0,
            stepSamples: 0,
            maxDynamicBodies: this.maxDynamicBodies,
            bodies: { meridian: 0, porcelain: 0, ink: 0, active: 0 }
        }
    }
}
