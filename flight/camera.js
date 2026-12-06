// Shared multi-mode dynamic camera for Things Unimagined · DRIFT.
// Supports Cinematic Chase, Tight Follow, Cockpit / First-Person, and Photo Orbit inspection,
// while honoring html.tu-window homepage embed mode cleanly.
export const CAMERA_MODES = [
    { id: 'chase', label: 'Cinematic Chase', shortLabel: 'CHASE' },
    { id: 'tight', label: 'Tight Follow', shortLabel: 'TIGHT' },
    { id: 'cockpit', label: 'Cockpit View', shortLabel: 'COCKPIT' },
    { id: 'photo', label: 'Photo Orbit', shortLabel: 'PHOTO' }
]

export class ChaseCamera {
    constructor(T, camera, config = {}) {
        this.T = T
        this.camera = camera
        this.baseFov = config.baseFov ?? 56
        this.maxFovBoost = config.maxFovBoost ?? 18
        this.refWarpSpeed = config.refWarpSpeed ?? 88
        this.chasePortrait = config.chasePortrait ?? 12.8
        this.chaseLandscape = config.chaseLandscape ?? 8.6
        this.heightActive = config.heightActive ?? 3.1
        this.heightIdle = config.heightIdle ?? 3.85
        this.idleSideOffset = config.idleSideOffset ?? 0.72
        this.lookY = config.lookY ?? 1.05
        this.lookAhead = config.lookAhead ?? -7.8
        this.followRate = config.followRate ?? 5.4

        this.mode = 'chase'
        this.initialized = false
        this.shake = 0
        this.swayX = 0

        // Photo Orbit & DRIFT Director inspection state
        this.orbitYaw = 0.55
        this.orbitPitch = 0.24
        this.orbitDist = 11.5
        this.directorMode = false
        this._directorTime = 0
        this.reducedMotion = Boolean(config.reducedMotion)

        this._offset = new T.Vector3()
        this._look = new T.Vector3()
        this._photoPos = new T.Vector3()
        this._applyDomClasses()
    }

    setReducedMotion(on) {
        this.reducedMotion = Boolean(on)
        if (this.reducedMotion) this.shake = Math.min(this.shake, 0.2)
        return this.reducedMotion
    }

    setDirectorMode(on) {
        this.directorMode = Boolean(on)
        return this.directorMode
    }

    get modeInfo() {
        return CAMERA_MODES.find(m => m.id === this.mode) || CAMERA_MODES[0]
    }

    isPhotoMode() {
        return this.mode === 'photo'
    }

    isCockpitMode() {
        return this.mode === 'cockpit'
    }

    setMode(id) {
        const found = CAMERA_MODES.find(m => m.id === id)
        if (!found) return this.modeInfo
        this.mode = found.id
        if (this.mode === 'photo') {
            this.orbitYaw = 0.62
            this.orbitPitch = 0.22
            this.orbitDist = innerWidth < innerHeight ? 14.5 : 11.2
        }
        this._applyDomClasses()
        return found
    }

    cycleMode() {
        const idx = CAMERA_MODES.findIndex(m => m.id === this.mode)
        const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length]
        return this.setMode(next.id)
    }

    orbitBy(dx, dy) {
        if (this.mode !== 'photo') return
        this.orbitYaw -= dx
        this.orbitPitch = this.T.MathUtils.clamp(this.orbitPitch + dy, -1.18, 1.18)
    }

    zoomBy(delta) {
        if (this.mode !== 'photo') return
        this.orbitDist = this.T.MathUtils.clamp(this.orbitDist + delta, 6.2, 28)
    }

    _applyDomClasses() {
        if (typeof document === 'undefined' || !document.body) return
        document.body.classList.toggle('cam-cockpit', this.mode === 'cockpit')
        document.body.classList.toggle('cam-photo', this.mode === 'photo')
    }

    addShake(amount, cap = 2.6) {
        if (this.reducedMotion) {
            this.shake = Math.min(0.22, this.shake + amount * 0.1)
            return
        }
        this.shake = Math.min(cap, this.shake + amount)
    }

    update(dt, pilot, {
        craft = null,
        active = true,
        speed = 0,
        driftActive = false,
        driftCharge = 0,
        lateralSpeed = 0,
        snapFlash = 0,
        transitBoostFov = 0,
        tidalPull = 0,
        photoSteerX = 0,
        photoSteerY = 0
    } = {}) {
        const T = this.T
        const cam = this.camera
        const rm = this.reducedMotion

        // Always keep homepage #home-orbit window preview in clean Cinematic Chase
        if (typeof document !== 'undefined' && document.documentElement.classList.contains('tu-window') && this.mode !== 'chase') {
            this.setMode('chase')
        }

        if (craft) {
            craft.visible = this.mode !== 'cockpit'
        }

        const velNorm = Math.min(1.65, speed / Math.max(1, this.refWarpSpeed))
        if (this.directorMode) this._directorTime += dt

        // Mode 4: Photo Orbit (pauses flight velocity in caller; orbits vessel smoothly for framing)
        if (this.mode === 'photo') {
            this.orbitYaw -= photoSteerX * dt * 1.45
            this.orbitPitch = T.MathUtils.clamp(this.orbitPitch + photoSteerY * dt * 1.1, -1.18, 1.18)
            // Gentle slow studio drift when hands are off (calm or disabled under reduced motion)
            if (!rm && Math.abs(photoSteerX) < 0.01 && Math.abs(photoSteerY) < 0.01) {
                this.orbitYaw += dt * (this.directorMode ? 0.34 : 0.14)
            }
            const dirAmp = rm ? 0.25 : 1.0
            const directorPitchOff = this.directorMode ? Math.sin(this._directorTime * 0.55) * 0.14 * dirAmp : 0
            const directorDistScale = this.directorMode ? 1 + Math.sin(this._directorTime * 0.42) * 0.14 * dirAmp : 1
            const effPitch = T.MathUtils.clamp(this.orbitPitch + directorPitchOff, -1.18, 1.18)
            const effDist = this.orbitDist * directorDistScale
            const targetFov = Math.max(40, this.baseFov - (this.directorMode ? 10 : 6))
            if (Math.abs(cam.fov - targetFov) > 0.04) {
                cam.fov = T.MathUtils.damp(cam.fov, targetFov, 5.0, dt)
                cam.updateProjectionMatrix()
            }
            const cosP = Math.cos(effPitch)
            this._photoPos.set(
                Math.sin(this.orbitYaw) * cosP * effDist,
                Math.sin(effPitch) * effDist + 0.85,
                Math.cos(this.orbitYaw) * cosP * effDist
            ).applyQuaternion(pilot.quaternion).add(pilot.position)
            cam.position.lerp(this._photoPos, 1 - Math.exp(-7.5 * dt))
            this._look.set(0, 0.35, -0.4).applyQuaternion(pilot.quaternion).add(pilot.position)
            cam.lookAt(this._look)
            return
        }

        const fovKickScale = rm ? 0.22 : 1.0

        // Mode 3: Cockpit / First-Person (clean forward view ahead of nose canopy, zero hull clipping)
        if (this.mode === 'cockpit') {
            const targetFov =
                this.baseFov + 8 +
                Math.min(this.maxFovBoost + 4, velNorm * (this.maxFovBoost * (rm ? 0.36 : 0.88))) +
                snapFlash * 8.5 * fovKickScale +
                tidalPull * 9.5 * fovKickScale +
                transitBoostFov * (rm ? 0.35 : 1.0)
            if (Math.abs(cam.fov - targetFov) > 0.04) {
                cam.fov = T.MathUtils.damp(cam.fov, targetFov, snapFlash > 0.2 ? 8.0 : 5.0, dt)
                cam.updateProjectionMatrix()
            }
            this._offset.set(0, 0.56, -1.75).applyQuaternion(pilot.quaternion).add(pilot.position)
            cam.position.copy(this._offset)
            if (this.shake > 0.01) {
                const sh = rm ? this.shake * 0.15 : this.shake * 0.35
                cam.position.x += (Math.random() - 0.5) * sh
                cam.position.y += (Math.random() - 0.5) * sh
                this.shake *= Math.exp(-7.5 * dt)
            } else {
                this.shake = 0
            }
            this._look.set(0, 0.45, -42).applyQuaternion(pilot.quaternion).add(pilot.position)
            cam.lookAt(this._look)
            return
        }

        // Modes 1 & 2: Cinematic Chase (default) & Tight Follow
        const isTight = this.mode === 'tight'
        const modeBaseFov = isTight ? this.baseFov + 5 : this.baseFov
        const targetFov =
            modeBaseFov +
            Math.min(this.maxFovBoost + 6, velNorm * (this.maxFovBoost * (rm ? 0.34 : 0.84))) +
            snapFlash * 7.8 * fovKickScale +
            (driftActive ? 2.8 * driftCharge * fovKickScale : 0) +
            tidalPull * 11.0 * fovKickScale +
            transitBoostFov * (rm ? 0.35 : 1.0)

        if (Math.abs(cam.fov - targetFov) > 0.04) {
            cam.fov = T.MathUtils.damp(cam.fov, targetFov, snapFlash > 0.2 ? 7.8 : 4.4, dt)
            cam.updateProjectionMatrix()
        }

        const swayMax = (isTight ? 1.55 : 2.4) * (rm ? 0.35 : 1.0)
        const desiredSway = driftActive
            ? T.MathUtils.clamp(-lateralSpeed / Math.max(18, this.refWarpSpeed * 0.35), -1, 1) * swayMax
            : 0
        this.swayX = T.MathUtils.damp(this.swayX, desiredSway, isTight ? 6.2 : 4.5, dt)

        const baseChase = innerWidth < innerHeight
            ? (isTight ? this.chasePortrait * 0.68 : this.chasePortrait)
            : (isTight ? this.chaseLandscape * 0.67 : this.chaseLandscape)
        const dirScale = rm ? 0.25 : 1.0
        const dirSweepX = this.directorMode ? Math.sin(this._directorTime * 0.52) * 3.2 * dirScale : 0
        const dirSweepY = this.directorMode ? Math.cos(this._directorTime * 0.38) * 0.95 * dirScale : 0
        const dirSweepZ = this.directorMode ? Math.sin(this._directorTime * 0.31) * 1.8 * dirScale : 0
        const chase = baseChase + (driftActive ? (isTight ? 0.72 : 1.15) : 0) - snapFlash * 0.85 * fovKickScale + tidalPull * 2.1 * fovKickScale + dirSweepZ
        const sideX = (active ? 0 : this.idleSideOffset) + this.swayX + dirSweepX
        const heightY = (isTight ? this.heightActive * 0.66 : (active ? this.heightActive : this.heightIdle)) + dirSweepY

        this._offset.set(sideX, heightY, chase).applyQuaternion(pilot.quaternion).add(pilot.position)
        if (!this.initialized) {
            cam.position.copy(this._offset)
            this.initialized = true
        } else {
            const rate = isTight ? this.followRate * 1.65 : this.followRate
            cam.position.lerp(this._offset, 1 - Math.exp(-rate * dt))
        }

        if (this.shake > 0.01) {
            const sh = rm ? this.shake * 0.2 : this.shake
            cam.position.x += (Math.random() - 0.5) * sh
            cam.position.y += (Math.random() - 0.5) * sh
            this.shake *= Math.exp(-7.2 * dt)
        } else {
            this.shake = 0
        }

        const lookY = isTight ? this.lookY * 0.78 : this.lookY
        const lookAhead = isTight ? this.lookAhead * 1.35 : this.lookAhead
        this._look.set(-this.swayX * 0.35, lookY, lookAhead).applyQuaternion(pilot.quaternion).add(pilot.position)
        cam.lookAt(this._look)
    }
}
