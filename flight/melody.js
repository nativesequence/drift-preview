// Chromatic Harp flight-path melody capture, compact deterministic ?melody= codec, and replay scheduler.
// Prepared for Phase 3 shareable sky melodies while powering live Phase 2 Harp playback.
const MAX_NOTES = 16
const MIN_PHRASE = 4
const PHRASE_GAP_MS = 5500
const STEP_MS = 60

export const HARP_NOTE_NAMES = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'E5']

export class MelodyRecorder {
    constructor({ onChange = null } = {}) {
        this.onChange = onChange || (() => {})
        this.liveNotes = [] // [{ idx: 0..6, dtMs: number }]
        this.savedNotes = []
        this.lastPluckMs = 0

        this.replaying = false
        this._replayList = []
        this._replayIdx = 0
        this._replayWait = 0
        this.fromUrl = false
        this.arrivalPending = false
        this.duetPlucks = 0

        // Load optional ?melody= deep link immediately so shared phrases replay cleanly
        try {
            const param = new URLSearchParams(location.search).get('melody')
            if (param) {
                const decoded = MelodyRecorder.decode(param)
                if (decoded.length >= MIN_PHRASE) {
                    this.savedNotes = decoded
                    this.fromUrl = true
                    this.arrivalPending = true
                }
            }
        } catch {}
    }

    static encode(notes) {
        if (!Array.isArray(notes) || notes.length === 0) return ''
        let out = ''
        const n = Math.min(MAX_NOTES, notes.length)
        for (let i = 0; i < n; i++) {
            const item = notes[i]
            const idx = Math.max(0, Math.min(6, item.idx | 0))
            const step = i === 0 ? 0 : Math.max(1, Math.min(35, Math.round((item.dtMs || 360) / STEP_MS)))
            out += idx.toString(10) + step.toString(36)
        }
        return out
    }

    static decode(code) {
        if (typeof code !== 'string') return []
        const clean = code.trim().toLowerCase()
        if (clean.length < 2 || clean.length % 2 !== 0) return []
        const notes = []
        for (let i = 0; i < clean.length && notes.length < MAX_NOTES; i += 2) {
            const idx = parseInt(clean[i], 10)
            const step = parseInt(clean[i + 1], 36)
            if (Number.isNaN(idx) || idx < 0 || idx > 6 || Number.isNaN(step) || step < 0) return []
            notes.push({ idx, dtMs: i === 0 ? 0 : Math.max(STEP_MS, step * STEP_MS) })
        }
        return notes
    }

    record(stringIdx, nowMs = performance.now()) {
        if (this.replaying) {
            this.duetPlucks++
            this.onChange(this.getStatus())
            return false
        }
        const idx = Math.max(0, Math.min(6, stringIdx | 0))
        if (this.liveNotes.length > 0 && nowMs - this.lastPluckMs > PHRASE_GAP_MS) {
            this.liveNotes = []
        }
        const dtMs = this.liveNotes.length === 0
            ? 0
            : Math.max(STEP_MS, Math.min(35 * STEP_MS, Math.round(nowMs - this.lastPluckMs)))

        if (this.liveNotes.length >= MAX_NOTES) {
            this.liveNotes.shift()
            this.liveNotes[0].dtMs = 0
        }
        this.liveNotes.push({ idx, dtMs })
        this.lastPluckMs = nowMs

        let phraseReadyNow = false
        if (this.liveNotes.length >= MIN_PHRASE) {
            const wasEmpty = this.savedNotes.length < MIN_PHRASE
            this.savedNotes = this.liveNotes.map(n => ({ idx: n.idx, dtMs: n.dtMs }))
            this.fromUrl = false
            this.arrivalPending = false
            phraseReadyNow = wasEmpty
        }
        this.onChange(this.getStatus())
        return phraseReadyNow
    }

    clearArrival() {
        if (!this.arrivalPending) return
        this.arrivalPending = false
        this.onChange(this.getStatus())
    }

    hasPhrase() {
        return this.savedNotes.length >= MIN_PHRASE
    }

    getCode() {
        return MelodyRecorder.encode(this.savedNotes)
    }

    getShareUrl() {
        const code = this.getCode()
        if (!code || typeof location === 'undefined') return ''
        return `${location.origin}${location.pathname}?melody=${encodeURIComponent(code)}`
    }

    getLabel() {
        if (!this.savedNotes.length) return ''
        return this.savedNotes.slice(0, 6).map(n => HARP_NOTE_NAMES[n.idx]).join(' · ') +
            (this.savedNotes.length > 6 ? ' …' : '')
    }

    getStatus() {
        return {
            ready: this.hasPhrase(),
            count: this.savedNotes.length,
            liveCount: this.liveNotes.length,
            code: this.getCode(),
            label: this.getLabel(),
            replaying: this.replaying,
            fromUrl: this.fromUrl,
            arrivalPending: this.arrivalPending,
            duetPlucks: this.duetPlucks
        }
    }

    startReplay() {
        const src = this.savedNotes.length >= MIN_PHRASE ? this.savedNotes : this.liveNotes
        if (!src.length) return false
        this.arrivalPending = false
        this.duetPlucks = 0
        this.replaying = true
        this._replayList = src.map(n => ({ idx: n.idx, dtMs: n.dtMs }))
        this._replayIdx = 0
        this._replayWait = 0.08
        this.onChange(this.getStatus())
        return true
    }

    stopReplay() {
        if (!this.replaying) return
        this.replaying = false
        this._replayList = []
        this._replayIdx = 0
        this._replayWait = 0
        this.onChange(this.getStatus())
    }

    update(dt, onTriggerNote) {
        if (!this.replaying) return
        this._replayWait -= dt
        while (this.replaying && this._replayWait <= 0) {
            const note = this._replayList[this._replayIdx]
            if (!note) {
                this.stopReplay()
                return
            }
            if (typeof onTriggerNote === 'function') {
                onTriggerNote(note.idx, this._replayIdx, this._replayList.length)
            }
            this._replayIdx++
            if (this._replayIdx >= this._replayList.length) {
                this.stopReplay()
                return
            }
            const next = this._replayList[this._replayIdx]
            this._replayWait += Math.max(0.14, (next.dtMs || 360) / 1000)
        }
    }
}
