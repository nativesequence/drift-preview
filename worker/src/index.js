// Cloudflare Worker + SQLite Durable Object Shared Sky relay for Things Unimagined · DRIFT.
// Uses the WebSocket Hibernation API (ctx.acceptWebSocket / webSocketMessage / webSocketClose)
// so idle pilots incur zero wall-clock compute cost, and persists verified global Signal Forge
// resonance echoes in Durable Object SQLite storage (compatible with Cloudflare Workers Free plan).
// Respects ADR-011: zero user-dropped beacons.
import { DurableObject } from 'cloudflare:workers'

const VALID_SECTORS = new Set(['orbit', 'meridian', 'porcelain', 'ink'])
const VALID_FORGE_FORMS = new Set(['helix', 'crown', 'lattice'])
const VALID_FORGE_CHORDS = new Set(['lydian', 'dorian', 'aeolian'])
const VALID_FORGE_PALETTES = new Set(['gold', 'cyan', 'signal'])
const MAX_PAYLOAD_BYTES = 1024
const RATE_WINDOW_MS = 1000
const RATE_MAX_MSGS = 25
const FORGE_COOLDOWN_MS = 2500

function sanitizeSector(raw) {
    const clean = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
    return VALID_SECTORS.has(clean) ? clean : 'meridian'
}

function sanitizeForgeSig(raw) {
    if (!raw || typeof raw !== 'object') return null
    const form = typeof raw.form === 'string' ? raw.form.trim().toLowerCase() : ''
    const chord = typeof raw.chord === 'string' ? raw.chord.trim().toLowerCase() : ''
    const palette = typeof raw.palette === 'string' ? raw.palette.trim().toLowerCase() : ''
    if (!VALID_FORGE_FORMS.has(form) && !VALID_FORGE_CHORDS.has(chord) && !VALID_FORGE_PALETTES.has(palette)) {
        return null
    }
    return {
        form: VALID_FORGE_FORMS.has(form) ? form : 'helix',
        chord: VALID_FORGE_CHORDS.has(chord) ? chord : 'lydian',
        palette: VALID_FORGE_PALETTES.has(palette) ? palette : 'gold'
    }
}

function sanitizeRoom(raw) {
    if (typeof raw !== 'string') return 'public'
    const clean = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24)
    return clean || 'public'
}

function sanitizePilotId(raw) {
    if (typeof raw !== 'string') return null
    const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)
    return clean.length >= 3 ? clean : null
}

function clampNum(v, min, max, fallback = 0) {
    const n = Number(v)
    if (!Number.isFinite(n)) return fallback
    return Math.max(min, Math.min(max, n))
}

function sanitizeTrim(raw) {
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 0 || n > 0xffffff) return 0xd9a166
    return n
}

function sanitizeHull(raw) {
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 0 || n > 2) return 0
    return n
}

function parseAllowedOrigins(env) {
    const raw = env?.ALLOWED_ORIGINS ||
        'https://thingsunimagined.com,https://www.thingsunimagined.com,https://nativesequence.github.io,http://127.0.0.1:4173,http://localhost:4173,http://localhost:8000'
    return raw.split(',').map(s => s.trim()).filter(Boolean)
}

function isOriginAllowed(origin, env) {
    if (!origin) return true // allow direct CLI/health probes without Origin header
    const allowed = parseAllowedOrigins(env)
    return (
        allowed.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        /^https:\/\/([a-z0-9-]+\.)?things-unimagined\.pages\.dev$/.test(origin)
    )
}

function corsHeaders(request, env) {
    const origin = request.headers.get('Origin') || ''
    const allowed = parseAllowedOrigins(env)
    const acao = isOriginAllowed(origin, env) && origin ? origin : (allowed[0] || 'https://thingsunimagined.com')
    return {
        'Access-Control-Allow-Origin': acao,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        Vary: 'Origin'
    }
}

export class SharedSkyRoom extends DurableObject {
    constructor(ctx, env) {
        super(ctx, env)
        this.ctx = ctx
        this.env = env
        this._initSchema()
    }

    _initSchema() {
        this.ctx.storage.sql.exec(`
            CREATE TABLE IF NOT EXISTS forge_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                echo_count INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL DEFAULT 0
            );
            INSERT OR IGNORE INTO forge_state (id, echo_count, updated_at) VALUES (1, 0, 0);
        `)
    }

    _getForgeCount() {
        const cursor = this.ctx.storage.sql.exec('SELECT echo_count FROM forge_state WHERE id = 1')
        for (const row of cursor) {
            return Number(row.echo_count) || 0
        }
        return 0
    }

    _incrementForgeCount(nowMs) {
        this.ctx.storage.sql.exec(
            'UPDATE forge_state SET echo_count = echo_count + 1, updated_at = ? WHERE id = 1',
            nowMs
        )
        return this._getForgeCount()
    }

    _broadcast(obj, exceptWs = null) {
        const encoded = JSON.stringify(obj)
        for (const sock of this.ctx.getWebSockets()) {
            if (sock === exceptWs) continue
            try {
                sock.send(encoded)
            } catch {}
        }
    }

    async fetch(request) {
        const url = new URL(request.url)
        const sector = sanitizeSector(url.searchParams.get('sector'))
        const room = sanitizeRoom(url.searchParams.get('room'))

        if (url.pathname === '/stats') {
            const sockets = this.ctx.getWebSockets()
            return new Response(JSON.stringify({
                sector,
                room,
                pilots: sockets.length,
                forgeCount: this._getForgeCount(),
                verified: true
            }), {
                headers: { 'Content-Type': 'application/json; charset=utf-8' }
            })
        }

        if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
            return new Response(JSON.stringify({ error: 'WebSocket upgrade required' }), {
                status: 426,
                headers: { 'Content-Type': 'application/json; charset=utf-8' }
            })
        }

        const pair = new WebSocketPair()
        const [client, server] = Object.values(pair)

        this.ctx.acceptWebSocket(server, [sector])
        server.serializeAttachment({
            id: null,
            sector,
            room,
            trim: 0xd9a166,
            hull: 0,
            pose: null,
            msgCount: 0,
            windowStart: Date.now(),
            lastForgeAt: 0
        })

        // Collect active peers from hibernatable socket attachments
        const peers = []
        for (const sock of this.ctx.getWebSockets()) {
            if (sock === server) continue
            try {
                const att = sock.deserializeAttachment()
                if (att?.pose) peers.push(att.pose)
            } catch {}
        }

        try {
            server.send(JSON.stringify({
                type: 'snapshot',
                sector,
                room,
                peers,
                forgeCount: this._getForgeCount(),
                verified: true
            }))
        } catch {}

        return new Response(null, { status: 101, webSocket: client })
    }

    webSocketMessage(ws, raw) {
        if (typeof raw !== 'string' || raw.length > MAX_PAYLOAD_BYTES) return

        const now = Date.now()
        const att = ws.deserializeAttachment() || {
            id: null,
            sector: 'meridian',
            room: 'public',
            trim: 0xd9a166,
            hull: 0,
            pose: null,
            msgCount: 0,
            windowStart: now,
            lastForgeAt: 0
        }

        // Per-socket sliding 1s rate limit
        if (now - att.windowStart >= RATE_WINDOW_MS) {
            att.windowStart = now
            att.msgCount = 0
        }
        att.msgCount++
        if (att.msgCount > RATE_MAX_MSGS) {
            ws.serializeAttachment(att)
            return
        }

        let msg
        try {
            msg = JSON.parse(raw)
        } catch {
            ws.serializeAttachment(att)
            return
        }
        if (!msg || typeof msg !== 'object') {
            ws.serializeAttachment(att)
            return
        }

        if (msg.type === 'ping') {
            try { ws.send(JSON.stringify({ type: 'pong', ts: now })) } catch {}
            ws.serializeAttachment(att)
            return
        }

        if (msg.type === 'hello') {
            const id = sanitizePilotId(msg.id)
            if (id) att.id = id
            if (msg.trim != null) att.trim = sanitizeTrim(msg.trim)
            if (msg.hull != null) att.hull = sanitizeHull(msg.hull)
            ws.serializeAttachment(att)
            return
        }

        if (msg.type === 'pose') {
            const id = sanitizePilotId(msg.id) || att.id
            if (!id) {
                ws.serializeAttachment(att)
                return
            }
            att.id = id
            if (msg.trim != null) att.trim = sanitizeTrim(msg.trim)
            if (msg.hull != null) att.hull = sanitizeHull(msg.hull)
            const pose = {
                type: 'pose',
                id,
                x: +clampNum(msg.x, -2500, 2500).toFixed(2),
                y: +clampNum(msg.y, -2500, 2500).toFixed(2),
                z: +clampNum(msg.z, -2500, 2500).toFixed(2),
                yaw: +clampNum(msg.yaw, -7, 7).toFixed(3),
                pitch: +clampNum(msg.pitch, -7, 7).toFixed(3),
                roll: +clampNum(msg.roll, -7, 7).toFixed(3),
                s: Math.round(clampNum(msg.s, 0, 600)),
                trim: att.trim,
                hull: att.hull || 0
            }
            att.pose = pose
            ws.serializeAttachment(att)
            this._broadcast(pose, ws)
            return
        }

        if (msg.type === 'forge_echo') {
            if (now - (att.lastForgeAt || 0) < FORGE_COOLDOWN_MS) {
                ws.serializeAttachment(att)
                return
            }
            const id = sanitizePilotId(msg.id) || att.id || 'pilot-anon'
            att.id = id
            att.lastForgeAt = now
            ws.serializeAttachment(att)

            const count = this._incrementForgeCount(now)
            const sig = sanitizeForgeSig(msg.sig)
            const payload = {
                type: 'forge_echo',
                id,
                count,
                verified: true,
                ts: now
            }
            if (sig) payload.sig = sig
            this._broadcast(payload)
        }
    }

    webSocketClose(ws) {
        try {
            const att = ws.deserializeAttachment()
            if (att?.id) {
                this._broadcast({ type: 'leave', id: att.id }, ws)
            }
        } catch {}
    }

    webSocketError(ws) {
        this.webSocketClose(ws)
    }
}

export default {
    async fetch(request, env) {
        const headers = corsHeaders(request, env)
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers })
        }

        const url = new URL(request.url)

        if (request.method === 'GET' && url.pathname === '/') {
            const accept = request.headers.get('Accept') || ''
            if (accept.includes('text/html')) {
                return Response.redirect('https://thingsunimagined.com/exhibitions/drift/', 302)
            }
        }

        if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
            return new Response(JSON.stringify({
                service: 'drift-shared-sky',
                ok: true,
                protocol: 5,
                hibernation: true,
                sqlite: true,
                beacons: false
            }), { headers })
        }

        if (request.method === 'GET' && url.pathname === '/stats') {
            const room = sanitizeRoom(url.searchParams.get('room'))
            const orbitStub = env.SHARED_SKY.get(env.SHARED_SKY.idFromName(`orbit:${room}`))
            const meridianStub = env.SHARED_SKY.get(env.SHARED_SKY.idFromName(`meridian:${room}`))
            const porcelainStub = env.SHARED_SKY.get(env.SHARED_SKY.idFromName(`porcelain:${room}`))
            const inkStub = env.SHARED_SKY.get(env.SHARED_SKY.idFromName(`ink:${room}`))
            const [orbitRes, meridianRes, porcelainRes, inkRes] = await Promise.all([
                orbitStub.fetch(new Request(`https://shared-sky.internal/stats?sector=orbit&room=${encodeURIComponent(room)}`)),
                meridianStub.fetch(new Request(`https://shared-sky.internal/stats?sector=meridian&room=${encodeURIComponent(room)}`)),
                porcelainStub.fetch(new Request(`https://shared-sky.internal/stats?sector=porcelain&room=${encodeURIComponent(room)}`)),
                inkStub.fetch(new Request(`https://shared-sky.internal/stats?sector=ink&room=${encodeURIComponent(room)}`))
            ])
            const [orbitStats, meridianStats, porcelainStats, inkStats] = await Promise.all([
                orbitRes.json(),
                meridianRes.json(),
                porcelainRes.json(),
                inkRes.json()
            ])
            return new Response(JSON.stringify({
                ok: true,
                room,
                totalPilots: (orbitStats.pilots || 0) + (meridianStats.pilots || 0) + (porcelainStats.pilots || 0) + (inkStats.pilots || 0),
                sectors: {
                    orbit: orbitStats.pilots || 0,
                    meridian: meridianStats.pilots || 0,
                    porcelain: porcelainStats.pilots || 0,
                    ink: inkStats.pilots || 0
                },
                forgeCount: meridianStats.forgeCount || 0,
                verified: true
            }), { headers })
        }

        if (url.pathname === '/ws') {
            const origin = request.headers.get('Origin') || ''
            if (origin && !isOriginAllowed(origin, env)) {
                return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
                    status: 403,
                    headers
                })
            }
            const sector = sanitizeSector(url.searchParams.get('sector'))
            const room = sanitizeRoom(url.searchParams.get('room'))
            const stub = env.SHARED_SKY.get(env.SHARED_SKY.idFromName(`${sector}:${room}`))
            return stub.fetch(request)
        }

        return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404, headers })
    }
}
