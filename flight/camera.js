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
        this.idleSideOffset = config.idleSideOffset ?? 0.72
        this.lookAhead = config.lookAhead ?? -7.8
        this.followRate = config.followRate ?? 8.5
        this._arm = new T.Vector3()

        this.mode = 'chase'
        this.initialized = false
        this.shake = 0
        this.swayX = 0

        // Photo Orbit & DRIFT Director inspection state
        this._orbit = new T.Vector3()
        this._orbitGoal = new T.Vector3()
        this._orbitVel = new T.Vector3()
        this._orbitHold = 0
        this.directorMode = false
        this._directorTime = 0
        this.reducedMotion = Boolean(config.reducedMotion)

        this._offset = new T.Vector3()
        this._look = new T.Vector3()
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
        // Never interpolate through the hull on the way out of cockpit or photo.
        if (this.mode === 'photo' || this.mode === 'cockpit') this.initialized = false
        this.mode = found.id
        if (this.mode === 'photo') {
            this._orbitGoal.set(0.62, 0.22, this.camera.aspect < 1 ? 18.5 : 11.2)
            this._orbit.copy(this._orbitGoal)
            this._orbitVel.set(0, 0, 0)
            this._orbitHold = 0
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
        this._orbitGoal.x -= dx
        this._orbitGoal.y = this.T.MathUtils.clamp(this._orbitGoal.y + dy, -1.18, 1.18)
        this._orbitHold = 4
    }

    zoomBy(delta) {
        if (this.mode !== 'photo') return
        this._orbitGoal.z = this.T.MathUtils.clamp(this._orbitGoal.z + delta, 6.2, 32)
        this._orbitHold = 4
    }

    // Critically damp the angular axes and dolly radius, never the resulting
    // world-space chord. Even a fast 180-degree orbit stays outside the hull.
    _settleOrbit(dt) {
        const goal = this._orbitGoal
        const pos = this._orbit
        const vel = this._orbitVel
        if (this.reducedMotion) {
            pos.copy(goal)
            vel.set(0, 0, 0)
            return
        }
        const rate = 30
        const decay = Math.exp(-rate * dt)
        for (let i = 0; i < 3; i++) {
            const error = pos.getComponent(i) - goal.getComponent(i)
            const change = (vel.getComponent(i) + rate * error) * dt
            pos.setComponent(i, goal.getComponent(i) + (error + change) * decay)
            vel.setComponent(i, (vel.getComponent(i) - rate * change) * decay)
        }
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
        floorY = -Infinity,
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
            craft.visible = this.mode !== 'cockpit' || !!craft.userData?.eye
            craft.userData?.setInterior?.(this.mode === 'cockpit')
        }

        const velNorm = Math.min(1.65, speed / Math.max(1, this.refWarpSpeed))
        if (this.directorMode) this._directorTime += dt

        // Mode 4: Photo Orbit (pauses flight velocity in caller; orbits vessel smoothly for framing)
        if (this.mode === 'photo') {
            this._orbitHold = Math.max(0, this._orbitHold - dt)
            if (Math.abs(photoSteerX) > 0.01 || Math.abs(photoSteerY) > 0.01) {
                this.orbitBy(photoSteerX * dt * 1.45, photoSteerY * dt * 1.1)
            } else if (!rm && !this._orbitHold) {
                this._orbitGoal.x += dt * (this.directorMode ? 0.34 : 0.14)
            }
            this._settleOrbit(dt)
            const dirAmp = rm ? 0.25 : 1.0
            const directorPitchOff = this.directorMode ? Math.sin(this._directorTime * 0.55) * 0.14 * dirAmp : 0
            const directorDistScale = this.directorMode ? 1 + Math.sin(this._directorTime * 0.42) * 0.14 * dirAmp : 1
            const effPitch = T.MathUtils.clamp(this._orbit.y + directorPitchOff, -1.18, 1.18)
            const effDist = this._orbit.z * directorDistScale
            const targetFov = Math.max(40, this.baseFov - (this.directorMode ? 10 : 6))
            if (Math.abs(cam.fov - targetFov) > 0.04) {
                cam.fov = T.MathUtils.damp(cam.fov, targetFov, 5.0, dt)
                cam.updateProjectionMatrix()
            }
            const cosP = Math.cos(effPitch)
            cam.position.set(
                Math.sin(this._orbit.x) * cosP * effDist,
                Math.sin(effPitch) * effDist + 0.85,
                Math.cos(this._orbit.x) * cosP * effDist
            ).applyQuaternion(pilot.quaternion).add(pilot.position)
            this._look.set(0, 0.35, -0.4).applyQuaternion(pilot.quaternion).add(pilot.position)
            cam.position.y = Math.max(floorY, cam.position.y)
            cam.lookAt(this._look)
            return
        }

        const fovKickScale = rm ? 0.22 : 1.0

        // Mode 3: Cockpit / First-Person. Follow the pilot seat through
        // hull bank and heave. Keep a clear forward fallback for bare rigs.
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
            const eye = craft?.userData?.eye
            if (eye) this._offset.copy(eye).applyQuaternion(craft.quaternion).add(craft.position)
            else this._offset.set(0, 0.56, -1.75)
            this._offset.applyQuaternion(pilot.quaternion).add(pilot.position)
            cam.position.copy(this._offset)
            if (this.shake > 0.01) {
                const sh = Math.min(eye ? .016 : Infinity, this.shake * (rm ? .15 : .35))
                cam.position.x += (Math.random() - 0.5) * sh
                cam.position.y += (Math.random() - 0.5) * sh
                this.shake *= Math.exp(-7.5 * dt)
            } else {
                this.shake = 0
            }
            if (eye && cam.position.y >= floorY) {
                cam.quaternion.copy(pilot.quaternion).multiply(craft.quaternion)
            } else {
                this._look.set(0, 0.45, -42).applyQuaternion(pilot.quaternion).add(pilot.position)
                cam.position.y = Math.max(floorY, cam.position.y)
                cam.lookAt(this._look)
                if (craft) craft.visible = false
            }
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

        // Solve for a 6.1 m wingspan at the wingtip plane. The default hull
        // occupies 27% of wide screens and up to 57% of a portrait viewport.
        const aspect = cam.aspect
        const width = T.MathUtils.clamp(0.432 / aspect, 0.27, 0.57)
        const halfView = Math.tan(modeBaseFov * Math.PI / 360)
        const armLength = 1.1 + 3.0 / (halfView * aspect * width)
        const baseChase = T.MathUtils.clamp(armLength, 10, 32) * (isTight ? 0.71 : 1)
        const dirScale = rm ? 0.25 : 1.0
        const dirSweepX = this.directorMode ? Math.sin(this._directorTime * 0.52) * 3.2 * dirScale : 0
        const dirSweepY = this.directorMode ? Math.cos(this._directorTime * 0.38) * 0.95 * dirScale : 0
        const dirSweepZ = this.directorMode ? Math.sin(this._directorTime * 0.31) * 1.8 * dirScale : 0
        const chase = baseChase + (driftActive ? (isTight ? 0.72 : 1.15) : 0) - snapFlash * 0.85 * fovKickScale + tidalPull * 2.1 * fovKickScale + dirSweepZ
        const sideX = (active ? 0 : this.idleSideOffset) + this.swayX + dirSweepX
        const slope = isTight ? 0.083 : T.MathUtils.clamp(0.12 + aspect * 0.032, 0.14, 0.175)
        const heightY = chase * Math.tan(Math.atan(0.375 * halfView) + Math.atan(slope)) + dirSweepY

        // Dampen the chase arm relative to the ship. Following its absolute
        // position instead would add up to 65 m of lag during a slingshot.
        this._offset.set(sideX, heightY, chase).applyQuaternion(pilot.quaternion)
        if (!this.initialized || this._arm.dot(this._offset) <= 0) {
            this._arm.copy(this._offset)
            this.initialized = true
        } else {
            const rate = this.followRate * (isTight || rm ? 1.65 : 1)
            this._arm.lerp(this._offset, 1 - Math.exp(-rate * dt))
        }
        cam.position.copy(this._arm).add(pilot.position)

        if (this.shake > 0.01) {
            const sh = rm ? this.shake * 0.2 : this.shake
            cam.position.x += (Math.random() - 0.5) * sh
            cam.position.y += (Math.random() - 0.5) * sh
            this.shake *= Math.exp(-7.2 * dt)
        } else {
            this.shake = 0
        }

        const lookAhead = isTight ? this.lookAhead * 1.35 : this.lookAhead
        this._look.set(-this.swayX * 0.35, heightY - dirSweepY - (chase - lookAhead) * slope, lookAhead).applyQuaternion(pilot.quaternion).add(pilot.position)
        cam.position.y = Math.max(floorY, cam.position.y)
        cam.lookAt(this._look)
    }
}
