// Zero-dependency static preview + live RFC 6455 WebSocket multiplayer/beacon relay for DRIFT.
// Usage: node server/relay.mjs [port=8000]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const BEACON_FILE = path.join(__dirname, 'beacons.json')
const PORT = Number(process.argv[2] || process.env.PORT || 8000)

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

// Persistent beacons store
let beacons = []
try {
    beacons = JSON.parse(fs.readFileSync(BEACON_FILE, 'utf8'))
} catch {
    beacons = []
}
function saveBeacons() {
    try { fs.writeFileSync(BEACON_FILE, JSON.stringify(beacons.slice(-64), null, 2)) } catch {}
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

const clients = new Map() // socket -> { id, pose }

function broadcast(obj, exceptSocket = null) {
    for (const sock of clients.keys()) {
        if (sock !== exceptSocket) wsSend(sock, obj)
    }
}

const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0]
    let rel = cleanUrl === '/' ? '/index.html' : decodeURIComponent(cleanUrl)
    const filePath = path.normalize(path.join(DIST, rel))
    if (!filePath.startsWith(DIST)) {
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
    if (!(req.url || '').startsWith('/ws')) {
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

    clients.set(socket, { id: null, pose: null })
    wsSend(socket, {
        type: 'snapshot',
        beacons,
        peers: [...clients.values()].filter(c => c.pose).map(c => c.pose)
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

            if (opcode === 0x08) { socket.end(); return } // close
            if (opcode === 0x09) { // ping -> pong
                try { socket.write(Buffer.from([0x8a, 0x00])) } catch {}
                continue
            }
            if (opcode !== 0x01) continue
            if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3]

            try {
                const msg = JSON.parse(data.toString('utf8'))
                const entry = clients.get(socket)
                if (!entry) continue
                if (msg.type === 'hello' && msg.id) {
                    entry.id = msg.id
                } else if (msg.type === 'pose' && msg.id) {
                    entry.id = msg.id
                    entry.pose = msg
                    broadcast(msg, socket)
                } else if (msg.type === 'beacon' && msg.beacon?.id) {
                    if (!beacons.some(b => b.id === msg.beacon.id)) {
                        beacons.push(msg.beacon)
                        saveBeacons()
                    }
                    broadcast({ type: 'beacon', beacon: msg.beacon }, socket)
                }
            } catch {}
        }
    })

    const cleanup = () => {
        const entry = clients.get(socket)
        clients.delete(socket)
        if (entry?.id) broadcast({ type: 'leave', id: entry.id })
    }
    socket.on('close', cleanup)
    socket.on('error', cleanup)
})

server.listen(PORT, () => {
    console.log(`DRIFT preview + WebSocket relay listening on http://localhost:${PORT}/`)
})
