import assert from 'node:assert/strict'
import test from 'node:test'
import { CaptureController, drawFlightFrame } from '../flight/capture.js'

for (const [width, height] of [[720, 1280], [1280, 720]]) {
    test('clip keeps ' + width + ' × ' + height + ' framing through rotation', () => {
        const ctx = {
            canvas: { width, height },
            drawImage(source, x, y, w, h, dx, dy, dw, dh) {
                assert.ok(Math.abs(w / h - width / height) < 1e-6)
                assert.ok(x >= -1e-6 && x + w <= source.width + 1e-6)
                assert.ok(y >= -1e-6 && y + h <= source.height + 1e-6)
                assert.ok(Math.abs(x + w / 2 - source.width / 2) < 1e-6)
                // A center crop from a portrait phone would lose the vessel.
                const center = (source.height * 0.69 - y) / h
                assert.ok(center > 0 && center < 0.95)
                assert.deepEqual([dx, dy, dw, dh], [0, 0, width, height])
            }
        }
        for (const source of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
            drawFlightFrame(ctx, source, 0.625)
        }
    })
}

test('cancelling before the first frame releases the recorder and ignores stale events', async () => {
    const capture = Object.create(CaptureController.prototype)
    let stopped = 0
    const track = { stop() { stopped++ } }
    const session = {
        stream: { getTracks: () => [track] },
        recorder: { state: 'inactive' },
        ctx: { canvas: { width: 1280 } }
    }
    Object.assign(capture, {
        _clip: session,
        recEl: { hidden: false },
        onStateChange() {}
    })
    capture.stopClip()
    capture.stopClip()
    assert.equal(stopped, 1)
    assert.equal(capture.recording, false)
    assert.equal(capture.recEl.hidden, true)
    assert.equal(session.ctx.canvas.width, 0)
    const next = capture._clip = {}
    await capture._finishClip(session)
    capture._failClip(session)
    assert.equal(capture._clip, next)
})
