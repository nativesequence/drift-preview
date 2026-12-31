// Browser-Realistic Capture Ladder, DRIFT Director & Museum Passport Sheet for Things Unimagined · DRIFT.
// Tier 1: Synchronous same-tick Flight Postcard PNG (16:9 & 9:16) with Aperture typography (100% cross-browser).
// Tier 2: 8-second MediaRecorder clip capture (canvas.captureStream + DriftAudio tap) + Director slow-mo/framing.
// Tier 3: Clean Cinema Mode fallback (HUD hide + optional 9:16 guides + 2s corner hint) for constrained iOS Safari.
import { HULLS, PASSPORT_STATIONS, SKINS } from './achievements.js'
import { formatRouteTime } from './daily.js'

export async function shareOrCopyUrl({ url, title = 'Things Unimagined · DRIFT', text = '' }) {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
            await navigator.share({ title, text, url })
            return { method: 'share', ok: true }
        } catch (err) {
            if (err && err.name === 'AbortError') return { method: 'cancelled', ok: false }
        }
    }
    try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(url)
            return { method: 'clipboard', ok: true }
        }
    } catch {}
    try {
        const ta = document.createElement('textarea')
        ta.value = url
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.append(ta)
        ta.select()
        const copied = document.execCommand('copy')
        ta.remove()
        if (copied) return { method: 'clipboard', ok: true }
    } catch {}
    return { method: 'none', ok: false }
}

function detectRecorderMime() {
    if (typeof MediaRecorder === 'undefined') return null
    const candidates = [
        'video/mp4;codecs=avc1',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp8',
        'video/webm'
    ]
    for (const mime of candidates) {
        try {
            if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
                return mime
            }
        } catch {}
    }
    return ''
}

function drawApertureMark(ctx, x, y, size) {
    const brandImg = document.querySelector('.brand-icon')
    if (brandImg && brandImg.complete && brandImg.naturalWidth > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, y, size, size, size * 0.16)
        ctx.clip()
        ctx.drawImage(brandImg, x, y, size, size)
        ctx.restore()
        ctx.strokeStyle = 'rgba(241, 238, 231, 0.24)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.roundRect(x, y, size, size, size * 0.16)
        ctx.stroke()
        return
    }
    // Exact fallback matching web/aperture.svg geometry (viewBox 198 232 143 143)
    ctx.save()
    ctx.translate(x, y)
    const s = size / 143
    ctx.scale(s, s)
    ctx.translate(-198, -232)
    ctx.fillStyle = '#05070a'
    ctx.beginPath()
    ctx.roundRect(198, 232, 143, 143, 22)
    ctx.fill()
    ctx.save()
    ctx.translate(0, 608)
    ctx.scale(0.1, -0.1)
    ctx.fillStyle = '#f1eee7'
    if (typeof Path2D !== 'undefined') {
        ctx.fill(new Path2D('M2105 600 H2520 V2619.1868 A465 465 0 0 0 2520 3480.8132 V5480 H2105 Z'))
        ctx.fill(new Path2D('M3285 600 H2870 V2619.1868 A465 465 0 0 1 2870 3480.8132 V5480 H3285 Z'))
    }
    ctx.beginPath()
    ctx.arc(2695, 3050, 310, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.restore()
}

// Draw immediately after renderer.render, before the GPU drawing buffer is
// discarded. A lower anchor keeps the ship in landscape crops on tall phones.
export function drawFlightFrame(ctx, source, anchorY = 0.5) {
    const { width, height } = ctx.canvas
    const scale = Math.max(width / source.width, height / source.height)
    const w = width / scale
    const h = height / scale
    ctx.drawImage(source, (source.width - w) / 2, (source.height - h) * anchorY,
        w, h, 0, 0, width, height)
}

// A busy device may emit audio chunks before the video encoder has delivered
// its first frame. Check the container before offering it for download.
function hasVideoTrack(blob) {
    return new Promise(resolve => {
        const preview = document.createElement('video')
        const url = URL.createObjectURL(blob)
        const finish = () => {
            clearTimeout(timeout)
            preview.onloadedmetadata = preview.onerror = null
            URL.revokeObjectURL(url)
            resolve(preview.videoWidth > 0 && preview.videoHeight > 0)
        }
        const timeout = setTimeout(finish, 5000)
        preview.preload = 'metadata'
        preview.onloadedmetadata = preview.onerror = finish
        preview.src = url
    })
}

export class CaptureController {
    constructor({
        canvas,
        audio = null,
        chaseCam = null,
        surface = 'drift',
        getMeta = () => ({}),
        onToast = () => {},
        onStateChange = () => {},
        onPostcardCaptured = () => {}
    }) {
        this.canvas = canvas
        this.audio = audio
        this.chaseCam = chaseCam
        this.surface = surface
        this.getMeta = getMeta
        this.onToast = onToast
        this.onStateChange = onStateChange
        this.onPostcardCaptured = onPostcardCaptured

        this.aspect = '16:9' // '16:9' | '9:16'
        this.slowMo = false
        this.directorFraming = false
        this.cinemaMode = false
        this.cinemaGuides = false

        // Tier 1 same-tick postcard queue
        this._pendingShot = null
        this.lastPostcard = null

        // Tier 2 MediaRecorder clip state
        this.clipSupported = Boolean(
            canvas &&
            typeof canvas.captureStream === 'function' &&
            typeof MediaRecorder !== 'undefined' &&
            detectRecorderMime() !== null
        )
        this.clipMime = this.clipSupported ? detectRecorderMime() : null
        this._clip = null
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.stopClip()
        })
        window.addEventListener('pagehide', () => {
            if (this._clip) this._cleanupClip(this._clip)
        })

        // Cinema mode exit tap tracking
        this._cinemaHintTimer = null
        this._tapStart = null

        this._installOverlays()
        this._installCinemaHandlers()
    }

    _installOverlays() {
        // Recording status pill (direct child of body -> auto-hidden under html.tu-window)
        const rec = document.createElement('button')
        rec.id = 'recIndicator'
        rec.type = 'button'
        rec.className = 'rec-pill'
        rec.hidden = true
        rec.title = 'Stop recording clip'
        rec.innerHTML = '<i class="rec-dot"></i><span id="recText">REC 0.0s / 8s</span>'
        rec.onclick = () => this.stopClip()
        document.body.append(rec)
        this.recEl = rec
        this.recTextEl = rec.querySelector('#recText')

        // Clean Cinema Mode temporary corner hint (auto-fades after 2.2s)
        const hint = document.createElement('div')
        hint.id = 'cinemaHint'
        hint.className = 'cinema-hint'
        hint.setAttribute('aria-live', 'polite')
        hint.textContent = 'CINEMA MODE · TAP OR PRESS H TO EXIT'
        document.body.append(hint)
        this.cinemaHintEl = hint

        // Subtle 9:16 safe-frame vertical cinema guides (only visible in Cinema Mode with 9:16 guides active)
        const guides = document.createElement('div')
        guides.id = 'cinemaGuides'
        guides.className = 'cinema-guides'
        guides.setAttribute('aria-hidden', 'true')
        guides.innerHTML = '<div class="cinema-frame-916"></div>'
        document.body.append(guides)
        this.cinemaGuidesEl = guides
    }

    _installCinemaHandlers() {
        if (!this.canvas) return
        this.canvas.addEventListener('pointerdown', e => {
            if (!this.cinemaMode) return
            this._tapStart = { x: e.clientX, y: e.clientY, t: performance.now() }
        }, { passive: true })
        this.canvas.addEventListener('pointerup', e => {
            if (!this.cinemaMode || !this._tapStart) return
            const dt = performance.now() - this._tapStart.t
            const dist = Math.hypot(e.clientX - this._tapStart.x, e.clientY - this._tapStart.y)
            this._tapStart = null
            if (dt < 260 && dist < 12) {
                this.setCinemaMode(false)
            }
        }, { passive: true })
    }

    setAspect(aspect) {
        this.aspect = aspect === '9:16' ? '9:16' : '16:9'
        if (this.cinemaMode) {
            document.body.classList.toggle('cinema-guide-916', this.aspect === '9:16' && this.cinemaGuides)
        }
        this.onStateChange(this.getStatus())
        return this.aspect
    }

    setSlowMo(on) {
        this.slowMo = Boolean(on)
        this.onStateChange(this.getStatus())
        return this.slowMo
    }

    toggleSlowMo() {
        return this.setSlowMo(!this.slowMo)
    }

    setDirectorFraming(on) {
        this.directorFraming = Boolean(on)
        if (this.chaseCam && typeof this.chaseCam.setDirectorMode === 'function') {
            this.chaseCam.setDirectorMode(this.directorFraming)
        }
        this.onStateChange(this.getStatus())
        return this.directorFraming
    }

    toggleDirectorFraming() {
        return this.setDirectorFraming(!this.directorFraming)
    }

    getTimeScale(disallowSlowMo = false) {
        if (disallowSlowMo || !this.slowMo) return 1.0
        return 0.45
    }

    setCinemaMode(on, { guides916 = null } = {}) {
        const next = Boolean(on)
        if (guides916 !== null) this.cinemaGuides = Boolean(guides916)
        this.cinemaMode = next
        document.body.classList.toggle('cinema-mode', next)
        document.body.classList.toggle('cinema-guide-916', next && (this.cinemaGuides || this.aspect === '9:16'))
        clearTimeout(this._cinemaHintTimer)
        if (next) {
            this.cinemaHintEl.textContent = 'CINEMA MODE · TAP OR PRESS H TO EXIT'
            this.cinemaHintEl.classList.add('show')
            this._cinemaHintTimer = setTimeout(() => {
                this.cinemaHintEl.classList.remove('show')
            }, 2200)
        } else {
            this.cinemaHintEl.classList.remove('show')
            this.onToast('HUD RESTORED')
        }
        this.onStateChange(this.getStatus())
        return next
    }

    toggleCinemaMode() {
        return this.setCinemaMode(!this.cinemaMode)
    }

    // Tier 1: Queue synchronous same-tick Flight Postcard PNG capture
    // Runs compositing immediately after renderer.render(scene, camera) inside frame()
    capturePostcard({ aspect = this.aspect, share = true, download = true, extraMeta = null } = {}) {
        const chosenAspect = aspect === '9:16' ? '9:16' : '16:9'
        const fontReady = (() => {
            try {
                if (document.fonts && typeof document.fonts.load === 'function') {
                    return Promise.race([
                        document.fonts.load('400 72px "The Aperture"').catch(() => {}),
                        new Promise(r => setTimeout(r, 250))
                    ])
                }
            } catch {}
            return Promise.resolve()
        })()

        return fontReady.then(() => new Promise((resolve, reject) => {
            this._pendingShot = { aspect: chosenAspect, share, download, extraMeta, resolve, reject }
        }))
    }

    // MUST be called synchronously right after renderer.render(scene, camera) inside rAF
    onPostRender() {
        if (!this._clip && !this._pendingShot) return
        const chase = this.chaseCam?.mode === 'chase' || this.chaseCam?.mode === 'tight'
        const anchorY = chase ? 0.625 : 0.5
        if (this._clip) this._drawClipFrame(this._clip, anchorY)
        const req = this._pendingShot
        if (!req) return
        this._pendingShot = null

        try {
            const meta = { ...this.getMeta(), ...(req.extraMeta || {}) }
            const isVertical = req.aspect === '9:16'
            const outW = isVertical ? 900 : 1600
            const outH = isVertical ? 1600 : 900

            const off = document.createElement('canvas')
            off.width = outW
            off.height = outH
            const ctx = off.getContext('2d')

            // Deep Ink fallback background
            ctx.fillStyle = '#0b0b0a'
            ctx.fillRect(0, 0, outW, outH)

            drawFlightFrame(ctx, this.canvas, anchorY)

            // Subtle museum atmospheric framing gradients
            const topGrad = ctx.createLinearGradient(0, 0, 0, outH * 0.22)
            topGrad.addColorStop(0, 'rgba(11, 11, 10, 0.72)')
            topGrad.addColorStop(1, 'rgba(11, 11, 10, 0)')
            ctx.fillStyle = topGrad
            ctx.fillRect(0, 0, outW, outH * 0.22)

            const botGrad = ctx.createLinearGradient(0, outH * 0.68, 0, outH)
            botGrad.addColorStop(0, 'rgba(11, 11, 10, 0)')
            botGrad.addColorStop(0.62, 'rgba(11, 11, 10, 0.66)')
            botGrad.addColorStop(1, 'rgba(11, 11, 10, 0.92)')
            ctx.fillStyle = botGrad
            ctx.fillRect(0, outH * 0.68, outW, outH * 0.32)

            // Restrained architectural hairline inset + Signal corner ticks
            const pad = isVertical ? 38 : 42
            ctx.strokeStyle = 'rgba(241, 238, 231, 0.2)'
            ctx.lineWidth = 1.25
            ctx.strokeRect(pad, pad, outW - pad * 2, outH - pad * 2)

            const tick = 16
            ctx.strokeStyle = '#c7da58'
            ctx.lineWidth = 2.2
            const corners = [
                [pad, pad, 1, 1],
                [outW - pad, pad, -1, 1],
                [pad, outH - pad, 1, -1],
                [outW - pad, outH - pad, -1, -1]
            ]
            for (const [cx, cy, dx, dy] of corners) {
                ctx.beginPath()
                ctx.moveTo(cx, cy + dy * tick)
                ctx.lineTo(cx, cy)
                ctx.lineTo(cx + dx * tick, cy)
                ctx.stroke()
            }

            const innerPad = pad + (isVertical ? 26 : 30)
            const mono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace'
            const displayFont = '"The Aperture", "The Aperture Fallback", Pally, system-ui, sans-serif'

            // Top-left: exact Aperture mark + Things Unimagined header
            const markSize = isVertical ? 42 : 44
            drawApertureMark(ctx, innerPad, innerPad, markSize)
            ctx.save()
            ctx.shadowColor = 'rgba(5, 7, 10, 0.9)'
            ctx.shadowBlur = 10
            ctx.textBaseline = 'top'
            ctx.textAlign = 'left'
            ctx.fillStyle = '#f1eee7'
            ctx.font = `600 ${isVertical ? 14 : 15}px ${mono}`
            ctx.fillText('THINGS UNIMAGINED', innerPad + markSize + 14, innerPad + 4)
            ctx.fillStyle = 'rgba(241, 238, 231, 0.78)'
            ctx.font = `500 ${isVertical ? 12 : 12.5}px ${mono}`
            ctx.fillText((meta.kicker || (this.surface === 'drift' ? 'EXHIBITION 002 · MERIDIAN FRONTIER' : 'SPATIAL FLIGHT MODE')).toUpperCase(), innerPad + markSize + 14, innerPad + 24)

            // Top-right: telemetry stack
            const topStats = []
            if (meta.speed != null) topStats.push(`SPEED ${Math.round(meta.speed)} M/S`)
            if (meta.peakSpeed != null && meta.peakSpeed > (meta.speed || 0) + 15) topStats.push(`PEAK ${Math.round(meta.peakSpeed)} M/S`)
            if (meta.flow && meta.flow > 1) topStats.push(`FLOW x${meta.flow}`)
            if (meta.dailySeed) topStats.push(`DAILY ${meta.dailySeed}`)
            if (meta.passport) topStats.push(`PASSPORT ${meta.passport}`)
            if (meta.trim) topStats.push(`TRIM: ${meta.trim.toUpperCase()}`)

            ctx.textAlign = 'right'
            const topLines = topStats.slice(0, isVertical ? 3 : 2)
            topLines.forEach((line, i) => {
                ctx.fillStyle = i === 0 ? '#c7da58' : 'rgba(241, 238, 231, 0.84)'
                ctx.font = `600 ${isVertical ? 12.5 : 13}px ${mono}`
                ctx.fillText(line, outW - innerPad, innerPad + 4 + i * 20)
            })
            ctx.restore()

            // Bottom-left: work title in The Aperture + location / melody / daily time
            const titleText = (meta.title || (this.surface === 'drift' ? 'DRIFT MONOLITH' : 'ORBITAL ATLAS')).toUpperCase()
            const titleSize = isVertical ? 64 : 74
            const bottomBase = outH - innerPad
            ctx.textAlign = 'left'
            ctx.textBaseline = 'bottom'

            const detailParts = []
            if (meta.location) {
                const locUp = meta.location.toUpperCase()
                detailParts.push(locUp === titleText ? 'ORIGIN SECTOR · MERIDIAN FRONTIER' : locUp)
            }
            if (meta.dailyTime) detailParts.push(`TIME ${meta.dailyTime}`)
            if (meta.melodyLabel) detailParts.push(`MELODY ${meta.melodyLabel}`)
            if (meta.overdrive) detailParts.push('RESONANCE OVERDRIVE')
            const detailLine = detailParts.join(' · ') || (this.surface === 'drift' ? 'MERIDIAN FRONTIER' : 'ORBITAL CORRIDOR')

            ctx.fillStyle = '#c7da58'
            ctx.font = `600 ${isVertical ? 13.5 : 14.5}px ${mono}`
            ctx.fillText(detailLine.slice(0, isVertical ? 54 : 78), innerPad, bottomBase - (isVertical ? 42 : 4))

            ctx.fillStyle = '#f1eee7'
            ctx.font = `400 ${titleSize}px ${displayFont}`
            ctx.fillText(titleText, innerPad, bottomBase - (isVertical ? 66 : 30))

            // Bottom-right: canonical Things Unimagined museum stamp
            ctx.textAlign = isVertical ? 'left' : 'right'
            const stampX = isVertical ? innerPad : outW - innerPad
            ctx.fillStyle = '#f1eee7'
            ctx.font = `600 ${isVertical ? 13 : 14}px ${mono}`
            ctx.fillText('thingsunimagined.com', stampX, bottomBase - (isVertical ? 18 : 22))
            ctx.fillStyle = 'rgba(241, 238, 231, 0.62)'
            ctx.font = `500 ${isVertical ? 11.5 : 12}px ${mono}`
            const routePath = meta.deepPath || (this.surface === 'drift' ? '/exhibitions/drift/' : '/orbit/')
            ctx.fillText(routePath.slice(0, 48), stampX, bottomBase)

            const slugBase = meta.region === 'porcelain'
                ? 'porcelain-expanse'
                : meta.region === 'ink'
                    ? 'ink-sea'
                    : (this.surface === 'drift' ? 'drift-monolith' : 'orbital-atlas')
            const filename = `${slugBase}-${req.aspect.replace(':', 'x')}-${new Date().toISOString().slice(0, 10)}.png`
            const dataUrl = off.toDataURL('image/png')

            // Compact preview thumbnail for local-first Exploration Archive
            let thumbDataUrl = ''
            try {
                const thumbW = isVertical ? 216 : 320
                const thumbH = isVertical ? 384 : 180
                const tCanvas = document.createElement('canvas')
                tCanvas.width = thumbW
                tCanvas.height = thumbH
                const tCtx = tCanvas.getContext('2d')
                tCtx.drawImage(off, 0, 0, thumbW, thumbH)
                thumbDataUrl = tCanvas.toDataURL('image/jpeg', 0.78)
            } catch {}

            off.toBlob(async blob => {
                const result = {
                    blob,
                    dataUrl,
                    thumbDataUrl,
                    width: outW,
                    height: outH,
                    aspect: req.aspect,
                    filename,
                    meta
                }
                this.lastPostcard = result
                try { this.onPostcardCaptured(result) } catch {}

                if (blob && (req.share || req.download)) {
                    let shared = false
                    if (req.share && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
                        try {
                            const file = new File([blob], filename, { type: 'image/png' })
                            if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                                await navigator.share({
                                    title: `${titleText} - Things Unimagined`,
                                    text: `${titleText} · ${detailLine}`,
                                    files: [file]
                                })
                                shared = true
                                this.onToast('FLIGHT POSTCARD SHARED')
                            }
                        } catch (err) {
                            if (err && err.name === 'AbortError') {
                                shared = true
                            }
                        }
                    }
                    if (!shared && req.download) {
                        const objUrl = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = objUrl
                        a.download = filename
                        document.body.append(a)
                        a.click()
                        a.remove()
                        setTimeout(() => URL.revokeObjectURL(objUrl), 5000)
                        this.onToast(`POSTCARD SAVED · ${req.aspect} PNG`)
                    }
                }
                this.onStateChange(this.getStatus())
                req.resolve(result)
            }, 'image/png')
        } catch (err) {
            req.reject(err)
        }
    }

    // Tier 2. A dedicated canvas locks the encoded dimensions across window
    // resizes and orientation changes without resizing the live renderer.
    get recording() {
        return Boolean(this._clip)
    }

    startClip(durationSec = 8) {
        if (this.recording) return false
        if (!this.clipSupported) {
            this.onToast('VIDEO EXPORT UNAVAILABLE · USE CINEMA MODE')
            return false
        }
        const clip = {
            aspect: this.aspect,
            duration: Math.max(3, Math.min(12, Number(durationSec) || 8)),
            chunks: [],
            started: false,
            stopping: false,
            nextFrame: 0
        }
        this._clip = clip
        try {
            const out = document.createElement('canvas')
            out.width = clip.aspect === '9:16' ? 720 : 1280
            out.height = clip.aspect === '9:16' ? 1280 : 720
            clip.ctx = out.getContext('2d', { alpha: false })
            if (!clip.ctx) throw new Error('No capture context')
            clip.stream = out.captureStream(30)
            clip.track = clip.stream.getVideoTracks()[0]
            if (!clip.track) throw new Error('No video track')
            // The synth owns its output. Stop only our private clones.
            const mix = this.audio?.getCaptureStream?.()
            for (const track of mix?.getAudioTracks() || []) clip.stream.addTrack(track.clone())

            const opts = { videoBitsPerSecond: 4_500_000 }
            if (this.clipMime) opts.mimeType = this.clipMime
            const rec = clip.recorder = new MediaRecorder(clip.stream, opts)
            rec.ondataavailable = e => {
                if (e.data?.size) clip.chunks.push(e.data)
            }
            rec.onstop = () => this._finishClip(clip)
            rec.onerror = () => this._failClip(clip)
            this.recEl.hidden = false
            this.recTextEl.textContent = `REC · ${clip.aspect}`
            // Do not start the recorder or duration clock on a blank frame.
            clip.timer = setTimeout(() => this._failClip(clip), 12000)
            this.onToast(`RECORDING ${clip.duration}S · ${clip.aspect}`)
            this.onStateChange(this.getStatus())
            return true
        } catch {
            this._failClip(clip)
            return false
        }
    }

    _drawClipFrame(clip, anchorY) {
        const now = performance.now()
        if (clip.stopping || now < clip.nextFrame || !this.canvas.width || !this.canvas.height) return
        try {
            drawFlightFrame(clip.ctx, this.canvas, anchorY)
            clip.nextFrame = (now - clip.nextFrame > 1000 / 30 ? now : clip.nextFrame) + 1000 / 30
            if (!clip.started) {
                clip.recorder.start(250)
                clip.started = true
                clip.startMs = now
                clearTimeout(clip.timer)
                clip.timer = setTimeout(() => this.stopClip(), clip.duration * 1000)
            }
            clip.track.requestFrame?.()
            const elapsed = ((now - clip.startMs) / 1000).toFixed(1)
            if (elapsed !== clip.displayed) {
                this.recTextEl.textContent = `REC ${elapsed}s / ${clip.duration}s · ${clip.aspect}`
                clip.displayed = elapsed
            }
        } catch {
            this._failClip(clip)
        }
    }

    stopClip() {
        const clip = this._clip
        if (!clip || clip.stopping) return
        if (!clip.started) return this._cleanupClip(clip)
        clip.stopping = true
        clearTimeout(clip.timer)
        clip.timer = setTimeout(() => this._failClip(clip), 5000)
        try {
            if (clip.recorder.state !== 'inactive') clip.recorder.stop()
        } catch {
            this._failClip(clip)
        }
    }

    _failClip(clip) {
        if (this._clip !== clip) return
        this._cleanupClip(clip)
        this.onToast('CLIP EXPORT FAILED · USE CINEMA MODE')
    }

    _cleanupClip(clip) {
        clearTimeout(clip.timer)
        const rec = clip.recorder
        if (rec) {
            rec.ondataavailable = rec.onstop = rec.onerror = null
            try { if (rec.state !== 'inactive') rec.stop() } catch {}
        }
        for (const track of clip.stream?.getTracks() || []) track.stop()
        if (clip.ctx) clip.ctx.canvas.width = 0
        this._clip = null
        this.recEl.hidden = true
        this.onStateChange(this.getStatus())
    }

    async _finishClip(clip) {
        if (this._clip !== clip) return
        if (!clip.chunks.length) return this._failClip(clip)
        const mime = clip.recorder.mimeType || clip.chunks[0].type || this.clipMime || 'video/webm'
        const ext = mime.includes('mp4') ? 'mp4' : 'webm'
        const blob = new Blob(clip.chunks, { type: mime })
        clearTimeout(clip.timer)
        clip.stopping = true
        if (!await hasVideoTrack(blob)) return this._failClip(clip)
        if (this._clip !== clip) return
        this._cleanupClip(clip)
        const slug = this.surface === 'drift' ? 'drift-monolith' : 'orbital-atlas'
        const filename = `${slug}-clip-${clip.aspect.replace(':', 'x')}-${new Date().toISOString().slice(0, 10)}.${ext}`

        let shared = false
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
            try {
                const file = new File([blob], filename, { type: mime })
                if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                    await navigator.share({ title: 'Things Unimagined · DRIFT Clip', files: [file] })
                    shared = true
                    this.onToast('FLIGHT CLIP SHARED')
                }
            } catch (err) {
                if (err && err.name === 'AbortError') shared = true
            }
        }
        if (!shared) {
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = filename
            document.body.append(a)
            a.click()
            a.remove()
            setTimeout(() => URL.revokeObjectURL(url), 5000)
            this.onToast(`CLIP SAVED · ${clip.aspect} ${ext.toUpperCase()}`)
        }
    }

    getStatus() {
        return {
            aspect: this.aspect,
            slowMo: this.slowMo,
            directorFraming: this.directorFraming,
            cinemaMode: this.cinemaMode,
            clipSupported: this.clipSupported,
            clipMime: this.clipMime,
            recording: this.recording,
            hasPostcard: Boolean(this.lastPostcard)
        }
    }
}

// ===========================================================================
// Shareable Museum Passport Collector Sheet (16:9 1600x900 & 9:16 900x1600 PNG)
// Renders an editorial Things Unimagined collector pass on an offscreen 2D canvas
// with The Aperture typography, exact Aperture emblem, active Vessel Hull blueprint,
// equipped Trim swatch, 7 Museum Passport Stamps (000-006), Three Realms Awakened
// crest (Cosmos / Bone / Ink), and verified local flight records.
// ===========================================================================

const NOTE_NAMES_MAP = { C4: 0, D4: 1, E4: 2, G4: 3, A4: 4, C5: 5, D5: 6, E5: 7 }

function hexToCss(hex, fallback = '#d9a166') {
    if (typeof hex !== 'number') return fallback
    return '#' + (hex & 0xffffff).toString(16).padStart(6, '0')
}

function drawHullBlueprint(ctx, hullId, cx, cy, scale, skin) {
    const strokeCol = hexToCss(skin?.hex, '#d9a166')
    const hullFill = skin?.hullHex ? hexToCss(skin.hullHex, '#1c212c') : '#1c212c'
    const accentGlow = hexToCss(skin?.plasma, '#c7da58')

    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(scale, scale)

    // Subtle concentric blueprint reticle behind silhouette
    ctx.strokeStyle = 'rgba(241, 238, 231, 0.1)'
    ctx.lineWidth = 1.2 / scale
    ctx.beginPath()
    ctx.arc(0, 0, 56, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-66, 0); ctx.lineTo(66, 0)
    ctx.moveTo(0, -66); ctx.lineTo(0, 66)
    ctx.stroke()

    ctx.fillStyle = hullFill
    ctx.strokeStyle = strokeCol
    ctx.lineWidth = 2.2 / scale
    ctx.lineJoin = 'round'

    if (hullId === 'glider') {
        // Porcelain Glider: sweeping crescent acoustic manta wings & elongated spine
        ctx.beginPath()
        ctx.moveTo(0, -54)
        ctx.lineTo(12, -26)
        ctx.quadraticCurveTo(38, -22, 54, 16)
        ctx.lineTo(40, 14)
        ctx.quadraticCurveTo(24, 4, 12, 24)
        ctx.lineTo(0, 40)
        ctx.lineTo(-12, 24)
        ctx.quadraticCurveTo(-24, 4, -40, 14)
        ctx.lineTo(-54, 16)
        ctx.quadraticCurveTo(-38, -22, -12, -26)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Twin angled stabilizers & spine line
        ctx.strokeStyle = accentGlow
        ctx.lineWidth = 1.6 / scale
        ctx.beginPath()
        ctx.moveTo(0, -46); ctx.lineTo(0, 34)
        ctx.moveTo(-18, 4); ctx.lineTo(-26, 26)
        ctx.moveTo(18, 4); ctx.lineTo(26, 26)
        ctx.stroke()
    } else if (hullId === 'dart') {
        // Calligrapher Dart: razor needle fuselage + encircling gyroscopic brass ring
        ctx.strokeStyle = strokeCol
        ctx.lineWidth = 2.8 / scale
        ctx.beginPath()
        ctx.ellipse(0, 8, 34, 24, 0.14, 0, Math.PI * 2)
        ctx.stroke()

        ctx.strokeStyle = 'rgba(241, 238, 231, 0.45)'
        ctx.lineWidth = 1.4 / scale
        ctx.beginPath()
        ctx.ellipse(0, 8, 27, 19, -0.14, 0, Math.PI * 2)
        ctx.stroke()

        ctx.fillStyle = hullFill
        ctx.strokeStyle = strokeCol
        ctx.lineWidth = 2.2 / scale
        ctx.beginPath()
        ctx.moveTo(0, -58)
        ctx.lineTo(7, -8)
        ctx.lineTo(26, 10)
        ctx.lineTo(24, 18)
        ctx.lineTo(7, 22)
        ctx.lineTo(0, 44)
        ctx.lineTo(-7, 22)
        ctx.lineTo(-24, 18)
        ctx.lineTo(-26, 10)
        ctx.lineTo(-7, -8)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        ctx.strokeStyle = accentGlow
        ctx.lineWidth = 1.6 / scale
        ctx.beginPath()
        ctx.moveTo(0, -52); ctx.lineTo(0, 38)
        ctx.stroke()
    } else {
        // Meridian Interceptor: faceted obsidian-and-brass lifting-body delta
        ctx.beginPath()
        ctx.moveTo(0, -50)
        ctx.lineTo(14, -18)
        ctx.lineTo(44, 24)
        ctx.lineTo(39, 34)
        ctx.lineTo(13, 20)
        ctx.lineTo(0, 34)
        ctx.lineTo(-13, 20)
        ctx.lineTo(-39, 34)
        ctx.lineTo(-44, 24)
        ctx.lineTo(-14, -18)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        ctx.strokeStyle = accentGlow
        ctx.lineWidth = 1.6 / scale
        ctx.beginPath()
        ctx.moveTo(0, -40); ctx.lineTo(0, 26)
        ctx.moveTo(-15, -4); ctx.lineTo(-36, 22)
        ctx.moveTo(15, -4); ctx.lineTo(36, 22)
        ctx.stroke()
    }

    // Twin engine core glints
    ctx.fillStyle = accentGlow
    const engX = hullId === 'dart' ? 6 : 11
    const engY = hullId === 'dart' ? 32 : 25
    ctx.beginPath()
    ctx.arc(-engX, engY, 2.8, 0, Math.PI * 2)
    ctx.arc(engX, engY, 2.8, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
}

function drawRealmBadge(ctx, { x, y, w, h, title, kicker, palette, awakened, mono, displayFont }) {
    ctx.save()
    ctx.fillStyle = awakened ? 'rgba(241, 238, 231, 0.065)' : 'rgba(241, 238, 231, 0.02)'
    ctx.strokeStyle = awakened ? palette.ring : 'rgba(150, 149, 140, 0.28)'
    ctx.lineWidth = awakened ? 1.6 : 1
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 14)
    ctx.fill()
    ctx.stroke()

    // Emblem disc on left
    const r = Math.min(20, h * 0.28)
    const ex = x + 22 + r
    const ey = y + h * 0.5
    ctx.fillStyle = palette.disc
    ctx.beginPath()
    ctx.arc(ex, ey, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = awakened ? palette.ring : 'rgba(150, 149, 140, 0.45)'
    ctx.lineWidth = 2
    ctx.stroke()

    if (awakened) {
        ctx.fillStyle = palette.dot
        ctx.beginPath()
        ctx.arc(ex, ey, r * 0.34, 0, Math.PI * 2)
        ctx.fill()
    }

    const tx = ex + r + 16
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = awakened ? palette.ring : '#96958c'
    ctx.font = `600 11px ${mono}`
    ctx.fillText(kicker, tx, y + 14)

    ctx.fillStyle = awakened ? '#f1eee7' : 'rgba(241, 238, 231, 0.48)'
    ctx.font = `400 22px ${displayFont}`
    ctx.fillText(title, tx, y + 31)

    ctx.fillStyle = awakened ? '#c7da58' : '#96958c'
    ctx.font = `600 10.5px ${mono}`
    ctx.fillText(awakened ? 'AWAKENED ✓' : 'UNAWAKENED', tx, y + h - 22)
    ctx.restore()
}

export async function exportPassportSheet({
    aspect = '16:9',
    achievements,
    archive,
    share = true,
    download = true,
    onToast = () => {}
} = {}) {
    const isVertical = aspect === '9:16'
    const outW = isVertical ? 900 : 1600
    const outH = isVertical ? 1600 : 900

    try {
        if (document.fonts && typeof document.fonts.load === 'function') {
            await Promise.race([
                Promise.all([
                    document.fonts.load('400 72px "The Aperture"').catch(() => {}),
                    document.fonts.load('500 20px Pally').catch(() => {})
                ]),
                new Promise(r => setTimeout(r, 260))
            ])
        }
    } catch {}

    const off = document.createElement('canvas')
    off.width = outW
    off.height = outH
    const ctx = off.getContext('2d')

    const mono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace'
    const displayFont = '"The Aperture", "The Aperture Fallback", Pally, system-ui, sans-serif'
    const bodyFont = 'Pally, system-ui, -apple-system, sans-serif'

    // Museum archival Ink background with warm brass-stone radial folio sheen
    ctx.fillStyle = '#11110f'
    ctx.fillRect(0, 0, outW, outH)
    const bgGrad = ctx.createRadialGradient(outW * 0.78, outH * 0.16, 40, outW * 0.5, outH * 0.5, Math.max(outW, outH) * 0.85)
    bgGrad.addColorStop(0, 'rgba(217, 161, 102, 0.14)')
    bgGrad.addColorStop(0.45, 'rgba(199, 218, 88, 0.04)')
    bgGrad.addColorStop(1, 'rgba(11, 11, 10, 0.96)')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, outW, outH)

    // Architectural inset border + Signal corner ticks
    const pad = isVertical ? 38 : 42
    ctx.strokeStyle = 'rgba(241, 238, 231, 0.2)'
    ctx.lineWidth = 1.25
    ctx.strokeRect(pad, pad, outW - pad * 2, outH - pad * 2)

    const tick = 18
    ctx.strokeStyle = '#c7da58'
    ctx.lineWidth = 2.4
    for (const [cx, cy, dx, dy] of [
        [pad, pad, 1, 1],
        [outW - pad, pad, -1, 1],
        [pad, outH - pad, 1, -1],
        [outW - pad, outH - pad, -1, -1]
    ]) {
        ctx.beginPath()
        ctx.moveTo(cx, cy + dy * tick)
        ctx.lineTo(cx, cy)
        ctx.lineTo(cx + dx * tick, cy)
        ctx.stroke()
    }

    const inner = pad + (isVertical ? 30 : 36)
    const innerW = outW - inner * 2
    const todayStr = new Date().toISOString().slice(0, 10)

    // Gather live verified local visitor state
    const hull = achievements ? achievements.currentHull() : HULLS[0]
    const skin = achievements ? achievements.currentSkin() : SKINS[0]
    const pb = achievements ? achievements.getFlowBest() : { mult: 1 }
    const data = archive ? archive.getData() : { discoveries: {}, dailyRuns: [], melodies: [], forgedSignals: [] }
    const summary = archive ? archive.getSummary() : { discoveries: 0, totalDiscoveries: 16, signals: 0 }
    const unlockedHulls = achievements ? HULLS.filter(h => achievements.isHullUnlocked(h)).length : 1
    const unlockedSkins = achievements ? SKINS.filter(s => achievements.isSkinUnlocked(s)).length : 1
    const stampedCount = achievements ? achievements.passport.size : 0

    let bestDaily = null
    for (const r of data.dailyRuns || []) {
        if (!bestDaily || r.timeSec < bestDaily.timeSec) bestDaily = r
    }
    const latestMelody = (data.melodies && data.melodies[0]) || null

    const meridianAwake = Boolean(
        (achievements && achievements.unlocked.size > 0) ||
        Object.values(data.discoveries || {}).some(d => d.region === 'Meridian Frontier')
    )
    const porcelainAwake = Boolean(achievements && achievements.hasSpecial('porcelain_awaken'))
    const inkAwake = Boolean(achievements && achievements.hasSpecial('ink_awaken'))

    // ---- HEADER ----
    const markSize = isVertical ? 44 : 46
    drawApertureMark(ctx, inner, inner, markSize)
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#f1eee7'
    ctx.font = `600 14px ${mono}`
    ctx.fillText('THINGS UNIMAGINED', inner + markSize + 14, inner + 4)
    ctx.fillStyle = '#c7da58'
    ctx.font = `500 12px ${mono}`
    ctx.fillText('MUSEUM PASSPORT · COLLECTOR SHEET', inner + markSize + 14, inner + 24)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#f1eee7'
    ctx.font = `600 13px ${mono}`
    ctx.fillText(`ISSUED ${todayStr}`, outW - inner, inner + 5)
    ctx.fillStyle = '#96958c'
    ctx.font = `500 11.5px ${mono}`
    ctx.fillText('THINGSUNIMAGINED.COM/ORBIT/', outW - inner, inner + 24)

    const ruleY = inner + markSize + 18
    ctx.strokeStyle = 'rgba(241, 238, 231, 0.14)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(inner, ruleY)
    ctx.lineTo(outW - inner, ruleY)
    ctx.stroke()

    const drawStampCard = (st, x, y, w, h) => {
        const stamped = Boolean(achievements && achievements.hasPassport(st.id))
        const stSkin = st.trimId ? SKINS.find(s => s.id === st.trimId) : null
        const accent = stSkin ? hexToCss(stSkin.hex, '#c7da58') : '#d9a166'

        ctx.save()
        ctx.fillStyle = stamped ? 'rgba(241, 238, 231, 0.06)' : 'rgba(241, 238, 231, 0.015)'
        ctx.strokeStyle = stamped ? accent : 'rgba(150, 149, 140, 0.3)'
        ctx.lineWidth = stamped ? 1.5 : 1
        if (!stamped) ctx.setLineDash([5, 5])
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, 14)
        ctx.fill()
        ctx.stroke()
        ctx.setLineDash([])

        // Edition number + stamp status pill
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = stamped ? accent : '#96958c'
        ctx.font = `600 11px ${mono}`
        ctx.fillText(w < 205 ? st.edition : `EXHIBITION ${st.edition}`, x + 16, y + 14)

        ctx.textAlign = 'right'
        ctx.fillStyle = stamped ? '#c7da58' : '#96958c'
        ctx.font = `600 10.5px ${mono}`
        ctx.fillText(stamped ? 'STAMPED ✓' : 'UNVISITED', x + w - 16, y + 14)

        // Exhibition Name (auto-fit width cleanly)
        ctx.textAlign = 'left'
        ctx.fillStyle = stamped ? '#f1eee7' : 'rgba(241, 238, 231, 0.42)'
        let nameSize = isVertical ? 23 : 22
        ctx.font = `400 ${nameSize}px ${displayFont}`
        while (nameSize > 15 && ctx.measureText(st.name).width > w - 32) {
            nameSize -= 1
            ctx.font = `400 ${nameSize}px ${displayFont}`
        }
        ctx.fillText(st.name, x + 16, y + 36, w - 32)

        // Bottom accent bar or trim subtitle
        ctx.fillStyle = stamped ? 'rgba(241, 238, 231, 0.72)' : 'rgba(150, 149, 140, 0.55)'
        ctx.font = `500 10.5px ${mono}`
        const sub = stSkin ? `TRIM · ${stSkin.name.toUpperCase()}` : 'MERIDIAN FRONTIER'
        ctx.fillText(sub, x + 16, y + h - 22, w - 32)
        ctx.restore()
    }

    const drawMelodyStaff = (x, y, w, h) => {
        ctx.save()
        ctx.fillStyle = 'rgba(241, 238, 231, 0.035)'
        ctx.strokeStyle = 'rgba(241, 238, 231, 0.14)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(x, y, w, h, 14)
        ctx.fill()
        ctx.stroke()

        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 10.5px ${mono}`
        ctx.fillText('CHROMATIC HARP · SKY MELODY', x + 16, y + 12)

        // Five architectural staff lines
        const staffTop = y + 34
        const staffGap = 7.5
        ctx.strokeStyle = 'rgba(241, 238, 231, 0.16)'
        ctx.lineWidth = 1
        for (let l = 0; l < 5; l++) {
            const ly = staffTop + l * staffGap
            ctx.beginPath()
            ctx.moveTo(x + 16, ly)
            ctx.lineTo(x + w - 16, ly)
            ctx.stroke()
        }

        if (latestMelody && latestMelody.label) {
            const tokens = latestMelody.label.trim().split(/[\s·]+/).filter(tok => NOTE_NAMES_MAP[tok] != null).slice(0, 12)
            const spanX = w - 56
            const stepX = tokens.length > 1 ? spanX / (tokens.length - 1) : 0
            ctx.strokeStyle = 'rgba(199, 218, 88, 0.55)'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            tokens.forEach((tok, idx) => {
                const pitchIdx = NOTE_NAMES_MAP[tok] ?? (idx % 8)
                const nx = x + 28 + idx * stepX
                const ny = staffTop + staffGap * 4 - (pitchIdx / 7) * (staffGap * 4)
                if (idx === 0) ctx.moveTo(nx, ny)
                else ctx.lineTo(nx, ny)
            })
            ctx.stroke()

            tokens.forEach((tok, idx) => {
                const pitchIdx = NOTE_NAMES_MAP[tok] ?? (idx % 8)
                const nx = x + 28 + idx * stepX
                const ny = staffTop + staffGap * 4 - (pitchIdx / 7) * (staffGap * 4)
                ctx.fillStyle = idx % 2 === 0 ? '#c7da58' : '#8be8ff'
                ctx.beginPath()
                ctx.arc(nx, ny, 4.2, 0, Math.PI * 2)
                ctx.fill()
            })

            ctx.textAlign = 'right'
            ctx.fillStyle = '#f1eee7'
            ctx.font = `500 10.5px ${mono}`
            ctx.fillText(latestMelody.label.slice(0, 28), x + w - 16, y + 12)
        } else {
            ctx.textAlign = 'left'
            ctx.fillStyle = '#96958c'
            ctx.font = `500 11px ${mono}`
            ctx.fillText('HARP SILENT · PLUCK 4 STRINGS TO ARCHIVE A MELODY', x + 16, staffTop + 10)
        }
        ctx.restore()
    }

    const drawRecordsStrip = (x, y, w, h, cols) => {
        const items = [
            { label: 'FLOW PB', val: `x${pb.mult}` },
            { label: 'BEST DAILY ROUTE', val: bestDaily ? formatRouteTime(bestDaily.timeSec) : 'UNRECORDED' },
            { label: 'FORGED SIGNALS', val: String(summary.signals || 0) },
            { label: 'DISCOVERIES', val: `${summary.discoveries}/${summary.totalDiscoveries}` }
        ]
        const gap = 12
        const rows = Math.ceil(items.length / cols)
        const cw = (w - gap * (cols - 1)) / cols
        const ch = (h - gap * (rows - 1)) / rows

        items.forEach((it, idx) => {
            const r = Math.floor(idx / cols)
            const c = idx % cols
            const ix = x + c * (cw + gap)
            const iy = y + r * (ch + gap)
            ctx.save()
            ctx.fillStyle = 'rgba(241, 238, 231, 0.04)'
            ctx.strokeStyle = 'rgba(241, 238, 231, 0.14)'
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.roundRect(ix, iy, cw, ch, 12)
            ctx.fill()
            ctx.stroke()

            ctx.textBaseline = 'top'
            ctx.textAlign = 'left'
            ctx.fillStyle = '#96958c'
            ctx.font = `600 10px ${mono}`
            ctx.fillText(it.label, ix + 14, iy + 11)

            ctx.fillStyle = it.val === 'UNRECORDED' ? 'rgba(241, 238, 231, 0.45)' : '#f1eee7'
            ctx.font = `600 ${isVertical ? 19 : 20}px ${bodyFont}`
            ctx.fillText(it.val, ix + 14, iy + 28)
            ctx.restore()
        })
    }

    const realmDefs = [
        {
            title: 'Meridian Frontier',
            kicker: 'REALM I · COSMOS',
            palette: { ring: '#d9a166', disc: '#0c1220', dot: '#d9a166' },
            awakened: meridianAwake
        },
        {
            title: 'Porcelain Expanse',
            kicker: 'REALM II · BONE',
            palette: { ring: '#f1eee7', disc: '#e9e4d7', dot: '#11110f' },
            awakened: porcelainAwake
        },
        {
            title: 'The Ink Sea',
            kicker: 'REALM III · INK',
            palette: { ring: '#c7da58', disc: '#141517', dot: '#c7da58' },
            awakened: inkAwake
        }
    ]

    if (!isVertical) {
        // ===================================================================
        // 16:9 LANDSCAPE EDITORIAL FOLIO LAYOUT (1600 x 900)
        // Left column: Vessel Architecture & Trim Blueprint + Records
        // Right column: 7 Museum Passport Stamps (4x2) + Three Realms + Melody Staff
        // ===================================================================
        const contentTop = ruleY + 24
        const leftW = 430
        const gapX = 28
        const rightX = inner + leftW + gapX
        const rightW = innerW - leftW - gapX

        // Left Vessel Architecture Card
        const vesselH = 448
        ctx.save()
        ctx.fillStyle = 'rgba(241, 238, 231, 0.035)'
        ctx.strokeStyle = 'rgba(241, 238, 231, 0.16)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.roundRect(inner, contentTop, leftW, vesselH, 16)
        ctx.fill()
        ctx.stroke()

        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 11px ${mono}`
        ctx.fillText(`ACTIVE VESSEL ARCHITECTURE · ${unlockedHulls}/${HULLS.length} HULLS`, inner + 22, contentTop + 18)

        drawHullBlueprint(ctx, hull.id, inner + leftW * 0.5, contentTop + 178, 1.95, skin)

        ctx.fillStyle = '#f1eee7'
        ctx.font = `400 34px ${displayFont}`
        ctx.fillText(hull.name.toUpperCase(), inner + 22, contentTop + 318)

        ctx.fillStyle = 'rgba(241, 238, 231, 0.72)'
        ctx.font = `400 14px ${bodyFont}`
        ctx.fillText(hull.desc, inner + 22, contentTop + 360)

        // Equipped Trim Swatch Pill
        const swY = contentTop + 394
        ctx.fillStyle = hexToCss(skin.hex, '#d9a166')
        ctx.beginPath()
        ctx.arc(inner + 30, swY + 12, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = 'rgba(241, 238, 231, 0.4)'
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.fillStyle = '#f1eee7'
        ctx.font = `600 12px ${mono}`
        ctx.fillText(`TRIM: ${skin.name.toUpperCase()} · ${unlockedSkins}/${SKINS.length}`, inner + 48, swY + 6)
        ctx.restore()

        // Left-Bottom Verified Records (2x2)
        drawRecordsStrip(inner, contentTop + vesselH + 18, leftW, 146, 2)

        // Right-Top: 7 Museum Passport Stamps (4 columns x 2 rows)
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 11.5px ${mono}`
        ctx.fillText(`ORBITAL ATLAS PASSPORT STAMPS · ${stampedCount} / ${PASSPORT_STATIONS.length} EXHIBITIONS`, rightX, contentTop)

        const stampTop = contentTop + 24
        const stampGap = 14
        const stampW = (rightW - stampGap * 3) / 4
        const stampH = 104
        PASSPORT_STATIONS.forEach((st, idx) => {
            const col = idx % 4
            const row = Math.floor(idx / 4)
            drawStampCard(st, rightX + col * (stampW + stampGap), stampTop + row * (stampH + stampGap), stampW, stampH)
        })

        // Right-Middle: Three Realms Awakened Crest (Cosmos / Bone / Ink)
        const realmTitleY = stampTop + stampH * 2 + stampGap + 24
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 11.5px ${mono}`
        const awakeTotal = Number(meridianAwake) + Number(porcelainAwake) + Number(inkAwake)
        ctx.fillText(`THREE REALMS TRIPTYCH · COSMOS / BONE / INK (${awakeTotal}/3)`, rightX, realmTitleY)

        const realmTop = realmTitleY + 24
        const realmGap = 14
        const realmW = (rightW - realmGap * 2) / 3
        const realmH = 92
        realmDefs.forEach((rd, idx) => {
            drawRealmBadge(ctx, {
                x: rightX + idx * (realmW + realmGap),
                y: realmTop,
                w: realmW,
                h: realmH,
                ...rd,
                mono,
                displayFont
            })
        })

        // Right-Bottom: Chromatic Harp Sky Melody Staff
        const melTop = realmTop + realmH + 18
        drawMelodyStaff(rightX, melTop, rightW, 88)
    } else {
        // ===================================================================
        // 9:16 VERTICAL COLLECTOR PASS LAYOUT (900 x 1600)
        // ===================================================================
        const contentTop = ruleY + 24

        // Top Vessel Architecture Card (horizontal split: blueprint left, title & trim right)
        const vesselH = 236
        ctx.save()
        ctx.fillStyle = 'rgba(241, 238, 231, 0.035)'
        ctx.strokeStyle = 'rgba(241, 238, 231, 0.16)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.roundRect(inner, contentTop, innerW, vesselH, 16)
        ctx.fill()
        ctx.stroke()

        drawHullBlueprint(ctx, hull.id, inner + 148, contentTop + vesselH * 0.5, 1.55, skin)

        const infoX = inner + 286
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 11px ${mono}`
        ctx.fillText(`VESSEL ARCHITECTURE · ${unlockedHulls}/${HULLS.length} HULLS`, infoX, contentTop + 34)

        ctx.fillStyle = '#f1eee7'
        ctx.font = `400 38px ${displayFont}`
        ctx.fillText(hull.name.toUpperCase(), infoX, contentTop + 62)

        ctx.fillStyle = 'rgba(241, 238, 231, 0.72)'
        ctx.font = `400 15px ${bodyFont}`
        ctx.fillText(hull.desc, infoX, contentTop + 114)

        ctx.fillStyle = hexToCss(skin.hex, '#d9a166')
        ctx.beginPath()
        ctx.arc(infoX + 9, contentTop + 168, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#f1eee7'
        ctx.font = `600 12px ${mono}`
        ctx.fillText(`TRIM: ${skin.name.toUpperCase()} (${unlockedSkins}/${SKINS.length})`, infoX + 26, contentTop + 162)
        ctx.restore()

        // 7 Museum Passport Stamps (3 columns x 3 rows)
        const stampLabelY = contentTop + vesselH + 28
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 11.5px ${mono}`
        ctx.fillText(`ORBITAL ATLAS PASSPORT STAMPS · ${stampedCount} / ${PASSPORT_STATIONS.length}`, inner, stampLabelY)

        const stampTop = stampLabelY + 24
        const stampGap = 14
        const stampW = (innerW - stampGap * 2) / 3
        const stampH = 104
        PASSPORT_STATIONS.forEach((st, idx) => {
            const col = idx % 3
            const row = Math.floor(idx / 3)
            drawStampCard(st, inner + col * (stampW + stampGap), stampTop + row * (stampH + stampGap), stampW, stampH)
        })

        // Three Realms Awakened Crest (3 stacked clean cards or 3-across compact)
        const realmLabelY = stampTop + stampH * 3 + stampGap * 2 + 28
        const awakeTotal = Number(meridianAwake) + Number(porcelainAwake) + Number(inkAwake)
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = '#c7da58'
        ctx.font = `600 11.5px ${mono}`
        ctx.fillText(`THREE REALMS TRIPTYCH · COSMOS / BONE / INK (${awakeTotal}/3)`, inner, realmLabelY)

        const realmTop = realmLabelY + 24
        const realmGap = 12
        const realmH = 82
        realmDefs.forEach((rd, idx) => {
            drawRealmBadge(ctx, {
                x: inner,
                y: realmTop + idx * (realmH + realmGap),
                w: innerW,
                h: realmH,
                ...rd,
                mono,
                displayFont
            })
        })

        // Verified Local Telemetry (2x2)
        const recTop = realmTop + realmH * 3 + realmGap * 2 + 26
        drawRecordsStrip(inner, recTop, innerW, 140, 2)

        // Chromatic Harp Melody Staff
        drawMelodyStaff(inner, recTop + 156, innerW, 92)
    }

    // ---- FOOTER ----
    const footY = outH - inner
    ctx.strokeStyle = 'rgba(241, 238, 231, 0.14)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(inner, footY - 30)
    ctx.lineTo(outW - inner, footY - 30)
    ctx.stroke()

    ctx.textBaseline = 'bottom'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#96958c'
    ctx.font = `500 ${isVertical ? 10.5 : 11.5}px ${mono}`
    ctx.fillText('LOCAL-FIRST ARCHIVE · MEASURED FROM REAL FLIGHT', inner, footY - 4)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#f1eee7'
    ctx.font = `600 ${isVertical ? 11 : 12}px ${mono}`
    ctx.fillText('thingsunimagined.com/orbit/', outW - inner, footY - 4)

    const filename = `things-unimagined-passport-${aspect.replace(':', 'x')}-${todayStr}.png`
    const dataUrl = off.toDataURL('image/png')

    return await new Promise(resolve => {
        off.toBlob(async blob => {
            const result = { blob, dataUrl, width: outW, height: outH, aspect, filename }
            if (blob && (share || download)) {
                let shared = false
                if (share && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
                    try {
                        const file = new File([blob], filename, { type: 'image/png' })
                        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                            await navigator.share({
                                title: 'Things Unimagined - Museum Passport',
                                text: `Museum Passport (${stampedCount}/${PASSPORT_STATIONS.length} stamps · ${hull.name}) at thingsunimagined.com/orbit/`,
                                files: [file]
                            })
                            shared = true
                            onToast('PASSPORT SHEET SHARED')
                        }
                    } catch (err) {
                        if (err && err.name === 'AbortError') shared = true
                    }
                }
                if (!shared && download) {
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = filename
                    document.body.append(a)
                    a.click()
                    a.remove()
                    setTimeout(() => URL.revokeObjectURL(url), 5000)
                    onToast(`PASSPORT SAVED · ${aspect} PNG`)
                }
            }
            resolve(result)
        }, 'image/png')
    })
}
