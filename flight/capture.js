// Browser-Realistic Capture Ladder & DRIFT Director for Things Unimagined · DRIFT.
// Tier 1: Synchronous same-tick Flight Postcard PNG (16:9 & 9:16) with Aperture typography (100% cross-browser).
// Tier 2: 8-second MediaRecorder clip capture (canvas.captureStream + DriftAudio tap) + Director slow-mo/framing.
// Tier 3: Clean Cinema Mode fallback (HUD hide + optional 9:16 guides + 2s corner hint) for constrained iOS Safari.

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
        this.recording = false
        this._recorder = null
        this._chunks = []
        this._recStartMs = 0
        this._recTimer = null
        this._recTick = null
        this._recStream = null
        this.clipDurationSec = 8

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

            // Center-crop the live WebGPU / WebGL2 frame synchronously while drawing buffer is valid
            const srcW = this.canvas.width || this.canvas.clientWidth || outW
            const srcH = this.canvas.height || this.canvas.clientHeight || outH
            const srcRatio = srcW / Math.max(1, srcH)
            const dstRatio = outW / outH
            let sx = 0, sy = 0, sw = srcW, sh = srcH
            if (srcRatio > dstRatio) {
                sw = srcH * dstRatio
                sx = (srcW - sw) * 0.5
            } else {
                sh = srcW / dstRatio
                sy = (srcH - sh) * 0.5
            }
            ctx.drawImage(this.canvas, sx, sy, sw, sh, 0, 0, outW, outH)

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

    // Tier 2: Start 8-second short video clip capture with optional DriftAudio mix
    startClip(durationSec = 8) {
        if (this.recording) return false
        if (!this.clipSupported) {
            this.onToast('VIDEO EXPORT UNAVAILABLE · USE CINEMA MODE')
            return false
        }
        try {
            const videoStream = this.canvas.captureStream(30)
            const tracks = [...videoStream.getVideoTracks()]
            const audioStream = this.audio && typeof this.audio.getCaptureStream === 'function'
                ? this.audio.getCaptureStream()
                : null
            if (audioStream) {
                for (const t of audioStream.getAudioTracks()) tracks.push(t)
            }
            const combined = new MediaStream(tracks)
            const opts = this.clipMime ? { mimeType: this.clipMime, videoBitsPerSecond: 4_500_000 } : { videoBitsPerSecond: 4_500_000 }
            const recorder = new MediaRecorder(combined, opts)

            this._chunks = []
            this._recorder = recorder
            this._recStream = videoStream
            this.clipDurationSec = Math.max(3, Math.min(12, durationSec))
            this._recStartMs = performance.now()
            this.recording = true

            recorder.ondataavailable = e => {
                if (e.data && e.data.size > 0) this._chunks.push(e.data)
            }
            recorder.onstop = () => this._finishClip()
            recorder.onerror = () => {
                this._cleanupClip()
                this.onToast('CLIP EXPORT FAILED · USE CINEMA MODE')
            }

            recorder.start(250)
            this.recEl.hidden = false
            this.recTextEl.textContent = `REC 0.0s / ${this.clipDurationSec}s`
            this._recTick = setInterval(() => {
                const sec = Math.min(this.clipDurationSec, (performance.now() - this._recStartMs) / 1000)
                if (this.recTextEl) this.recTextEl.textContent = `REC ${sec.toFixed(1)}s / ${this.clipDurationSec}s`
            }, 100)
            this._recTimer = setTimeout(() => this.stopClip(), this.clipDurationSec * 1000)

            this.onToast(`RECORDING ${this.clipDurationSec}S CLIP`)
            this.onStateChange(this.getStatus())
            return true
        } catch {
            this._cleanupClip()
            this.onToast('VIDEO EXPORT UNAVAILABLE · USE CINEMA MODE')
            return false
        }
    }

    stopClip() {
        if (!this.recording || !this._recorder) return
        clearTimeout(this._recTimer)
        clearInterval(this._recTick)
        try {
            if (this._recorder.state !== 'inactive') this._recorder.stop()
        } catch {
            this._cleanupClip()
        }
    }

    _cleanupClip() {
        clearTimeout(this._recTimer)
        clearInterval(this._recTick)
        this.recording = false
        this._recorder = null
        if (this._recStream) {
            try { this._recStream.getTracks().forEach(t => t.stop()) } catch {}
            this._recStream = null
        }
        if (this.recEl) this.recEl.hidden = true
        this.onStateChange(this.getStatus())
    }

    async _finishClip() {
        const chunks = this._chunks.slice()
        const mime = this._recorder?.mimeType || this.clipMime || 'video/webm'
        this._cleanupClip()
        if (!chunks.length) return

        const ext = mime.includes('mp4') ? 'mp4' : 'webm'
        const blob = new Blob(chunks, { type: mime })
        const filename = `${this.surface === 'drift' ? 'drift-monolith' : 'orbital-atlas'}-clip-${new Date().toISOString().slice(0, 10)}.${ext}`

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
            this.onToast(`8S CLIP SAVED · ${ext.toUpperCase()}`)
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
