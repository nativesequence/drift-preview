// window.__tuOrbit: the small API the museum homepage uses to frame the Orbital Atlas (and DRIFT MONOLITH)
// in a same-origin iframe (public/museum/reel/orbit-portal.js in nativesequence/things-unimagined).
// It reports readiness and errors to the parent with postMessage, and accepts window mode, launch,
// sound and toast requests from the parent only (same origin).
export function installEmbedAPI({ page, audio, $, isLaunched = () => true, launch = null }) {
    const post = (type, detail) => {
        try {
            if (window.parent && window.parent !== window) {
                const origin = location.origin && location.origin !== 'null' ? location.origin : '*'
                window.parent.postMessage({ type, version: 1, page, ...detail }, origin)
            }
        } catch {}
    }
    let toastTimer = null
    const api = {
        version: 1,
        page,
        ready: false,
        error: null,
        backend: null,
        get launched() { return isLaunched() },
        setWindowMode(on) {
            document.documentElement.classList.toggle('tu-window', !!on)
        },
        launch(opts = {}) {
            return launch ? launch(api, opts) : false
        },
        setSound(on) {
            const target = !!on
            const btn = $('audioBtn')
            if (audio.enabled !== target) {
                audio.setEnabled(target)
                if (btn) {
                    btn.classList.toggle('on', audio.enabled)
                    btn.setAttribute('aria-pressed', String(audio.enabled))
                }
            }
            return audio.enabled
        },
        showToast(msg, ms = 4200) {
            const el = $('toast')
            if (!el || !msg) return
            el.textContent = msg
            el.classList.add('show')
            clearTimeout(toastTimer)
            toastTimer = setTimeout(() => el.classList.remove('show'), ms)
        },
        hasOpenDialog() {
            return !!document.querySelector('dialog[open]')
        },
        markReady(backend) {
            api.ready = true
            api.backend = backend
            post('tu:orbit:ready', { backend })
        },
        markError(err) {
            api.error = String((err && err.message) || err)
            post('tu:orbit:error', { message: api.error })
        },
        reportPresence({ pilots = 1, live = false } = {}) {
            api.presence = { pilots, live }
            post('tu:orbit:presence', { pilots, live })
        }
    }
    window.__tuOrbit = api
    window.addEventListener('message', e => {
        if (e.source !== window.parent) return
        if (location.origin && location.origin !== 'null' && e.origin !== location.origin) return
        const d = e.data
        if (!d || typeof d.type !== 'string') return
        if (d.type === 'tu:orbit:setWindowMode') api.setWindowMode(d.enabled)
        else if (d.type === 'tu:orbit:launch' && launch) api.launch(d)
        else if (d.type === 'tu:orbit:setSound') api.setSound(d.enabled)
        else if (d.type === 'tu:orbit:toast') api.showToast(d.text, d.duration)
    })
    return api
}
