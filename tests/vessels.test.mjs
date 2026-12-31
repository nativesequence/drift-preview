import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import { ChaseCamera } from '../flight/camera.js'
import { createContrails, createShip, disposeShip } from '../flight/ship.js'

test('contrails start at the equipped tips and follow each refit, bank and bob in world space', () => {
    const scene = new T.Scene()
    const pilot = new T.Group(), craft = new T.Group()
    pilot.add(craft)
    pilot.position.set(27, 6, -38)
    pilot.rotation.set(.23, -.68, 0)
    const glider = [[-4.12, -.02, 1.18], [4.12, -.02, 1.18]]
    const dart = [[-2.18, 0, .56], [2.18, 0, .56]]
    const trails = createContrails(T, scene, { anchors: glider, maxPts: 4 })
    function checkTips(tips) {
        trails.update(pilot, craft, { speed: 47 })
        for (const [i, tip] of tips.entries()) {
            const positions = scene.children[i].geometry.attributes.position
            const newest = new T.Vector3().fromBufferAttribute(positions, positions.count - 1)
            const expected = craft.localToWorld(new T.Vector3(...tip))
            assert.ok(newest.distanceTo(expected) < 1e-5)
        }
    }
    checkTips(glider)
    craft.rotation.z = .5
    craft.position.y = -.09
    checkTips(glider)
    trails.setAnchors(dart)
    trails.reset(pilot)
    checkTips(dart)
})

function meshes(ship) {
    const parts = []
    ship.traverse(o => { if (o.isMesh) parts.push(o) })
    return parts
}

function checkBuffers(parts) {
    assert.ok(parts.length > 0)
    for (const { geometry, material } of parts) {
        const { attributes, index } = geometry
        const vertices = attributes.position.count
        assert.ok(vertices > 0)
        if (index) assert.ok(index.array.every(i => i < vertices))
        assert.equal((index?.count ?? vertices) % 3, 0)
        for (const [key, attr] of Object.entries(attributes)) {
            assert.equal(attr.count, vertices)
            assert.ok(attr.array.every(Number.isFinite), material.name + ' ' + key)
        }
        const ao = attributes.vesselAO
        if (ao) assert.ok(ao.array.every(n => n >= 0 && n <= 1))
    }
}

function checkTransforms(ship) {
    ship.updateMatrixWorld(true)
    ship.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
}

function checkDisposal(ship, parts) {
    // One metal finish may be used on the shell and on several moving parts.
    const counts = new Map()
    for (const resource of new Set(parts.flatMap(p => [p.geometry, p.material]))) {
        counts.set(resource, 0)
        resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource) + 1))
    }
    disposeShip(ship)
    for (const calls of counts.values()) assert.equal(calls, 1)
}

for (const hullId of ['interceptor', 'glider', 'dart']) {
    test(hullId + ' keeps its instruments, colours and animated parts through flight and refits', () => {
        const ship = createShip(T, { hullId })
        const { thrust, applyTrim, trim, wingtips } = ship.userData
        assert.equal(ship.userData.hullId, hullId)
        assert.ok(wingtips[0][0] < 0 && wingtips[1][0] === -wingtips[0][0])
        const parts = meshes(ship)
        checkBuffers(parts)
        assert.ok(parts.some(p => p.geometry.attributes.vesselAO?.array.some(a => a < 1)))
        const instruments = ship.getObjectByName('Flight instruments')
        assert.ok(instruments.geometry.attributes.uv)
        assert.ok(ship.getObjectByName('Pressure canopy').material.transparent)
        const resources = parts.map(p => [p.geometry, p.material])
        const original = trim.color.getHex()
        const skin = { hex: 0xa7335c, hullHex: 0x141f26, detailHex: 0x4e5364, trailL: 0x16ab32, trailR: 0xc76742 }
        applyTrim(skin)
        const colors = new Set(parts.map(p => p.material.color.getHex()))
        for (const hex of Object.values(skin)) assert.ok(colors.has(hex))
        assert.equal(trim.color.getHex(), skin.hex)
        const jets = parts.filter(p => p.material.blending === T.AdditiveBlending)
        assert.equal(jets.length, 2)
        const idleLength = jets[0].scale.z
        ship.rotation.z = .41
        for (let i = 1; i <= 90; i++) {
            thrust(1.2, i / 60, .6, { region: i < 45 ? 'porcelain' : 'ink', pitch: -.3 })
        }
        checkTransforms(ship)
        for (const jet of jets) {
            assert.ok(jet.scale.z > idleLength)
            assert.ok(Math.abs(jet.parent.rotation.y) > .001)
        }
        // A clock reset and a long pause can occur during a region transition.
        thrust(0, 0)
        thrust(.35, 100, 0, { reducedMotion: true })
        checkTransforms(ship)
        applyTrim({})
        assert.equal(trim.color.getHex(), original)
        const now = meshes(ship)
        assert.equal(now.length, parts.length)
        now.forEach((part, i) => {
            assert.equal(part.geometry, resources[i][0])
            assert.equal(part.material, resources[i][1])
        })
        checkDisposal(ship, parts)
    })

    test(hullId + ' spectral peers use basic silhouettes and accept live tint changes', () => {
        const accentHex = 0x8ae0e1
        const ship = createShip(T, { hullId, spectral: true, accentHex })
        const parts = meshes(ship)
        checkBuffers(parts)
        assert.ok(parts.every(p => p.material.isMeshBasicMaterial))
        assert.ok(parts.every(p => !p.geometry.attributes.vesselAO))
        const hull = parts.find(p => p.material.color.getHex() === accentHex)
        assert.ok(hull.material.transparent && !hull.material.depthWrite)
        ship.userData.setSpectralTint(0xc7da58)
        assert.equal(hull.material.color.getHex(), 0xc7da58)
        ship.userData.thrust(.8, 2.4, .25)
        checkTransforms(ship)
        checkDisposal(ship, parts)
    })
}

test('first person stays in the seat through banking and restores the forward canopy brace in chase', () => {
    for (const hullId of ['interceptor', 'glider', 'dart']) {
        const pilot = new T.Group()
        const craft = createShip(T, { hullId })
        pilot.add(craft)
        pilot.position.set(81, 20, -142)
        pilot.rotation.set(.45, 1.28, 0, 'YXZ')
        craft.position.y = -.07
        craft.rotation.z = -.42
        const camera = new T.PerspectiveCamera(60, 390 / 844, .2, 26000)
        const rig = new ChaseCamera(T, camera)
        rig.setMode('cockpit')
        rig.update(1 / 60, pilot, { craft })
        const inside = meshes(craft).filter(p => p.geometry.drawRange.count < Infinity)
        assert.equal(inside.length, 2)
        assert.equal(craft.visible, true)
        assert.ok(camera.position.distanceTo(craft.localToWorld(craft.userData.eye.clone())) < 1e-6)
        const q = craft.getWorldQuaternion(new T.Quaternion())
        assert.ok(camera.quaternion.angleTo(q) < 1e-6)
        const screens = craft.getObjectByName('Flight instruments')
        camera.updateMatrixWorld()
        const centre = screens.localToWorld(new T.Vector3().fromBufferAttribute(screens.geometry.attributes.position, 2)).project(camera)
        assert.ok(centre.y < -.2 && centre.y > -.9)
        rig.setMode('chase')
        rig.update(1 / 60, pilot, { craft })
        assert.ok(inside.every(p => p.geometry.drawRange.count === Infinity))
        assert.ok(camera.position.distanceTo(pilot.position) > 5)
        disposeShip(craft)
    }
})
