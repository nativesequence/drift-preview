import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AchievementStore, PASSPORT_STATIONS, SKINS } from '../flight/achievements.js'
import { DESTINATIONS } from '../flight/atlas.js'
import { chartPoints } from '../flight/chart.js'
import { FlightResolution } from '../flight/resolution.js'
import { FlightPreferences } from '../flight/haptics.js'
import { DriftAudio } from '../flight/audio.js'
import { acceptsDefaultRelay, flightTransit } from '../flight/presence.js'

test('each passport station is dockable and awards the correct trim exactly once', () => {
    const log = new AchievementStore()
    const seen = new Set()
    for (const station of PASSPORT_STATIONS) {
        const matches = DESTINATIONS.filter(d => d.id === station.id)
        assert.equal(matches.length, 1)
        assert.ok(matches[0].edition.endsWith(station.edition))
        assert.ok(!seen.has(station.edition))
        seen.add(station.edition)
        const trim = SKINS.find(s => s.id === station.trimId)
        if (trim) assert.equal(log.isSkinUnlocked(trim), false)
        assert.equal(log.recordPassport(station.id).skin, trim || null)
        assert.equal(log.recordPassport(station.id), null)
        if (trim) assert.equal(log.isSkinUnlocked(trim), true)
    }
    assert.equal(seen.size, 7)
    assert.equal(log.recordPassport('wrong-id'), null)
    assert.ok(log.setSkin('radio-violet'))
    assert.equal(log.currentSkin().id, 'radio-violet')
})

test('the Atlas projection stays within its frame and retains scale with a distant pilot', () => {
    const locations = DESTINATIONS.map(({ position: [x, , z] }) => ({ p: { x, z } }))
    const a = chartPoints(locations, { x: 0, z: 0 })
    const b = chartPoints(locations, { x: 10000, z: -10000 })
    assert.deepEqual(a.points, b.points)
    for (const pt of [...a.points, b.origin]) {
        for (const v of pt) assert.ok(v >= 3.99 && v <= 96.01)
    }
    assert.deepEqual(chartPoints([locations[0]], locations[0].p).points, [[50, 50]])
})

test('internal transits preserve rooms and offline choice without forwarding a custom relay', () => {
    const here = 'https://thingsunimagined.com/orbit/?room=Amber%20Room&debug=1&relay=off'
    const next = flightTransit('/exhibitions/drift/?entry=descent', here)
    assert.equal(next, 'https://thingsunimagined.com/exhibitions/drift/?entry=descent&room=amberroom&relay=off')
    const back = flightTransit('../../orbit/?entry=ascent', next.replace('off', 'ws://localhost'))
    assert.equal(back, 'https://thingsunimagined.com/orbit/?entry=ascent&room=amberroom')
    assert.equal(flightTransit('https://example.net/', here), 'https://example.net/')
    assert.ok(acceptsDefaultRelay('https://thingsunimagined.com'))
    assert.ok(acceptsDefaultRelay('https://test.things-unimagined.pages.dev'))
    assert.equal(acceptsDefaultRelay('https://test.preview.chatgpt.site'), false)
})

test('portable flight uses the same local file across both routes', () => {
    const local = 'file:///DRIFT%20offline/DRIFT.html'
    const atlas = flightTransit('./index.html?entry=ascent', local, true)
    assert.equal(atlas, local + '?entry=ascent&view=orbit')
    assert.equal(flightTransit('./surface.html?entry=descent', atlas, true), local + '?entry=descent')
    assert.equal(flightTransit('./surface.html?seed=day', atlas, true), local + '?seed=day')
})

test('adaptive framebuffer density has a floor, delayed recovery and a capture guard', () => {
    const ratios = []
    const scale = new FlightResolution({ setPixelRatio: ratio => ratios.push(ratio) }, 1.5)
    const run = (n, dt, blocked = false) => { for (let i = 0; i < n; i++) scale.sample(dt, blocked) }
    run(150, 35, true)
    run(60, 300)
    assert.deepEqual(ratios, [1.5])
    run(48, 35)
    assert.equal(scale.ratio, 1.3)
    run(480, 55)
    assert.equal(scale.ratio, 0.8)
    run(240, 16.7)
    assert.equal(scale.ratio, 0.9)
    scale.setMode('full')
    run(60, 35)
    assert.equal(scale.ratio, 1.5)
    scale.setMode('economy')
    assert.equal(scale.ratio, 1)
})

test('explicit sound and motion preferences persist through later flight gestures and a new page', t => {
    const map = new Map()
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
        else delete globalThis.localStorage
    })
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: k => map.get(k), setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k)
    } })
    const prefs = new FlightPreferences()
    const motion = []
    prefs.onReducedMotionChange(v => motion.push(v))
    prefs.setMotion('reduced')
    assert.ok(new FlightPreferences().reducedMotion)
    prefs.setMotion('system')
    assert.deepEqual(motion, [true, false])
    const audio = new DriftAudio()
    audio.init = () => { audio.ctx = { state: 'running' } }
    audio.setVolume(0.4)
    assert.equal(audio.setEnabled(true), true)
    assert.equal(audio.toggle(), false)
    assert.equal(audio.setEnabled(true), false)
    const other = new DriftAudio()
    assert.equal(other.volume, 0.4)
    assert.equal(other.setEnabled(true), false)
})
