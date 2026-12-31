import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { ChaseCamera } from '../flight/camera.js'
import { SteeringStick } from '../flight/input.js'
import { FlightKinematics } from '../flight/kinematics.js'

test('floating stick filters jitter, limits diagonal steering and follows the thumb', () => {
    const stick = new SteeringStick()
    stick.start(35, 40)
    stick.move(38, 42, 60)
    assert.equal(Math.hypot(stick.x, stick.y), 0)
    stick.move(115, -20, 60)
    assert.equal(stick.x, 0.8)
    assert.equal(stick.y, 0.6)
    assert.equal(Math.hypot(stick.x, stick.y), 1)
    stick.move(66, -20, 60)
    assert.ok(stick.x < 0)
})

test('interrupting a drift cancels the snap, lifting deliberately releases it', () => {
    for (const interrupted of [true, false]) {
        const motion = new FlightKinematics(T)
        const pilot = new T.Group()
        for (let i = 0; i < 60; i++) {
            motion.step(1 / 60, pilot, { boost: true, driftHeld: true, steerX: 1 })
        }
        assert.ok(motion.driftCharge > 0.22)
        if (interrupted) motion.resetDrift()
        const released = motion.step(1 / 60, pilot)
        assert.equal(released.snapTriggered, !interrupted)
        assert.equal(motion.step(1 / 60, pilot).snapTriggered, false)
    }
})

test('a boost floor cannot slow a fast slide', () => {
    const motion = new FlightKinematics(T, { initialSpeed: 32 })
    motion.velocity.set(270, 0, 0)
    motion.addExternalBoost(95, 228)
    assert.equal(motion.velocity.length(), 270)
})

function cameraRig(aspect = 1.6) {
    const pilot = new T.Group()
    const camera = new T.PerspectiveCamera(60, aspect, 0.2, 26000)
    const rig = new ChaseCamera(T, camera, { baseFov: 60, refWarpSpeed: 210 })
    return { pilot, camera, rig }
}

test('chase framing fits the interceptor and opening Monolith on desktop and mobile', () => {
    for (const [aspect, target] of [[1440 / 900, 0.27], [390 / 844, 0.57]]) {
        const { pilot, camera, rig } = cameraRig(aspect)
        for (let i = 0; i < 120; i++) rig.update(1 / 60, pilot, { speed: 32 })
        camera.updateMatrixWorld()
        const project = (x, y, z) => new T.Vector3(x, y, z).project(camera)
        const width = (project(3.05, -0.14, 1.48).x - project(-3.05, -0.14, 1.48).x) / 2
        assert.ok(Math.abs(width - target) < 0.035)
        assert.ok(Math.abs(0.5 - project(0, 0, 0).y / 2 - 0.69) < 0.025)
        assert.ok(project(21, 0, -98).x < 1)
    }
})

test('slingshot and region changes do not leave the camera behind', () => {
    const { pilot, camera, rig } = cameraRig()
    for (let i = 0; i < 60; i++) {
        pilot.position.z -= 380 / 60
        rig.update(1 / 60, pilot, { speed: 380 })
        assert.ok(camera.position.distanceTo(pilot.position) < 17)
    }
    pilot.position.set(500, 4.5, -750)
    pilot.rotation.x = 1.2
    for (const mode of ['chase', 'tight', 'cockpit', 'photo']) {
        rig.setMode(mode)
        for (let i = 0; i < 60; i++) rig.update(1 / 60, pilot, { floorY: 2.5 })
        assert.ok(camera.position.y >= 2.5)
    }
})

test('Photo Orbit follows the arc around the vessel and settles at the same framing across refresh rates', () => {
    const positions = [30, 120].map(fps => {
        const { pilot, camera, rig } = cameraRig()
        rig.setMode('photo')
        rig.orbitBy(Math.PI, 0.25)
        rig.zoomBy(-100)
        for (let i = 0; i < fps; i++) {
            rig.update(1 / fps, pilot)
            assert.ok(camera.position.distanceTo(pilot.position) > 6)
        }
        rig.setReducedMotion(true)
        rig.update(1 / fps, pilot)
        const still = camera.position.clone()
        for (let i = 0; i < fps * 6; i++) rig.update(1 / fps, pilot)
        assert.ok(still.equals(camera.position))
        return camera.position
    })
    assert.ok(positions[0].distanceTo(positions[1]) < 1e-6)
})
