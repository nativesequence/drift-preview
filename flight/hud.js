// Diegetic 3D screen-space HUD for Things Unimagined · DRIFT.
// Projects the selected station/landmark (on-screen diamond or clamped off-screen directional chevron)
// and active Meridian lock targets (animated 4-corner lock bracket) onto a lightweight body-level layer
// that automatically hides cleanly under html.tu-window inside the homepage live portal.
export class SpatialHud {
    constructor(T, { enableLockBracket = false, onLockAcquire = null } = {}) {
        this.T = T
        this.enableLockBracket = enableLockBracket
        this.onLockAcquire = onLockAcquire || (() => {})
        this.lastLockKey = null
        this.lastPingMs = 0
        this._proj = new T.Vector3()
        this._toTarget = new T.Vector3()
        this._camFwd = new T.Vector3()
        this._camRight = new T.Vector3()
        this._camUp = new T.Vector3()

        // Create root overlay directly under <body> so html.tu-window hides it automatically
        const root = document.createElement('div')
        root.id = 'hud3d'
        root.setAttribute('aria-hidden', 'true')

        const wp = document.createElement('div')
        wp.className = 'hud-waypoint'
        wp.innerHTML =
            '<span class="wp-diamond"></span>' +
            '<span class="wp-arrow"></span>' +
            '<span class="wp-meta"><b class="wp-dist"></b></span>'
        root.append(wp)

        let lockEl = null
        let lockTag = null
        let lockDist = null
        if (enableLockBracket) {
            lockEl = document.createElement('div')
            lockEl.className = 'hud-lock'
            lockEl.innerHTML =
                '<i class="lk tl"></i><i class="lk tr"></i><i class="lk bl"></i><i class="lk br"></i>' +
                '<span class="lk-label"><b class="lk-tag">LOCK</b> <em class="lk-dist"></em></span>'
            root.append(lockEl)
            lockTag = lockEl.querySelector('.lk-tag')
            lockDist = lockEl.querySelector('.lk-dist')
        }

        document.body.append(root)
        this.root = root
        this.wpEl = wp
        this.wpDist = wp.querySelector('.wp-dist')
        this.wpArrow = wp.querySelector('.wp-arrow')
        this.lockEl = lockEl
        this.lockTag = lockTag
        this.lockDist = lockDist
        this.reticleEl = document.getElementById('reticle')
    }

    update({
        camera,
        waypointPos = null,
        waypointDist = 0,
        waypointAccent = '#c7da58',
        lockTarget = null,
        pilotPos = null,
        driftActive = false,
        driftCharge = 0,
        snapFlash = 0,
        hidden = false,
        nowMs = 0
    }) {
        if (hidden) {
            this.root.style.display = 'none'
            return
        }
        this.root.style.display = ''
        camera.updateMatrixWorld()

        const w = innerWidth
        const h = innerHeight
        const compact = w < 600
        const padX = compact ? 34 : 48
        const padTop = Math.min(h * 0.38, compact ? 206 : 235)
        const padBot = Math.min(h * 0.32, compact ? 156 : 128)

        // 1. Selected station / landmark waypoint + off-screen directional chevron
        if (waypointPos && waypointDist > 22) {
            this._proj.copy(waypointPos).project(camera)
            const inFront = this._proj.z < 1.0
            let sx = (this._proj.x * 0.5 + 0.5) * w
            let sy = (-this._proj.y * 0.5 + 0.5) * h
            const onScreen = inFront && sx >= padX && sx <= w - padX && sy >= padTop && sy <= h - padBot

            this.wpEl.style.display = ''
            this.wpEl.style.setProperty('--wp-accent', waypointAccent || '#c7da58')
            this.wpDist.textContent = `${Math.round(waypointDist)}m`

            if (onScreen) {
                this.wpEl.classList.remove('offscreen')
                this.wpEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
            } else {
                // Compute true camera-space direction so targets behind the camera still point accurately
                this._toTarget.copy(waypointPos).sub(camera.position).normalize()
                this._camRight.set(1, 0, 0).applyQuaternion(camera.quaternion)
                this._camUp.set(0, 1, 0).applyQuaternion(camera.quaternion)
                let dx = this._toTarget.dot(this._camRight)
                let dy = -this._toTarget.dot(this._camUp)
                if (Math.abs(dx) + Math.abs(dy) < 1e-5) dy = 1
                const len = Math.hypot(dx, dy)
                dx /= len
                dy /= len

                // Clamp onto safe viewport inset rectangle
                const cx = w * 0.5
                const cy = (padTop + (h - padBot)) * 0.5
                const rx = Math.max(40, w * 0.5 - padX)
                const ry = Math.max(40, (h - padTop - padBot) * 0.5)
                const tx = Math.abs(dx) > 1e-4 ? rx / Math.abs(dx) : 1e9
                const ty = Math.abs(dy) > 1e-4 ? ry / Math.abs(dy) : 1e9
                const t = Math.min(tx, ty)
                const ex = cx + dx * t
                const ey = cy + dy * t
                const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI

                this.wpEl.classList.add('offscreen')
                this.wpEl.style.transform = `translate3d(${ex.toFixed(1)}px, ${ey.toFixed(1)}px, 0)`
                this.wpArrow.style.transform = `rotate(${(angleDeg + 90).toFixed(1)}deg)`
            }
        } else {
            this.wpEl.style.display = 'none'
        }

        // 2. Meridian active 3D lock-on target bracket
        if (this.enableLockBracket && this.lockEl) {
            let shown = false
            if (lockTarget && lockTarget.pos) {
                this._proj.copy(lockTarget.pos).project(camera)
                const sx = (this._proj.x * 0.5 + 0.5) * w
                const sy = (-this._proj.y * 0.5 + 0.5) * h
                if (this._proj.z > -1 && this._proj.z < 1 && sx > 58 && sx < w - 58 && sy > padTop && sy < h - padBot) {
                    shown = true
                    // One range readout when the lock and route converge.
                    if (waypointPos && waypointDist > 22 && lockTarget.pos.distanceTo(waypointPos) < 24) {
                        this.wpEl.style.display = 'none'
                    }
                    const d = pilotPos ? Math.round(lockTarget.pos.distanceTo(pilotPos)) : 0
                    const key = `${lockTarget.kind}:${lockTarget.id ?? lockTarget.obj?.ch ?? Math.round(lockTarget.pos.x)}`
                    const kindLabel =
                        lockTarget.kind === 'sovereign' ? 'SOVEREIGN' :
                        lockTarget.kind === 'drone' ? 'DRONE' :
                        lockTarget.kind === 'core' ? 'CORE' :
                        lockTarget.kind === 'mirror' ? 'MIRROR' : 'MONOLITH'

                    if (key !== this.lastLockKey) {
                        this.lastLockKey = key
                        this.lockEl.classList.remove('pulse')
                        void this.lockEl.offsetWidth
                        this.lockEl.classList.add('pulse')
                        if (nowMs - this.lastPingMs > 280) {
                            this.lastPingMs = nowMs
                            this.onLockAcquire(lockTarget)
                        }
                    }

                    this.lockEl.style.display = ''
                    this.lockEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
                    this.lockTag.textContent = kindLabel
                    this.lockDist.textContent = d > 0 ? `${d}m` : ''
                }
            }
            if (!shown) {
                this.lockEl.style.display = 'none'
                this.lastLockKey = null
            }
        }

        // 3. Subtle reticle feedback for decoupled drift & snap-out boost
        if (this.reticleEl) {
            this.reticleEl.classList.toggle('drifting', Boolean(driftActive))
            this.reticleEl.classList.toggle('snapping', snapFlash > 0.18)
            const scale = 1 + (driftActive ? 0.16 + driftCharge * 0.18 : 0) + snapFlash * 0.22
            this.reticleEl.style.setProperty('--reticle-scale', scale.toFixed(3))
        }
    }
}
