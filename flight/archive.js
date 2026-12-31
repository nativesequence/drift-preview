// Local-First Personal Exploration Archive for Things Unimagined · DRIFT.
// Shared seamlessly across Orbital Atlas (/orbit/) and DRIFT MONOLITH (/exhibitions/drift/).
// Persists structured records in localStorage and up to 12 Flight Postcard previews/blobs in
// guarded IndexedDB with graceful localStorage-only fallback. Zero fabricated activity.
import { PASSPORT_STATIONS, SKINS } from './achievements.js'
import { formatRouteTime } from './daily.js'
import { exportPassportSheet } from './capture.js'

const ARCHIVE_KEY = 'tu-drift-archive-v1'
const DAILY_PB_KEY = 'tu-drift-daily-pb-v1'
const IDB_NAME = 'tu-drift-archive-media-v1'
const IDB_STORE = 'postcards'
const MAX_MELODIES = 24
const MAX_SIGNALS = 24
const MAX_POSTCARDS = 12
const MAX_FREE_GHOSTS = 12

export const DISCOVERY_CATALOG = [
    { id: 'spec_shattering', category: 'spectacle', region: 'Meridian Frontier', title: 'The Shattering', desc: 'Fractured the ceramic-and-brass DRIFT Monolith sculpture.' },
    { id: 'spec_reassembly', category: 'spectacle', region: 'Meridian Frontier', title: 'Gravitational Reassembly', desc: 'Pulled shattered Monolith strokes back into luminous order.' },
    { id: 'spec_slingshot', category: 'spectacle', region: 'Meridian Frontier', title: '340+ m/s Singularity Slingshot', desc: 'Curved through the event horizon lens into tangential overdrive.' },
    { id: 'spec_overdrive', category: 'spectacle', region: 'Meridian Frontier', title: 'Resonance Overdrive', desc: 'Aligned all 3 Prism Observatory mirrors to awaken the frontier.' },
    { id: 'spec_kinetic_ring', category: 'spectacle', region: 'Meridian Frontier', title: 'Kinetic Ring Resonance', desc: 'Threaded a precision Arena ring or drift-disarmed a Kinetic Drone.' },
    { id: 'spec_porcelain_entry', category: 'spectacle', region: 'The Porcelain Expanse', title: 'Threshold Crossed', desc: 'Passed through the Ivory Aperture Arch into The Porcelain Expanse.' },
    { id: 'spec_porcelain_awaken', category: 'spectacle', region: 'The Porcelain Expanse', title: 'The Porcelain Expanse Awakened', desc: 'Awakened all 3 Resonance Arches and illuminated the ceramic filigree.' },
    { id: 'spec_ink_entry', category: 'spectacle', region: 'The Ink Sea', title: 'Ink Sea Crossed', desc: 'Passed through the Obsidian Aperture Torii into The Ink Sea.' },
    { id: 'spec_ink_awaken', category: 'spectacle', region: 'The Ink Sea', title: 'The Ink Sea Awakened', desc: 'Awakened all 3 Calligraphic Seals and illuminated the sumi brushwork.' },
    { id: 'lm_monolith', category: 'landmark', region: 'Meridian Frontier', title: '01 · DRIFT Monolith', desc: 'Visited the Origin sculpture.' },
    { id: 'lm_harp', category: 'landmark', region: 'Meridian Frontier', title: '02 · Chromatic Harp', desc: 'Visited the spatial laser string instrument.' },
    { id: 'lm_singularity', category: 'landmark', region: 'Meridian Frontier', title: '03 · Singularity Slingshot', desc: 'Visited the gravitational lens anomaly.' },
    { id: 'lm_prism', category: 'landmark', region: 'Meridian Frontier', title: '04 · Prism Observatory', desc: 'Visited the deep-north refractive observatory.' },
    { id: 'lm_forge', category: 'landmark', region: 'Meridian Frontier', title: '05 · Signal Forge Citadel', desc: 'Visited the orbital sculpture kiln.' },
    { id: 'lm_arena', category: 'landmark', region: 'Meridian Frontier', title: '06 · Sentinel Kinetic Arena', desc: 'Visited the kinetic precision stadium.' },
    { id: 'lm_threshold', category: 'landmark', region: 'Meridian Frontier', title: '07 · Porcelain Threshold', desc: 'Visited the Ivory Aperture Threshold Arch.' },
    { id: 'lm_ink_threshold', category: 'landmark', region: 'Meridian Frontier', title: '08 · Ink Sea Threshold', desc: 'Visited the Obsidian Aperture Torii.' }
]

const FORGE_LABELS = {
    form: { helix: 'Helix', crown: 'Crown', lattice: 'Lattice' },
    chord: { lydian: 'C Lydian', dorian: 'D Dorian', aeolian: 'A Aeolian' },
    palette: { gold: 'Solar Gold', cyan: 'Porcelain Cyan', signal: 'Signal Lime' }
}

function emptyState() {
    return {
        version: 1,
        discoveries: {},
        dailyRuns: {},
        freeGhosts: [],
        melodies: [],
        forgedSignals: [],
        postcards: []
    }
}

function formatDateShort(ms) {
    if (!ms || !Number.isFinite(ms)) return ''
    try {
        const d = new Date(ms)
        return d.toISOString().slice(0, 10)
    } catch {
        return ''
    }
}

function openMediaDb() {
    return new Promise(resolve => {
        if (typeof indexedDB === 'undefined') {
            resolve(null)
            return
        }
        try {
            const req = indexedDB.open(IDB_NAME, 1)
            req.onupgradeneeded = () => {
                const db = req.result
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE, { keyPath: 'id' })
                }
            }
            req.onsuccess = () => resolve(req.result)
            req.onerror = () => resolve(null)
            req.onblocked = () => resolve(null)
        } catch {
            resolve(null)
        }
    })
}

export class ExplorationArchive {
    constructor({ onChange = null } = {}) {
        this.onChange = onChange || (() => {})
        this._dbPromise = null
        this._state = this._load()
        this._syncLegacyDailyPbs()
    }

    _getDb() {
        if (!this._dbPromise) this._dbPromise = openMediaDb()
        return this._dbPromise
    }

    _load() {
        try {
            const raw = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || 'null')
            if (raw && typeof raw === 'object') {
                return {
                    version: 1,
                    discoveries: raw.discoveries && typeof raw.discoveries === 'object' ? raw.discoveries : {},
                    dailyRuns: raw.dailyRuns && typeof raw.dailyRuns === 'object' ? raw.dailyRuns : {},
                    freeGhosts: Array.isArray(raw.freeGhosts) ? raw.freeGhosts : [],
                    melodies: Array.isArray(raw.melodies) ? raw.melodies : [],
                    forgedSignals: Array.isArray(raw.forgedSignals) ? raw.forgedSignals : [],
                    postcards: Array.isArray(raw.postcards) ? raw.postcards : []
                }
            }
        } catch {}
        return emptyState()
    }

    _save() {
        try {
            localStorage.setItem(ARCHIVE_KEY, JSON.stringify(this._state))
        } catch {}
        this.onChange(this.getSummary())
    }

    _syncLegacyDailyPbs() {
        try {
            const legacy = JSON.parse(localStorage.getItem(DAILY_PB_KEY) || '{}')
            if (!legacy || typeof legacy !== 'object') return
            let changed = false
            for (const [seed, rec] of Object.entries(legacy)) {
                if (!rec || typeof rec.timeSec !== 'number') continue
                const cur = this._state.dailyRuns[seed]
                if (!cur || rec.timeSec < cur.timeSec || (!cur.ghostCode && rec.ghostCode)) {
                    this._state.dailyRuns[seed] = {
                        seed,
                        timeSec: +rec.timeSec.toFixed(3),
                        peakSpeed: Math.round(rec.peakSpeed || 0),
                        ghostCode: rec.ghostCode || cur?.ghostCode || null,
                        gateSplits: Array.isArray(rec.gateSplits) ? rec.gateSplits : [],
                        recordedAt: rec.savedAt || cur?.recordedAt || Date.now()
                    }
                    changed = true
                }
            }
            if (changed) this._save()
        } catch {}
    }

    recordDiscovery(id, meta = null) {
        if (!id) return false
        const def = DISCOVERY_CATALOG.find(d => d.id === id)
        if (!def) return false
        const prev = this._state.discoveries[id]
        const isFirst = !prev
        this._state.discoveries[id] = {
            id,
            title: def.title,
            category: def.category,
            region: def.region,
            firstAt: prev ? prev.firstAt : Date.now(),
            lastAt: Date.now(),
            count: (prev ? prev.count : 0) + 1,
            meta: meta || prev?.meta || null
        }
        this._save()
        return isFirst
    }

    hasDiscovery(id) {
        return Boolean(this._state.discoveries[id])
    }

    recordDailyRun({ seed, timeSec, peakSpeed = 0, ghostCode = null, gateSplits = [] }) {
        if (!seed || typeof timeSec !== 'number') return
        const prev = this._state.dailyRuns[seed]
        if (!prev || timeSec <= prev.timeSec) {
            this._state.dailyRuns[seed] = {
                seed,
                timeSec: +timeSec.toFixed(3),
                peakSpeed: Math.round(peakSpeed),
                ghostCode: ghostCode || prev?.ghostCode || null,
                gateSplits: Array.isArray(gateSplits) ? gateSplits.map(v => +v.toFixed(3)) : [],
                recordedAt: Date.now()
            }
        } else if (ghostCode && !prev.ghostCode) {
            prev.ghostCode = ghostCode
        }
        // Keep newest 24 daily seeds
        const keys = Object.keys(this._state.dailyRuns).sort().slice(-24)
        const trimmed = {}
        for (const k of keys) trimmed[k] = this._state.dailyRuns[k]
        this._state.dailyRuns = trimmed
        this._save()
    }

    recordFreeGhost({ code, finishSec = 0, trimName = 'Champagne Brass' }) {
        if (!code) return
        const existingIdx = this._state.freeGhosts.findIndex(g => g.code === code)
        const entry = {
            id: 'gh-' + Date.now().toString(36),
            code,
            finishSec: +Number(finishSec || 0).toFixed(2),
            trimName,
            recordedAt: Date.now()
        }
        if (existingIdx >= 0) this._state.freeGhosts.splice(existingIdx, 1)
        this._state.freeGhosts.unshift(entry)
        this._state.freeGhosts = this._state.freeGhosts.slice(0, MAX_FREE_GHOSTS)
        this._save()
    }

    recordMelody({ code, label, noteCount = 0, source = 'played' }) {
        if (!code || code.length < 8) return
        const idx = this._state.melodies.findIndex(m => m.code === code)
        const entry = {
            code,
            label: label || code,
            noteCount: noteCount || Math.floor(code.length / 2),
            source: source === 'received' ? 'received' : 'played',
            savedAt: Date.now()
        }
        if (idx >= 0) this._state.melodies.splice(idx, 1)
        this._state.melodies.unshift(entry)
        this._state.melodies = this._state.melodies.slice(0, MAX_MELODIES)
        this._save()
    }

    recordForgedSignal({ form = 'helix', chord = 'lydian', palette = 'gold', mode = 'local', count = 1 }) {
        const entry = {
            id: 'sig-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
            form,
            chord,
            palette,
            mode: mode === 'global' ? 'global' : 'local',
            count: Number(count) || 1,
            forgedAt: Date.now()
        }
        this._state.forgedSignals.unshift(entry)
        this._state.forgedSignals = this._state.forgedSignals.slice(0, MAX_SIGNALS)
        this._save()
        return entry
    }

    confirmForgedSignal(id, count) {
        if (!Number.isSafeInteger(count) || count < 1) return
        const entry = this._state.forgedSignals.find(s => s.id === id)
        if (!entry || entry.mode !== 'local') return
        entry.mode = 'global'
        entry.count = count
        this._save()
    }

    async recordPostcard(result) {
        if (!result) return null
        const meta = result.meta || {}
        const id = 'pc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5)
        const entry = {
            id,
            filename: result.filename || 'drift-postcard.png',
            aspect: result.aspect || '16:9',
            title: meta.title || 'DRIFT MONOLITH',
            location: meta.location || 'Meridian Frontier',
            region: meta.region || (meta.title === 'ORBITAL ATLAS' ? 'orbit' : 'meridian'),
            speed: Math.round(meta.speed || 0),
            peakSpeed: Math.round(meta.peakSpeed || 0),
            flow: meta.flow || 1,
            trim: meta.trim || 'Champagne Brass',
            capturedAt: Date.now(),
            hasThumb: Boolean(result.thumbDataUrl || result.blob)
        }

        const removed = []
        this._state.postcards.unshift(entry)
        while (this._state.postcards.length > MAX_POSTCARDS) {
            const old = this._state.postcards.pop()
            if (old) removed.push(old.id)
        }
        this._save()

        // Persist lightweight thumbnail & PNG blob in IndexedDB (fails silently if unavailable)
        const db = await this._getDb()
        if (db) {
            try {
                await new Promise(resolve => {
                    const tx = db.transaction(IDB_STORE, 'readwrite')
                    const store = tx.objectStore(IDB_STORE)
                    store.put({
                        id,
                        thumbDataUrl: result.thumbDataUrl || '',
                        blob: result.blob || null,
                        capturedAt: entry.capturedAt
                    })
                    for (const oldId of removed) store.delete(oldId)
                    tx.oncomplete = () => resolve(true)
                    tx.onerror = () => resolve(false)
                    tx.onabort = () => resolve(false)
                })
            } catch {}
        }
        return entry
    }

    async getPostcardMedia(id) {
        const db = await this._getDb()
        if (!db || !id) return null
        try {
            return await new Promise(resolve => {
                const tx = db.transaction(IDB_STORE, 'readonly')
                const req = tx.objectStore(IDB_STORE).get(id)
                req.onsuccess = () => resolve(req.result || null)
                req.onerror = () => resolve(null)
            })
        } catch {
            return null
        }
    }

    async clearAll() {
        this._state = emptyState()
        try {
            localStorage.removeItem(ARCHIVE_KEY)
            localStorage.removeItem(DAILY_PB_KEY)
        } catch {}
        const db = await this._getDb()
        if (db) {
            try {
                await new Promise(resolve => {
                    const tx = db.transaction(IDB_STORE, 'readwrite')
                    tx.objectStore(IDB_STORE).clear()
                    tx.oncomplete = () => resolve(true)
                    tx.onerror = () => resolve(false)
                    tx.onabort = () => resolve(false)
                })
            } catch {}
        }
        this.onChange(this.getSummary())
    }

    getData() {
        this._syncLegacyDailyPbs()
        return {
            discoveries: this._state.discoveries,
            dailyRuns: Object.values(this._state.dailyRuns).sort((a, b) => (b.seed > a.seed ? 1 : -1)),
            freeGhosts: this._state.freeGhosts.slice(),
            melodies: this._state.melodies.slice(),
            forgedSignals: this._state.forgedSignals.slice(),
            postcards: this._state.postcards.slice()
        }
    }

    getSummary() {
        const d = this.getData()
        return {
            discoveries: Object.keys(d.discoveries).length,
            totalDiscoveries: DISCOVERY_CATALOG.length,
            routes: d.dailyRuns.length + d.freeGhosts.length,
            melodies: d.melodies.length,
            signals: d.forgedSignals.length,
            postcards: d.postcards.length
        }
    }
}

export function formatForgeSigLabel(sig) {
    if (!sig) return 'Helix · C Lydian · Solar Gold'
    const f = FORGE_LABELS.form[sig.form] || 'Helix'
    const c = FORGE_LABELS.chord[sig.chord] || 'C Lydian'
    const p = FORGE_LABELS.palette[sig.palette] || 'Solar Gold'
    return `${f} · ${c} · ${p}`
}

// Curated 5-tab museum Exploration Archive modal renderer (shared across /orbit/ and /exhibitions/drift/)
export function renderArchivePanel({
    archive,
    achievements,
    panelEyebrowEl,
    panelTitleEl,
    panelBodyEl,
    activeTab = 'discoveries',
    confirmClear = false,
    onTabChange = () => {},
    onRaceGhost = () => {},
    onCopyGhostLink = () => {},
    onReplayMelody = () => {},
    onCopyMelodyLink = () => {},
    onEquipSignal = () => {},
    onDownloadPostcard = () => {},
    onClearArchive = () => {},
    onToast = () => {}
}) {
    const data = archive.getData()
    const summary = archive.getSummary()
    const pb = achievements ? achievements.getFlowBest() : { mult: 1 }

    panelEyebrowEl.textContent = `PERSONAL ARCHIVE (KEY J) · LOCAL-FIRST · FLOW PB x${pb.mult}`
    panelTitleEl.textContent = 'Exploration Archive'
    panelBodyEl.replaceChildren()

    const tabs = [
        { id: 'discoveries', label: `Discoveries (${summary.discoveries})` },
        { id: 'routes', label: `Routes (${summary.routes})` },
        { id: 'melodies', label: `Melodies (${summary.melodies})` },
        { id: 'signals', label: `Signals (${summary.signals})` },
        { id: 'postcards', label: `Postcards (${summary.postcards})` }
    ]

    const tabBar = document.createElement('div')
    tabBar.className = 'archive-tabs'
    tabBar.setAttribute('role', 'tablist')
    for (const t of tabs) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'skin-chip archive-tab' + (activeTab === t.id ? ' active' : '')
        b.setAttribute('role', 'tab')
        b.setAttribute('aria-selected', String(activeTab === t.id))
        b.dataset.tab = t.id
        b.textContent = t.label
        b.onclick = () => onTabChange(t.id)
        tabBar.append(b)
    }
    panelBodyEl.append(tabBar)

    // One-tap Shareable Museum Passport Collector Sheet bar (16:9 & 9:16 PNG)
    const passExport = document.createElement('div')
    passExport.className = 'archive-passport-bar'
    const passLbl = document.createElement('small')
    passLbl.textContent = 'COLLECTOR PASSPORT SHEET · PNG'
    const passBtns = document.createElement('div')
    passBtns.className = 'archive-actions'
    const exp169 = document.createElement('button')
    exp169.type = 'button'
    exp169.id = 'exportPassport169'
    exp169.className = 'skin-chip active'
    exp169.textContent = 'Export Passport 16:9'
    exp169.onclick = () => exportPassportSheet({ aspect: '16:9', achievements, archive, onToast })
    const exp916 = document.createElement('button')
    exp916.type = 'button'
    exp916.id = 'exportPassport916'
    exp916.className = 'skin-chip'
    exp916.textContent = 'Export 9:16'
    exp916.onclick = () => exportPassportSheet({ aspect: '9:16', achievements, archive, onToast })
    passBtns.append(exp169, exp916)
    passExport.append(passLbl, passBtns)
    panelBodyEl.append(passExport)

    const content = document.createElement('div')
    content.className = 'archive-section'
    panelBodyEl.append(content)

    if (activeTab === 'discoveries') {
        const note = document.createElement('p')
        note.className = 'panel-desc archive-note'
        note.textContent = 'Recorded locally from your real flights across Meridian Frontier, The Porcelain Expanse, The Ink Sea, and Orbital Atlas.'
        content.append(note)

        const specHdr = document.createElement('div')
        specHdr.className = 'archive-subhead'
        specHdr.textContent = `SPECTACLES & LANDMARKS (${summary.discoveries} / ${summary.totalDiscoveries})`
        content.append(specHdr)

        for (const item of DISCOVERY_CATALOG) {
            const rec = data.discoveries[item.id]
            const row = document.createElement('div')
            row.className = 'row archive-item'
            const when = rec ? `${formatDateShort(rec.firstAt)}${rec.count > 1 ? ` · ${rec.count}x` : ''}` : 'UNDISCOVERED'
            row.innerHTML =
                `<small>${item.region.toUpperCase()} · ${when}</small>` +
                `<span class="row-title" style="opacity:${rec ? 1 : 0.48}">${item.title}</span>` +
                `<span class="row-badge" style="color:${rec ? '#c7da58' : '#96958c'}">${rec ? 'LOGGED ✓' : '-'}</span>` +
                `<small class="archive-desc">${item.desc}</small>`
            content.append(row)
        }

        if (achievements) {
            const passHdr = document.createElement('div')
            passHdr.className = 'archive-subhead'
            passHdr.textContent = `ORBITAL ATLAS PASSPORT (${achievements.passport.size} / ${PASSPORT_STATIONS.length})`
            content.append(passHdr)

            for (const st of PASSPORT_STATIONS) {
                const stamped = achievements.hasPassport(st.id)
                const skin = st.trimId ? SKINS.find(s => s.id === st.trimId) : null
                const row = document.createElement('div')
                row.className = 'row archive-item'
                row.innerHTML =
                    `<small>EXHIBITION ${st.edition}${skin ? ` · TRIM: ${skin.name}` : ' · FRONTIER'}</small>` +
                    `<span class="row-title" style="opacity:${stamped ? 1 : 0.48}">${st.name}</span>` +
                    `<span class="row-badge" style="color:${stamped ? '#6bf2b2' : '#96958c'}">${stamped ? 'STAMPED ✓' : '-'}</span>`
                content.append(row)
            }
        }
    } else if (activeTab === 'routes') {
        if (!data.dailyRuns.length && !data.freeGhosts.length) {
            const empty = document.createElement('p')
            empty.className = 'panel-desc'
            empty.textContent = 'No Daily Route Personal Bests or Ghost trails recorded yet. Fly today\'s 6-gate Daily Meridian Route from the Sector Map to log your first run.'
            content.append(empty)
        } else {
            if (data.dailyRuns.length) {
                const hdr = document.createElement('div')
                hdr.className = 'archive-subhead'
                hdr.textContent = 'DAILY SEEDED MERIDIAN ROUTES'
                content.append(hdr)
                for (const r of data.dailyRuns) {
                    const card = document.createElement('div')
                    card.className = 'archive-card'
                    card.innerHTML =
                        `<div class="archive-card-head"><small>DAILY ${r.seed} · PEAK ${r.peakSpeed} M/S</small><strong>${formatRouteTime(r.timeSec)}</strong></div>`
                    const acts = document.createElement('div')
                    acts.className = 'archive-actions'
                    const raceBtn = document.createElement('button')
                    raceBtn.type = 'button'
                    raceBtn.className = 'skin-chip active'
                    raceBtn.textContent = r.ghostCode ? 'Race Ghost ->' : 'Fly Route ->'
                    raceBtn.onclick = () => onRaceGhost({ seed: r.seed, ghostCode: r.ghostCode })
                    acts.append(raceBtn)
                    if (r.ghostCode) {
                        const copyBtn = document.createElement('button')
                        copyBtn.type = 'button'
                        copyBtn.className = 'skin-chip'
                        copyBtn.textContent = 'Copy Challenge Link'
                        copyBtn.onclick = () => onCopyGhostLink({ seed: r.seed, ghostCode: r.ghostCode })
                        acts.append(copyBtn)
                    }
                    card.append(acts)
                    content.append(card)
                }
            }
            if (data.freeGhosts.length) {
                const hdr = document.createElement('div')
                hdr.className = 'archive-subhead'
                hdr.textContent = 'SAVED FREE-FLIGHT GHOSTS'
                content.append(hdr)
                for (const g of data.freeGhosts) {
                    const card = document.createElement('div')
                    card.className = 'archive-card'
                    card.innerHTML =
                        `<div class="archive-card-head"><small>${formatDateShort(g.recordedAt)} · ${g.trimName.toUpperCase()}</small><strong>${formatRouteTime(g.finishSec)}</strong></div>`
                    const acts = document.createElement('div')
                    acts.className = 'archive-actions'
                    const raceBtn = document.createElement('button')
                    raceBtn.type = 'button'
                    raceBtn.className = 'skin-chip active'
                    raceBtn.textContent = 'Fly With Ghost ->'
                    raceBtn.onclick = () => onRaceGhost({ seed: null, ghostCode: g.code })
                    const copyBtn = document.createElement('button')
                    copyBtn.type = 'button'
                    copyBtn.className = 'skin-chip'
                    copyBtn.textContent = 'Copy Ghost Link'
                    copyBtn.onclick = () => onCopyGhostLink({ seed: null, ghostCode: g.code })
                    acts.append(raceBtn, copyBtn)
                    card.append(acts)
                    content.append(card)
                }
            }
        }
    } else if (activeTab === 'melodies') {
        if (!data.melodies.length) {
            const empty = document.createElement('p')
            empty.className = 'panel-desc'
            empty.textContent = 'No Chromatic Harp melodies archived yet. Fly through 4 or more laser strings at the Chromatic Harp to capture and share a Sky Melody.'
            content.append(empty)
        } else {
            for (const m of data.melodies) {
                const card = document.createElement('div')
                card.className = 'archive-card'
                card.innerHTML =
                    `<div class="archive-card-head"><small>${m.source === 'received' ? 'RECEIVED DUET' : 'CAPTURED PHRASE'} · ${formatDateShort(m.savedAt)} · ${m.noteCount} NOTES</small><strong>♪ ${m.label}</strong></div>`
                const acts = document.createElement('div')
                acts.className = 'archive-actions'
                const playBtn = document.createElement('button')
                playBtn.type = 'button'
                playBtn.className = 'skin-chip active'
                playBtn.textContent = 'Replay at Harp ♪'
                playBtn.onclick = () => onReplayMelody(m)
                const copyBtn = document.createElement('button')
                copyBtn.type = 'button'
                copyBtn.className = 'skin-chip'
                copyBtn.textContent = 'Copy ?melody= Link'
                copyBtn.onclick = () => onCopyMelodyLink(m)
                acts.append(playBtn, copyBtn)
                card.append(acts)
                content.append(card)
            }
        }
    } else if (activeTab === 'signals') {
        if (!data.forgedSignals.length) {
            const empty = document.createElement('p')
            empty.className = 'panel-desc'
            empty.textContent = 'No Signal Forge sculptures logged yet. Fly to the Signal Forge Citadel (Southeast) to compose a Form, Chord, and Palette and ignite a rising sculpture.'
            content.append(empty)
        } else {
            for (const s of data.forgedSignals) {
                const card = document.createElement('div')
                card.className = 'archive-card'
                const modeLbl = s.mode === 'global' ? `SHARED SKY ECHO #${s.count}` : `LOCAL HEARTH #${s.count}`
                card.innerHTML =
                    `<div class="archive-card-head"><small>${modeLbl} · ${formatDateShort(s.forgedAt)}</small><strong>${formatForgeSigLabel(s)}</strong></div>`
                const acts = document.createElement('div')
                acts.className = 'archive-actions'
                const eqBtn = document.createElement('button')
                eqBtn.type = 'button'
                eqBtn.className = 'skin-chip active'
                eqBtn.textContent = 'Equip Signature ->'
                eqBtn.onclick = () => onEquipSignal(s)
                acts.append(eqBtn)
                card.append(acts)
                content.append(card)
            }
        }
    } else if (activeTab === 'postcards') {
        if (!data.postcards.length) {
            const empty = document.createElement('p')
            empty.className = 'panel-desc'
            empty.textContent = 'No Flight Postcards captured yet. Press K (or open Capture & Share Studio) in Orbital Atlas, Meridian Frontier, The Porcelain Expanse, or The Ink Sea to archive a postcard.'
            content.append(empty)
        } else {
            const grid = document.createElement('div')
            grid.className = 'postcard-list'
            content.append(grid)

            for (const pc of data.postcards) {
                const card = document.createElement('div')
                card.className = 'archive-card postcard-card'
                const thumbWrap = document.createElement('div')
                thumbWrap.className = 'postcard-thumb'
                thumbWrap.textContent = `${pc.aspect} PNG`

                const info = document.createElement('div')
                info.className = 'postcard-meta'
                info.innerHTML =
                    `<small>${formatDateShort(pc.capturedAt)} · ${pc.aspect} · PEAK ${pc.peakSpeed} M/S${pc.flow > 1 ? ` · FLOW x${pc.flow}` : ''}</small>` +
                    `<strong>${pc.title}</strong>` +
                    `<small class="archive-desc">${pc.location} · ${pc.trim}</small>`

                const dlBtn = document.createElement('button')
                dlBtn.type = 'button'
                dlBtn.className = 'skin-chip'
                dlBtn.textContent = 'Download PNG'
                dlBtn.onclick = async () => {
                    const media = await archive.getPostcardMedia(pc.id)
                    if (media?.blob) {
                        const url = URL.createObjectURL(media.blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = pc.filename
                        document.body.append(a)
                        a.click()
                        a.remove()
                        setTimeout(() => URL.revokeObjectURL(url), 5000)
                        onToast(`DOWNLOADED · ${pc.filename}`)
                        onDownloadPostcard(pc)
                    } else if (media?.thumbDataUrl) {
                        const a = document.createElement('a')
                        a.href = media.thumbDataUrl
                        a.download = pc.filename.replace(/\.png$/i, '-preview.jpg')
                        document.body.append(a)
                        a.click()
                        a.remove()
                        onToast('POSTCARD PREVIEW SAVED')
                    } else {
                        onToast('IMAGE PREVIEW UNAVAILABLE IN THIS BROWSER')
                    }
                }
                info.append(dlBtn)
                card.append(thumbWrap, info)
                grid.append(card)

                // Async load cached thumbnail preview from IndexedDB (never blocks modal render)
                archive.getPostcardMedia(pc.id).then(media => {
                    if (media?.thumbDataUrl && thumbWrap.isConnected) {
                        const img = document.createElement('img')
                        img.src = media.thumbDataUrl
                        img.alt = `${pc.title} Flight Postcard`
                        thumbWrap.replaceChildren(img)
                    }
                }).catch(() => {})
            }
        }
    }

    // Honest local privacy footer with two-step confirm (zero blocking window.confirm popups)
    const footer = document.createElement('div')
    footer.className = 'archive-footer'
    const privNote = document.createElement('small')
    privNote.textContent = 'STORED ONLY ON THIS DEVICE (LOCALSTORAGE + INDEXEDDB)'
    const clearBtn = document.createElement('button')
    clearBtn.type = 'button'
    clearBtn.id = 'archiveClearBtn'
    clearBtn.className = 'skin-chip archive-danger' + (confirmClear ? ' active' : '')
    clearBtn.textContent = confirmClear ? 'Confirm Clear Archive' : 'Clear Local Archive'
    clearBtn.onclick = () => onClearArchive(confirmClear)
    footer.append(privNote, clearBtn)
    panelBodyEl.append(footer)
}
