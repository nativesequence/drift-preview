// Shared dynamic chase camera for Things Unimagined · DRIFT.
// Handles portrait/landscape framing, decoupled drift lateral sway, dynamic warp/snap FOV, and damped shake.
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

        this.initialized = false
        this.shake = 0
        this.swayX = 0

        this._offset = new T.Vector3()
        this._look = new T.Vector3()
    }

    addShake(amount, cap = 2.6) {
        this.shake = Math.min(cap, this.shake + amount)
    }

    update(dt, pilot, {
        active = true,
        speed = 0,
        driftActive = false,
        driftCharge = 0,
        lateralSpeed = 0,
        snapFlash = 0,
        transitBoostFov = 0
    } = {}) {
        const T = this.T
        const cam = this.camera

        // Dynamic FOV: velocity warp + snap-out boost kick + slight pullback during drift
        const velNorm = Math.min(1.45, speed / Math.max(1, this.refWarpSpeed))
        const targetFov =
            this.baseFov +
            Math.min(this.maxFovBoost, velNorm * (this.maxFovBoost * 0.82)) +
            snapFlash * 7.5 +
            (driftActive ? 2.8 * driftCharge : 0) +
            transitBoostFov

        if (Math.abs(cam.fov - targetFov) > 0.04) {
            cam.fov = T.MathUtils.damp(cam.fov, targetFov, snapFlash > 0.2 ? 7.5 : 4.2, dt)
            cam.updateProjectionMatrix()
        }

        // Lateral drift sway: camera lags gently behind the velocity slide so the ship sweeps dramatically across frame
        const desiredSway = driftActive
            ? T.MathUtils.clamp(-lateralSpeed / Math.max(18, this.refWarpSpeed * 0.35), -1, 1) * 2.4
            : 0
        this.swayX = T.MathUtils.damp(this.swayX, desiredSway, 4.5, dt)

        const chase = (innerWidth < innerHeight ? this.chasePortrait : this.chaseLandscape) + (driftActive ? 1.15 : 0) - snapFlash * 0.85
        const sideX = (active ? 0 : this.idleSideOffset) + this.swayX
        const heightY = active ? this.heightActive : this.heightIdle

        this._offset.set(sideX, heightY, chase).applyQuaternion(pilot.quaternion).add(pilot.position)
        if (!this.initialized) {
            cam.position.copy(this._offset)
            this.initialized = true
        } else {
            cam.position.lerp(this._offset, 1 - Math.exp(-this.followRate * dt))
        }

        if (this.shake > 0.01) {
            cam.position.x += (Math.random() - 0.5) * this.shake
            cam.position.y += (Math.random() - 0.5) * this.shake
            this.shake *= Math.exp(-7.2 * dt)
        } else {
            this.shake = 0
        }

        this._look.set(-this.swayX * 0.35, this.lookY, this.lookAhead).applyQuaternion(pilot.quaternion).add(pilot.position)
        cam.lookAt(this._look)
    }
}
