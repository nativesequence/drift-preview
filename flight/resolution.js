// Adjust only framebuffer density. Geometry, physics and CSS coordinates stay fixed.
// Discard pauses and compilation stalls. Quality recovers more slowly than it drops.
export class FlightResolution {
    constructor(renderer, maxRatio) {
        this.renderer = renderer
        this.max = maxRatio
        this.min = Math.min(0.8, maxRatio)
        this.mode = 'auto'
        this.frames = this.elapsed = this.fast = 0
        try { this.mode = localStorage.getItem('tu-drift-detail') || 'auto' } catch {}
        this.setMode(this.mode, false)
    }

    setMode(mode, persist = true) {
        this.mode = ['auto', 'full', 'economy'].includes(mode) ? mode : 'auto'
        if (persist) {
            try { localStorage.setItem('tu-drift-detail', this.mode) } catch {}
        }
        this.frames = this.elapsed = this.fast = 0
        this.setRatio(this.mode === 'economy' ? Math.min(1, this.max) : this.max)
    }

    setRatio(ratio) {
        const next = Math.max(this.min, Math.min(this.max, ratio))
        if (this.ratio === next) return
        this.ratio = next
        this.renderer.setPixelRatio(next)
    }

    sample(interval, suspended) {
        if (this.mode !== 'auto') return
        if (suspended || interval <= 0 || interval > 250) {
            this.elapsed = this.frames = this.fast = 0
            return
        }
        this.elapsed += interval
        if (++this.frames < 48) return
        const mean = this.elapsed / this.frames
        this.frames = this.elapsed = 0
        this.fast = mean < 18 ? this.fast + 1 : 0
        if (mean > 33) this.setRatio(this.ratio - 0.2)
        else if (this.fast >= 5) {
            this.setRatio(this.ratio + 0.1)
            this.fast = 0
        }
    }
}
