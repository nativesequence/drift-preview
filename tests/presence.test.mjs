import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import * as T from 'three/webgpu'
import { SharedSky } from '../flight/presence.js'

// Always start offline so the tests never contact the museum's live relay.
function pilot(options = {}) {
    const previous = globalThis.location
    globalThis.location = new URL('http://localhost/?relay=off')
    try {
        return new SharedSky(T, new T.Group(), options)
    } finally {
        if (previous === undefined) delete globalThis.location
        else globalThis.location = previous
    }
}

test('spectral trails begin at the pilot, stay chronological after wrap and reuse their vectors', () => {
    const sky = pilot()
    const pose = { id: 'visitor', x: 100, y: 23, z: -50, hull: 1, trim: 0xc7da58 }
    sky.upsertPeer(pose)
    const peer = sky.peers.get(pose.id)
    const vectors = peer.trailPts.slice()
    const line = peer.trailLine.geometry.attributes.position
    sky.update(1 / 60, 0)
    for (let i = 0; i < line.count; i++) {
        assert.deepEqual([line.getX(i), line.getY(i), line.getZ(i)], [100, 23, -50])
    }
    sky.upsertPeer({ ...pose, x: 500, hull: 2, trim: 0xffcc55 })
    for (let i = 0; i < line.count * 2; i++) sky.update(1 / 60, i / 60)
    for (let i = 1; i < line.count; i++) assert.ok(line.getX(i) > line.getX(i - 1))
    assert.equal(line.getX(line.count - 1), Math.fround(peer.group.position.x))
    assert.ok(vectors.every((v, i) => peer.trailPts[i] === v))
    assert.equal(peer.group.children.length, 1)
    assert.equal(peer.trailLine.material.color.getHex(), 0xffcc55)
    assert.deepEqual(sky.getStatus().peerHulls, [2])
    sky.clearPeers()
    assert.equal(sky.scene.children.length, 0)
})

test('expired pilots and sector transitions remove all old peer geometry', () => {
    const sky = pilot({ room: ' Amber Room ' })
    assert.equal(sky.getStatus().room, 'amberroom')
    const pose = { id: 'ghost', x: 9, y: 8, z: 7 }
    sky.upsertPeer(pose)
    sky.peers.get(pose.id).lastSeen -= 13000
    sky.update(1 / 60, 1)
    assert.equal(sky.scene.children.length, 0)
    sky.upsertPeer(pose)
    sky.setSector('ink')
    assert.equal(sky.getStatus().peers, 0)
    assert.equal(sky.scene.children.length, 0)
    assert.equal(sky.sendForgeEcho(), false)
})

// Optional round trip against a running local server/relay.mjs. Run with
// DRIFT_TEST_RELAY_PORT=<port> node --test tests/presence.test.mjs on Node 22+.
const port = Number(process.env.DRIFT_TEST_RELAY_PORT)
if (port) test('local Shared Sky isolates rooms and sectors, verifies Forge echoes and removes departing pilots', async t => {
    const room = 'test-' + process.pid + '-' + Date.now().toString(36)
    const stats = async name => (await fetch('http://127.0.0.1:' + port + '/stats?room=' + name)).json()
    const echoes = []
    const group = [pilot({ room }), pilot({ room }), pilot({ room: room + '-b' })]
    const [a, b, c] = group
    t.after(() => {
        for (const sky of group) {
            clearTimeout(sky._reconnectTimer)
            if (sky.ws) {
                sky.ws.onclose = null
                sky.ws.close()
            }
            sky.clearPeers()
        }
    })
    async function until(condition, description) {
        const end = performance.now() + 5000
        while (!condition()) {
            assert.ok(performance.now() < end, description)
            await delay(10)
        }
    }
    for (const sky of group) {
        sky.relayBase = 'ws://127.0.0.1:' + port + '/ws'
        sky.onForgeEcho = e => echoes.push({ sky, ...e })
        sky.connect()
    }
    await until(() => group.every(s => s.getStatus().forgeCount === 0), 'Meridian snapshots')
    const pose = (sky, x, ms) => sky.broadcastPose(new T.Vector3(x, 7, -33), 0.1, -0.2, 0, 42, ms)
    pose(a, 10, 100)
    pose(b, 20, 100)
    pose(c, 30, 100)
    await until(() => a.peers.has(b.clientId) && b.peers.has(a.clientId), 'mutual visibility')
    const firstTrail = a.peers.get(b.clientId).trailLine
    b.setHull(2)
    pose(b, 40, 200)
    await until(() => a.peers.get(b.clientId)?.hullIdx === 2, 'new hull')
    const sig = { form: 'crown', chord: 'dorian', palette: 'cyan' }
    assert.equal(a.sendForgeEcho(sig), true)
    await until(() => echoes.length >= 2, 'sender and peer acknowledgement')
    for (const sky of [a, b]) {
        const echo = echoes.find(e => e.sky === sky)
        assert.equal(echo?.verified, true)
        assert.equal(echo.isSelf, sky === a)
        assert.equal(echo.count, 1)
        assert.deepEqual(echo.sig, sig)
    }
    assert.equal((await stats(room)).forgeCount, 1)
    assert.equal((await stats(c.room)).forgeCount, 0)
    assert.equal(c.getStatus().peers, 0)
    assert.equal(echoes.length, 2)
    b.setSector('ink')
    await until(() => b.connected && a.peers.size === 0, 'leave old sector')
    assert.equal(firstTrail.parent, null)
    assert.deepEqual((await stats(room)).sectors, { orbit: 0, meridian: 1, porcelain: 0, ink: 1 })
    a.setSector('ink')
    await until(() => a.connected, 'rejoin in ink')
    pose(b, 1000, 300)
    pose(a, 1100, 300)
    await until(() => a.peers.has(b.clientId) && b.peers.has(a.clientId), 'new sector poses')
    a.update(1 / 60, 1)
    const trail = a.peers.get(b.clientId).trailLine
    assert.notEqual(trail, firstTrail)
    assert.equal(trail.geometry.attributes.position.getX(0), 1000)
    b.ws.close()
    await until(() => !b.connected && a.peers.size === 0, 'departing pilot')
    assert.equal(b.scene.children.length, 0)
    assert.equal((await stats(room)).totalPilots, 1)
})
