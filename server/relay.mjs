// Zero-dependency static preview + Phase 3 Shared Sky RFC 6455 WebSocket relay for DRIFT.
// Speaks the exact same protocol as worker/src/index.js (sector/room partitioning, vessel trim
// sync, verified global Signal Forge echo counter + broadcast, /health, /stats, zero beacons).
// Usage: node server/relay.mjs [port=8000]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const STATIC_DIR = fs.existsSync(path.join(DIST, 'index.html')) ? DIST : ROOT
const PORT = Number(process.argv[2] || process.env.PORT || 8000)

const VALID_SECTORS = new Set(['orbit', 'meridian', 'porcelain', 'ink'])
const VALID_FORGE_FORMS = new Set(['helix', 'crown', 'lattice'])
const VALID_FORGE_CHORDS = new Set(['lydian', 'dorian', 'aeolian'])
const VALID_FORGE_PALETTES = new Set(['gold', 'cyan', 'signal'])
const RATE_WINDOW_MS = 1000
const RATE_MAX_MSGS = 25
const FORGE_COOLDOWN_MS = 2500

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
    '.wasm': 'application/wasm',
    '.glb': 'model/gltf-binary',
    '.ktx': 'application/octet-stream',
    '.mp3': 'audio/mpeg',
    '.json': 'application/json; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8'
}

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

// Room registry: roomKey (`${sector}:${room}`) -> { clients: Map<socket, entry>, forgeCount: number }
const rooms = new Map()
function getRoom(sector, room) {
    const key = `${sector}:${room}`
    let r = rooms.get(key)
    if (!r) {
        r = { sector, room, clients: new Map(), forgeCount: 0 }
        rooms.set(key, r)
    }
    return r
}

// Minimal RFC 6455 frame encode/decode
function wsSend(socket, obj) {
    if (socket.destroyed) return
    const payload = Buffer.from(JSON.stringify(obj))
    const len = payload.length
    let header
    if (len < 126) {
        header = Buffer.from([0x81, len])
    } else if (len < 65536) {
        header = Buffer.alloc(4)
        header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2)
    } else {
        header = Buffer.alloc(10)
        header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2)
    }
    try { socket.write(Buffer.concat([header, payload])) } catch {}
}

function broadcastRoom(roomObj, obj, exceptSocket = null) {
    for (const sock of roomObj.clients.keys()) {
        if (sock !== exceptSocket) wsSend(sock, obj)
    }
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`)
    const cors = {
        'Access-Control-Allow-Origin': req.headers.origin || '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Cache-Control': 'no-store'
    }
    if (req.method === 'OPTIONS') {
        res.writeHead(204, cors); res.end(); return
    }

    if (url.pathname === '/health') {
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ service: 'drift-shared-sky-local', ok: true, protocol: 5, beacons: false }))
        return
    }

    if (url.pathname === '/stats') {
        const room = sanitizeRoom(url.searchParams.get('room'))
        const orbitR = getRoom('orbit', room)
        const meridianR = getRoom('meridian', room)
        const porcelainR = getRoom('porcelain', room)
        const inkR = getRoom('ink', room)
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({
            ok: true,
            room,
            totalPilots: orbitR.clients.size + meridianR.clients.size + porcelainR.clients.size + inkR.clients.size,
            sectors: { orbit: orbitR.clients.size, meridian: meridianR.clients.size, porcelain: porcelainR.clients.size, ink: inkR.clients.size },
            forgeCount: meridianR.forgeCount,
            verified: true
        }))
        return
    }

    let rel = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)
    const filePath = path.normalize(path.join(STATIC_DIR, rel))
    if (!filePath.startsWith(STATIC_DIR)) {
        res.writeHead(403); res.end('Forbidden'); return
    }
    fs.stat(filePath, (err, stat) => {
        if (err || !stat.isFile()) {
            res.writeHead(404); res.end('Not Found'); return
        }
        const ext = path.extname(filePath).toLowerCase()
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
        fs.createReadStream(filePath).pipe(res)
    })
})

server.on('upgrade', (req, socket) => {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`)
    if (url.pathname !== '/ws') {
        socket.destroy(); return
    }
    const key = req.headers['sec-websocket-key']
    if (!key) { socket.destroy(); return }
    const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
    socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    )

    const sector = sanitizeSector(url.searchParams.get('sector'))
    const room = sanitizeRoom(url.searchParams.get('room'))
    const roomObj = getRoom(sector, room)

    const entry = {
        id: null,
        trim: 0xd9a166,
        hull: 0,
        pose: null,
        msgCount: 0,
        windowStart: Date.now(),
        lastForgeAt: 0
    }
    roomObj.clients.set(socket, entry)

    wsSend(socket, {
        type: 'snapshot',
        sector,
        room,
        peers: [...roomObj.clients.values()].filter(c => c !== entry && c.pose).map(c => c.pose),
        forgeCount: roomObj.forgeCount,
        verified: true
    })

    let buf = Buffer.alloc(0)
    socket.on('data', chunk => {
        buf = Buffer.concat([buf, chunk])
        while (buf.length >= 2) {
            const opcode = buf[0] & 0x0f
            const masked = (buf[1] & 0x80) !== 0
            let len = buf[1] & 0x7f
            let offset = 2
            if (len === 126) {
                if (buf.length < 4) return
                len = buf.readUInt16BE(2); offset = 4
            } else if (len === 127) {
                if (buf.length < 10) return
                len = Number(buf.readBigUInt64BE(2)); offset = 10
            }
            const maskLen = masked ? 4 : 0
            if (buf.length < offset + maskLen + len) return
            const mask = masked ? buf.subarray(offset, offset + 4) : null
            const data = Buffer.from(buf.subarray(offset + maskLen, offset + maskLen + len))
            buf = buf.subarray(offset + maskLen + len)

            if (opcode === 0x08) { socket.end(); return }
            if (opcode === 0x09) {
                try { socket.write(Buffer.from([0x8a, 0x00])) } catch {}
                continue
            }
            if (opcode !== 0x01 || data.length > 1024) continue
            if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3]

            const now = Date.now()
            if (now - entry.windowStart >= RATE_WINDOW_MS) {
                entry.windowStart = now
                entry.msgCount = 0
            }
            entry.msgCount++
            if (entry.msgCount > RATE_MAX_MSGS) continue

            try {
                const msg = JSON.parse(data.toString('utf8'))
                if (!msg || typeof msg !== 'object') continue

                if (msg.type === 'ping') {
                    wsSend(socket, { type: 'pong', ts: now })
                } else if (msg.type === 'hello') {
                    const id = sanitizePilotId(msg.id)
                    if (id) entry.id = id
                    if (msg.trim != null) entry.trim = sanitizeTrim(msg.trim)
                    if (msg.hull != null) entry.hull = sanitizeHull(msg.hull)
                } else if (msg.type === 'pose') {
                    const id = sanitizePilotId(msg.id) || entry.id
                    if (!id) continue
                    entry.id = id
                    if (msg.trim != null) entry.trim = sanitizeTrim(msg.trim)
                    if (msg.hull != null) entry.hull = sanitizeHull(msg.hull)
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
                        trim: entry.trim,
                        hull: entry.hull || 0
                    }
                    entry.pose = pose
                    broadcastRoom(roomObj, pose, socket)
                } else if (msg.type === 'forge_echo') {
                    if (now - entry.lastForgeAt < FORGE_COOLDOWN_MS) continue
                    const id = sanitizePilotId(msg.id) || entry.id || 'pilot-anon'
                    entry.id = id
                    entry.lastForgeAt = now
                    roomObj.forgeCount++
                    const sig = sanitizeForgeSig(msg.sig)
                    const payload = {
                        type: 'forge_echo',
                        id,
                        count: roomObj.forgeCount,
                        verified: true,
                        ts: now
                    }
                    if (sig) payload.sig = sig
                    broadcastRoom(roomObj, payload)
                }
            } catch {}
        }
    })

    const cleanup = () => {
        if (!roomObj.clients.has(socket)) return
        roomObj.clients.delete(socket)
        if (entry.id) broadcastRoom(roomObj, { type: 'leave', id: entry.id })
    }
    socket.on('close', cleanup)
    socket.on('error', cleanup)
})

server.listen(PORT, () => {
    console.log(`DRIFT preview + Phase 5 Shared Sky v5 relay listening on http://localhost:${PORT}/ (static: ${STATIC_DIR})`)
})
