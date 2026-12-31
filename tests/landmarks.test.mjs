import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import { uniform } from 'three/tsl'
import { ExplorationArchive } from '../flight/archive.js'
import { FlightKinematics } from '../flight/kinematics.js'
import { createHarpSystem, createMonolithSystem, createPrismSystem, createSingularitySystem } from '../flight/landmarks.js'
import { createArenaSystem, createForgeSystem } from '../flight/landmarks-p4.js'

const noop = () => {}
const effects = {
    obsidianMat: new T.MeshStandardMaterial(),
    brassMat: new T.MeshStandardMaterial(),
    haptics: { slipstream: noop, monolithShatter: noop, reassemble: noop, harpPluck: noop, nearMiss: noop, overdrive: noop },
    audio: { smash: noop, reassembleSwell: noop, harpChord: noop, chime: noop, overdriveAwaken: noop, kineticPulse: noop, forgeSculptureBloom: noop },
    onToast: noop, onShake: noop, onBoost: noop, onFlow: noop, onUnlock: noop,
    onExplosion: noop, onDiscovery: noop, onSparks: noop
}
const distant = new T.Vector3(0, 0, 500)
const right = new T.Vector3(1, 0, 0)

test('a single dislodged letter automatically returns when the pilot revisits', () => {
    const monument = createMonolithSystem(T, new T.Group(), {
        ...effects, DRIFT_POS: new T.Vector3(), overdriveU: uniform(0), isMobile: true
    })
    const letter = monument.letters[1]
    monument.fractureLetter(letter, right, 25)
    for (let i = 0; i < 430; i++) monument.update(1 / 30, i / 30, { position: distant }, 0, right)
    assert.equal(monument.getSmashedCount(), 1)
    const nearby = new T.Vector3(0, 0, 77)
    for (let i = 0; i < 77; i++) monument.update(1 / 30, 15 + i / 30, { position: nearby }, 0, right)
    assert.equal(monument.getSmashedCount(), 0)
    assert.ok(letter.group.position.equals(letter.home))
})

test('a hovering hull plays one note until it leaves and crosses again', () => {
    const notes = []
    const harp = createHarpSystem(T, new T.Group(), {
        ...effects, HARP_POS: new T.Vector3(), overdriveU: uniform(0),
        melody: { update: noop, record: n => { notes.push(n) } }
    })
    const middle = new T.Vector3()
    for (let i = 0; i < 90; i++) harp.update(1 / 60, middle, right, i * 1000 / 60)
    assert.deepEqual(notes, [3])
    harp.update(1 / 60, distant, right, 1600)
    harp.update(1 / 60, middle, right, 1700)
    assert.deepEqual(notes, [3, 3])
})

test('a head-on approach to the singularity gets a perpendicular escape direction', () => {
    const singularity = createSingularitySystem(T, new T.Group(), {
        ...effects, SINGULARITY_POS: new T.Vector3(), overdriveU: uniform(0)
    })
    const pilot = new T.Group()
    const motion = new FlightKinematics(T)
    motion.velocity.set(0, 0, -130)
    singularity.update(1 / 60, pilot, new T.PerspectiveCamera(), motion)
    assert.equal(pilot.position.length(), 62)
    assert.equal(pilot.position.dot(motion.velocity), 0)
    assert.equal(motion.velocity.length(), 130)
})

test('each Prism mirror can only align once per sixty-second cycle', () => {
    const prism = createPrismSystem(T, new T.Group(), {
        ...effects, PRISM_POS: new T.Vector3(), landmarkTargets: [distant], overdriveU: uniform(0)
    })
    for (const sat of prism.mirrorSats) {
        prism.alignMirror(sat)
        prism.alignMirror(sat)
    }
    assert.equal(prism.getAlignedCount(), 3)
    assert.ok(prism.isOverdrive())
    prism.update(60, 60, distant)
    assert.equal(prism.getAlignedCount(), 0)
    assert.equal(prism.isOverdrive(), false)
})

test('only the matching verified Forge echo promotes a local archive entry', t => {
    const canvas = { getContext: () => ({ clearRect: noop, beginPath: noop, roundRect: noop, fill: noop, stroke: noop, fillText: noop }) }
    globalThis.document = { createElement: () => canvas }
    t.after(() => { delete globalThis.document })
    const archive = new ExplorationArchive()
    const entries = []
    const forge = createForgeSystem(T, new T.Group(), {
        ...effects, FORGE_POS: new T.Vector3(), overdriveU: uniform(0),
        onRecordSignal: rec => {
            const entry = archive.recordForgedSignal(rec)
            entries.push(entry)
            return entry
        },
        onConfirmSignal: (id, count) => archive.confirmForgedSignal(id, count)
    })
    const relay = { sendForgeEcho: () => true }
    forge.ignite(relay)
    forge.ignite(relay)
    const echo = { sig: forge.getState().signature, isSelf: true, count: 33 }
    forge.handleRemoteEcho({ ...echo, verified: false })
    forge.handleRemoteEcho({ ...echo, verified: true, isSelf: false })
    assert.equal(entries[0].mode, 'local')
    forge.handleRemoteEcho({ ...echo, verified: true })
    assert.equal(entries[0].mode, 'global')
    assert.equal(entries[0].count, 33)
    assert.equal(entries[1].mode, 'local')
})

test('the Arena circuit needs six different gates in any order and resets on completion', () => {
    const arena = createArenaSystem(T, new T.Group(), { ...effects, ARENA_POS: new T.Vector3() })
    const pass = (i, time) => arena.update(0.1, time, arena.ringDefs[i].pos, right, 0)
    pass(2, 0)
    arena.update(3, 3, distant, right, 0)
    pass(2, 3.1)
    assert.equal(arena.getState().litGates, 1)
    for (const i of [5, 0, 4, 3, 1]) pass(i, 3.2)
    const state = arena.getState()
    assert.equal(state.circuits, 1)
    assert.equal(state.litGates, 0)
    assert.equal(state.goldRings, 6)
})
