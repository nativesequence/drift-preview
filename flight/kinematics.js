// Shared 6-DOF zero-G flight kinematics, Decoupled Drift, Snap-Out Boost & Near-Miss detection.
// Used by both Orbital Atlas (flight/main.js) and DRIFT MONOLITH (flight/meridian.js).
export class FlightKinematics {
    constructor(T, config = {}) {
        this.T = T
        this.cruiseSpeed = config.cruiseSpeed ?? 16
        this.warpSpeed = config.warpSpeed ?? 88
        this.yawRate = config.yawRate ?? 1.45
        this.pitchRate = config.pitchRate ?? 1.15
        this.driftTurnBoost = config.driftTurnBoost ?? 1.42
        this.normalAlign = config.normalAlign ?? 4.6
        this.driftAlign = config.driftAlign ?? 0.42
        this.driftSpeedKeep = config.driftSpeedKeep ?? 0.96
        this.snapBoostMax = config.snapBoostMax ?? 56
        this.snapDecay = config.snapDecay ?? 44
        this.externalDecay = config.externalDecay ?? 60
        this.maxExternalBoost = config.maxExternalBoost ?? 190
        this.nearMissMinSpeed = config.nearMissMinSpeed ?? 44
        this.nearMissBoost = config.nearMissBoost ?? 28
        this.rollScale = config.rollScale ?? 0.62
        this.sensitivity = config.sensitivity ?? 1.0

        this.yaw = config.initialYaw ?? 0
        this.pitch = config.initialPitch ?? 0
        this.speed = config.initialSpeed ?? 0
        this.roll = 0

        this.velocity = new T.Vector3()
        this.forward = new T.Vector3(0, 0, -1)
        this.right = new T.Vector3(1, 0, 0)
        this.up = new T.Vector3(0, 1, 0)

        // Decoupled drift & snap-out state
        this.driftActive = false
        this.driftCharge = 0
        this.driftTime = 0
        this.snapBoost = 0
        this.snapFlash = 0
        this.externalBoost = 0
        this.slipAngle = 0
        this.lateralSpeed = 0

        // Near-miss cooldown registry
        this.nearMissCooldowns = new Map()
        this.lastGlobalNearMissMs = 0

        // Pre-allocated scratch vectors (zero per-frame heap churn)
        this._desiredVel = new T.Vector3()
        this._velDir = new T.Vector3()
        this._toObs = new T.Vector3()
    }

    setSensitivity(mult) {
        this.sensitivity = Math.max(0.45, Math.min(2.0, Number(mult) || 1.0))
    }

    addExternalBoost(amount, instantFloor = 0) {
        this.externalBoost = Math.min(this.maxExternalBoost, Math.max(this.externalBoost + amount, amount))
        if (instantFloor > 0 && this.speed < instantFloor) {
            // Measure before overwriting the velocity vector. A ring should
            // never slow a fast-moving pilot who is still sliding sideways.
            this.speed = Math.max(this.velocity.length(), instantFloor)
            this.velocity.copy(this.forward).multiplyScalar(this.speed)
        }
    }

    // Launches the vessel out of a Singularity gravity well along its true orbital exit tangent
    launchSlingshot(exitDir, targetSpeed = 350, pilot = null) {
        const dir = this._velDir.copy(exitDir).normalize()
        const surge = Math.max(0, targetSpeed - this.warpSpeed)
        this.externalBoost = Math.min(this.maxExternalBoost, Math.max(this.externalBoost, surge + 90))
        this.speed = Math.max(this.speed, targetSpeed)
        this.velocity.copy(dir).multiplyScalar(targetSpeed)
        this.snapFlash = 1.0
        if (pilot) {
            this.yaw = Math.atan2(-dir.x, -dir.z)
            this.pitch = this.T.MathUtils.clamp(Math.asin(this.T.MathUtils.clamp(dir.y, -0.92, 0.92)), -1.25, 1.25)
            pilot.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
            this.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
            this.right.set(1, 0, 0).applyQuaternion(pilot.quaternion)
            this.up.set(0, 1, 0).applyQuaternion(pilot.quaternion)
        }
    }

    resetDrift() {
        this.driftActive = false
        this.driftCharge = 0
        this.driftTime = 0
    }

    step(dt, pilot, {
        active = true,
        steerX = 0,
        steerY = 0,
        boost = false,
        driftHeld = false,
        auto = false,
        autoDelta = null,
        autoDist = 0,
        autoWanted = null,
        overridePitch = null,
        overrideSpeed = null,
        pauseLinear = false
    } = {}) {
        const T = this.T
        if (pauseLinear) {
            this.resetDrift()
            this.snapFlash = Math.max(0, this.snapFlash - dt * 2.4)
            pilot.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
            this.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
            this.right.set(1, 0, 0).applyQuaternion(pilot.quaternion)
            this.up.set(0, 1, 0).applyQuaternion(pilot.quaternion)
            this.roll = T.MathUtils.damp(this.roll, -0.06, 4.0, dt)
            return {
                speed: 0,
                velMag: 0,
                driftActive: false,
                driftCharge: 0,
                snapTriggered: false,
                snapCharge: 0,
                slipAngle: 0,
                lateralSpeed: 0
            }
        }

        const canDrift = active && !auto && overrideSpeed === null && (this.velocity.length() > Math.max(10, this.cruiseSpeed * 0.65) || boost)
        const wantDrift = Boolean(driftHeld && canDrift)

        let snapTriggered = false
        let snapCharge = 0

        // Detect transition out of drift -> Snap-Out Boost impulse
        if (this.driftActive && !wantDrift) {
            if (this.driftCharge >= 0.22) {
                snapTriggered = true
                snapCharge = this.driftCharge
                const impulse = this.snapBoostMax * (0.45 + 0.55 * snapCharge)
                this.snapBoost = Math.max(this.snapBoost, impulse)
                this.snapFlash = 1.0
                // Snap velocity smoothly toward the new nose heading with bonus surge
                const nextMag = Math.max(this.velocity.length(), this.speed) + impulse * 0.52
                this.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
                this.velocity.lerp(this._desiredVel.copy(this.forward).multiplyScalar(nextMag), 0.72)
                this.speed = Math.max(this.speed, nextMag)
            }
            this.driftCharge = 0
            this.driftTime = 0
        }
        this.driftActive = wantDrift

        // Decay transient boosts
        this.snapBoost = Math.max(0, this.snapBoost - dt * this.snapDecay)
        this.snapFlash = Math.max(0, this.snapFlash - dt * 2.4)
        this.externalBoost = Math.max(0, this.externalBoost - dt * this.externalDecay)

        // Orientation update (scaled by persisted steering sensitivity)
        if (overridePitch !== null) {
            this.pitch = T.MathUtils.damp(this.pitch, overridePitch, 2.9, dt)
        } else if (auto && autoDelta) {
            const goal = Math.atan2(-autoDelta.x, -autoDelta.z)
            this.yaw += Math.atan2(Math.sin(goal - this.yaw), Math.cos(goal - this.yaw)) * Math.min(1, dt * 3.8)
            this.pitch = T.MathUtils.damp(this.pitch, Math.asin(T.MathUtils.clamp(autoDelta.y / Math.max(0.01, autoDist), -1, 1)), 4, dt)
        } else {
            const turnMult = (this.driftActive ? this.driftTurnBoost : 1.0) * this.sensitivity
            this.yaw -= steerX * dt * this.yawRate * turnMult
            this.pitch = T.MathUtils.clamp(this.pitch + steerY * dt * this.pitchRate * turnMult, -1.32, 1.32)
        }

        // Target speed calculation
        let wanted
        if (overrideSpeed !== null) {
            wanted = overrideSpeed
        } else if (auto && autoWanted !== null) {
            wanted = autoWanted
        } else if (!active) {
            wanted = 0
        } else {
            const base = boost ? this.warpSpeed : this.cruiseSpeed
            wanted = base + this.snapBoost + this.externalBoost
        }

        if (overrideSpeed !== null) {
            this.speed = T.MathUtils.damp(this.speed, wanted, 2.4, dt)
        } else if (this.driftActive) {
            // Preserve momentum smoothly during decoupled drift
            const floorSpeed = Math.max(wanted * this.driftSpeedKeep, this.velocity.length() * (1 - 0.16 * dt))
            this.speed = T.MathUtils.damp(this.speed, Math.max(wanted, floorSpeed), 1.6, dt)
        } else {
            this.speed = T.MathUtils.damp(this.speed, wanted, 2.85, dt)
        }

        // Apply nose rotation & basis vectors
        pilot.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
        this.forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
        this.right.set(1, 0, 0).applyQuaternion(pilot.quaternion)
        this.up.set(0, 1, 0).applyQuaternion(pilot.quaternion)

        // Velocity vector integration: decoupled drift preserves heading while nose rotates freely
        this._desiredVel.copy(this.forward).multiplyScalar(this.speed)
        const alignRate = this.driftActive ? this.driftAlign : (this.snapFlash > 0.25 ? this.normalAlign * 1.65 : this.normalAlign)
        this.velocity.lerp(this._desiredVel, 1 - Math.exp(-alignRate * dt))
        pilot.position.addScaledVector(this.velocity, dt)

        // Measure real slip angle & lateral slide for charge, camera sway, and audio
        const velMag = this.velocity.length()
        if (velMag > 1.5) {
            this._velDir.copy(this.velocity).divideScalar(velMag)
            const dotFwd = T.MathUtils.clamp(this._velDir.dot(this.forward), -1, 1)
            const side = this._velDir.dot(this.right)
            this.slipAngle = Math.acos(dotFwd) * (side >= 0 ? 1 : -1)
            this.lateralSpeed = this.velocity.dot(this.right)
        } else {
            this.slipAngle = 0
            this.lateralSpeed = 0
        }

        if (this.driftActive) {
            this.driftTime += dt
            const slipFactor = Math.min(1.5, Math.abs(this.slipAngle) * 1.7 + Math.hypot(steerX, steerY) * 0.55)
            const rate = 0.48 + slipFactor * 0.65
            this.driftCharge = Math.min(1, this.driftCharge + dt * rate)
        }

        // Expressive roll banking (extra slip bank during decoupled drift)
        const slipRoll = this.driftActive ? T.MathUtils.clamp(-this.slipAngle * 0.48, -0.42, 0.42) : 0
        const targetRoll = -steerX * this.rollScale + slipRoll + (active ? 0 : -0.09)
        this.roll = T.MathUtils.damp(this.roll, targetRoll, 4.4, dt)

        return {
            speed: Math.max(this.speed, velMag),
            velMag,
            driftActive: this.driftActive,
            driftCharge: this.driftCharge,
            snapTriggered,
            snapCharge,
            slipAngle: this.slipAngle,
            lateralSpeed: this.lateralSpeed
        }
    }

    checkNearMisses(pilotPos, obstacles, nowMs) {
        const velMag = this.velocity.length()
        if (velMag < this.nearMissMinSpeed) return null
        if (nowMs - this.lastGlobalNearMissMs < 650) return null

        let best = null
        let bestTightness = 0

        for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i]
            if (!obs || !obs.pos) continue
            const lastMs = this.nearMissCooldowns.get(obs.id) || 0
            if (nowMs - lastMs < 3200) continue

            const dist = this._toObs.copy(obs.pos).sub(pilotPos).length()
            const innerR = obs.innerR ?? 4
            const outerR = obs.outerR ?? 18
            if (dist > innerR && dist < outerR) {
                const tightness = 1 - (dist - innerR) / Math.max(1, outerR - innerR)
                if (tightness > bestTightness) {
                    bestTightness = tightness
                    const side = this._toObs.dot(this.right) >= 0 ? 1 : -1
                    best = { id: obs.id, label: obs.label || 'STRUCTURE', dist, tightness, side }
                }
            }
        }

        if (best) {
            this.nearMissCooldowns.set(best.id, nowMs)
            this.lastGlobalNearMissMs = nowMs
            const surge = this.nearMissBoost * (0.65 + 0.45 * best.tightness)
            this.addExternalBoost(surge)
            return best
        }
        return null
    }
}
