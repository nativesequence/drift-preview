// Live spectral pilot presence & verified Signal Forge relay client for DRIFT (Phase 5, Protocol v5).
// Speaks the unified protocol shared by server/relay.mjs and worker/src/index.js (Cloudflare Durable Object).
// Supports orbit, meridian, porcelain, and ink sectors, synced vessel trim & hull silhouettes, and verified Signal Forge echoes.
// Respects ADR-011 (zero user-dropped beacons) and connects to wss://drift.thingsunimagined.com/ws by default
// (override via ?relay=ws://... or disable via ?relay=off).
import { createShip, disposeShip } from './ship.js'
import { hullByIndex } from './achievements.js'

// Live Cloudflare Worker + SQLite Durable Object WebSocket endpoint (drift-shared-sky).
// Whitelisted in things-unimagined/public/_headers; override with ?relay=ws://... or disable with ?relay=off.
export const DEFAULT_RELAY_URL = 'wss://drift.thingsunimagined.com/ws'

function sanitizeRoomSlug(raw) {
    if (typeof raw !== 'string') return 'public'
    const clean = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24)
    return clean || 'public'
}

// Only used for internal flights. Preserve the pilot's room and offline choice,
// never forwarding a custom socket URL, debug toggles or saved route payloads.
export function flightTransit(target, here = location.href, portable = typeof document !== 'undefined' && document.documentElement.dataset.portable === '1') {
    const from = new URL(here)
    const destination = new URL(target, from)
    if (destination.origin !== from.origin) return target
    if (portable) {
        if (destination.pathname.endsWith('/index.html')) destination.searchParams.set('view', 'orbit')
        destination.pathname = from.pathname
    }
    if (from.searchParams.has('room')) destination.searchParams.set('room', sanitizeRoomSlug(from.searchParams.get('room')))
    if (['off', 'none', '0'].includes(from.searchParams.get('relay'))) destination.searchParams.set('relay', 'off')
    return destination.href
}

// Match the default Worker origin policy. Unregistered preview hosts fly locally.
export function acceptsDefaultRelay(origin) {
    return /^(https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?|https:\/\/(?:www\.)?thingsunimagined\.com|https:\/\/nativesequence\.github\.io|https:\/\/(?:[a-z0-9-]+\.)?things-unimagined\.pages\.dev)$/.test(origin)
}

function sanitizeHullIdx(raw) {
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 0 || n > 2) return 0
    return n
}

const VALID_SECTORS = new Set(['orbit', 'meridian', 'porcelain', 'ink'])

export class SharedSky {
    constructor(T, scene, {
        sector = 'meridian',
        room = null,
        trimHex = 0xd9a166,
        hullIdx = 0,
        onCount = null,
        onForgeSync = null,
        onForgeEcho = null
    } = {}) {
        this.T = T
        this.scene = scene
        this.sector = VALID_SECTORS.has(sector) ? sector : 'meridian'
        this.trimHex = Number.isInteger(trimHex) ? trimHex : 0xd9a166
        this.hullIdx = sanitizeHullIdx(hullIdx)
        this.onCount = onCount || (() => {})
        this.onForgeSync = onForgeSync || (() => {})
        this.onForgeEcho = onForgeEcho || (() => {})

        const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
        this.room = sanitizeRoomSlug(room || params.get('room') || 'public')
        const offlineFile = typeof document !== 'undefined' && document.documentElement.dataset.portable === '1'
        const rawRelay = offlineFile ? 'off' : params.get('relay')
        if (rawRelay === 'off' || rawRelay === 'none' || rawRelay === '0') {
            this.relayBase = null
        } else {
            this.relayBase = rawRelay || (typeof location !== 'undefined' && acceptsDefaultRelay(location.origin)
                ? DEFAULT_RELAY_URL : null)
        }

        this.clientId = 'pilot-' + Math.random().toString(36).slice(2, 8)
        this.ws = null
        this.connected = false
        this.verifiedForgeCount = null
        this.lastSend = 0
        this._reconnectTimer = null
        this._connEpoch = 0

        this.peerRotation = new T.Euler()
        this.peers = new Map() // id -> { group, ship, trimHex, hullIdx, targetPos, targetQuat, trailPts, trailLine, lastSeen }

        this.notifyCount()
        this.connect()
    }

    _buildWsUrl() {
        if (!this.relayBase) return null
        try {
            const u = new URL(this.relayBase, typeof location !== 'undefined' ? location.href : 'http://localhost')
            u.searchParams.set('sector', this.sector)
            if (!u.searchParams.has('room') && this.room) u.searchParams.set('room', this.room)
            return u.toString()
        } catch {
            return this.relayBase
        }
    }

    clearPeers() {
        for (const id of [...this.peers.keys()]) {
            this.removePeer(id)
        }
        this.notifyCount()
    }

    setSector(nextSector) {
        const clean = VALID_SECTORS.has(nextSector) ? nextSector : 'meridian'
        if (clean === this.sector) return
        this.sector = clean
        this.clearPeers()
        clearTimeout(this._reconnectTimer)
        this._connEpoch++
        if (this.ws) {
            try { this.ws.close() } catch {}
            this.ws = null
        }
        this.connected = false
        this.notifyCount()
        this.connect()
    }

    connect() {
        if (typeof WebSocket === 'undefined' || !this.relayBase) return
        const url = this._buildWsUrl()
        if (!url) return
        clearTimeout(this._reconnectTimer)
        const epoch = ++this._connEpoch
        try {
            const ws = new WebSocket(url)
            this.ws = ws
            ws.onopen = () => {
                if (epoch !== this._connEpoch) {
                    try { ws.close() } catch {}
                    return
                }
                this.connected = true
                ws.send(JSON.stringify({
                    type: 'hello',
                    id: this.clientId,
                    sector: this.sector,
                    room: this.room,
                    trim: this.trimHex,
                    hull: this.hullIdx
                }))
                this.notifyCount()
            }
            ws.onmessage = e => {
                if (epoch !== this._connEpoch) return
                try {
                    const msg = JSON.parse(e.data)
                    if (msg.type === 'snapshot') {
                        for (const p of msg.peers || []) {
                            if (p.id && p.id !== this.clientId) this.upsertPeer(p)
                        }
                        if (typeof msg.forgeCount === 'number' && this.sector === 'meridian') {
                            this.verifiedForgeCount = msg.forgeCount
                            this.onForgeSync({ count: msg.forgeCount, verified: Boolean(msg.verified), live: true })
                        }
                        this.notifyCount()
                    } else if (msg.type === 'pose' && msg.id && msg.id !== this.clientId) {
                        const joined = !this.peers.has(msg.id)
                        this.upsertPeer(msg)
                        if (joined) this.notifyCount()
                    } else if (msg.type === 'leave' && msg.id) {
                        this.removePeer(msg.id)
                        this.notifyCount()
                    } else if (msg.type === 'forge_echo' && typeof msg.count === 'number') {
                        this.verifiedForgeCount = msg.count
                        const isSelf = msg.id === this.clientId
                        this.onForgeSync({ count: msg.count, verified: Boolean(msg.verified), live: true })
                        this.onForgeEcho({
                            id: msg.id,
                            count: msg.count,
                            verified: Boolean(msg.verified),
                            isSelf,
                            sig: msg.sig || null
                        })
                    }
                } catch {}
            }
            ws.onclose = () => {
                if (epoch !== this._connEpoch) return
                const wasLive = this.connected
                this.connected = false
                if (wasLive && this.sector === 'meridian') {
                    this.onForgeSync({ count: this.verifiedForgeCount, verified: false, live: false })
                }
                this.clearPeers()
                this._reconnectTimer = setTimeout(() => this.connect(), 6000)
            }
            ws.onerror = () => {}
        } catch {}
    }

    _sendHello() {
        if (this.connected && this.ws?.readyState === 1) {
            try {
                this.ws.send(JSON.stringify({
                    type: 'hello',
                    id: this.clientId,
                    sector: this.sector,
                    room: this.room,
                    trim: this.trimHex,
                    hull: this.hullIdx
                }))
            } catch {}
        }
    }

    setTrim(hex) {
        if (!Number.isInteger(hex)) return
        this.trimHex = hex
        this._sendHello()
    }

    setHull(hullIdx) {
        this.hullIdx = sanitizeHullIdx(hullIdx)
        this._sendHello()
    }

    sendForgeEcho(sig = null) {
        if (!this.connected || this.ws?.readyState !== 1) return false
        try {
            const payload = {
                type: 'forge_echo',
                id: this.clientId
            }
            if (sig && typeof sig === 'object') {
                payload.sig = {
                    form: sig.form || 'helix',
                    chord: sig.chord || 'lydian',
                    palette: sig.palette || 'gold'
                }
            }
            this.ws.send(JSON.stringify(payload))
            return true
        } catch {
            return false
        }
    }

    upsertPeer(p) {
        const T = this.T
        const peerTrim = Number.isInteger(p.trim) ? p.trim : 0x8be8ff
        const peerHull = sanitizeHullIdx(p.hull)
        const peerHullId = hullByIndex(peerHull).id
        let peer = this.peers.get(p.id)
        if (!peer) {
            const group = new T.Group()
            const ship = createShip(T, { spectral: true, accentHex: peerTrim, hullId: peerHullId })
            group.add(ship)
            this.scene.add(group)

            // Spectral ribbon trail tinted to peer's vessel trim
            const maxPts = 28
            const positions = new Float32Array(maxPts * 3)
            const geo = new T.BufferGeometry()
            geo.setAttribute('position', new T.BufferAttribute(positions, 3))
            const trailLine = new T.Line(
                geo,
                new T.LineBasicMaterial({ color: peerTrim, transparent: true, opacity: 0.5, depthWrite: false })
            )
            trailLine.frustumCulled = false
            this.scene.add(trailLine)

            peer = {
                group,
                ship,
                trimHex: peerTrim,
                hullIdx: peerHull,
                targetPos: new T.Vector3(p.x, p.y, p.z),
                targetQuat: new T.Quaternion(),
                speed: p.s || 0,
                trailPts: Array.from({ length: maxPts }, () => new T.Vector3(p.x, p.y, p.z)),
                cursor: 0,
                maxPts,
                trailLine,
                lastSeen: performance.now()
            }
            group.position.copy(peer.targetPos)
            this.peers.set(p.id, peer)
        } else {
            if (peer.hullIdx !== peerHull) {
                peer.group.remove(peer.ship)
                disposeShip(peer.ship)
                peer.hullIdx = peerHull
                peer.trimHex = peerTrim
                peer.ship = createShip(T, { spectral: true, accentHex: peerTrim, hullId: peerHullId })
                peer.group.add(peer.ship)
                peer.trailLine.material.color.setHex(peerTrim)
            } else if (peer.trimHex !== peerTrim) {
                peer.trimHex = peerTrim
                peer.ship.userData.setSpectralTint(peerTrim)
                peer.trailLine.material.color.setHex(peerTrim)
            }
        }
        peer.targetPos.set(p.x, p.y, p.z)
        peer.targetQuat.setFromEuler(this.peerRotation.set(p.pitch || 0, p.yaw || 0, p.roll || 0, 'YXZ'))
        peer.speed = p.s || 0
        peer.lastSeen = performance.now()
    }

    removePeer(id) {
        const peer = this.peers.get(id)
        if (!peer) return
        this.scene.remove(peer.group)
        disposeShip(peer.ship)
        this.scene.remove(peer.trailLine)
        try { peer.trailLine.geometry.dispose() } catch {}
        try { peer.trailLine.material.dispose() } catch {}
        this.peers.delete(id)
    }

    broadcastPose(pos, yaw, pitch, roll, speed, nowMs) {
        if (!this.connected || this.ws?.readyState !== 1) return
        if (nowMs - this.lastSend < 66) return // ~15 Hz
        this.lastSend = nowMs
        try {
            this.ws.send(JSON.stringify({
                type: 'pose',
                id: this.clientId,
                x: +pos.x.toFixed(2),
                y: +pos.y.toFixed(2),
                z: +pos.z.toFixed(2),
                yaw: +yaw.toFixed(3),
                pitch: +pitch.toFixed(3),
                roll: +roll.toFixed(3),
                s: Math.round(speed),
                trim: this.trimHex,
                hull: this.hullIdx
            }))
        } catch {}
    }

    update(dt, time) {
        const now = performance.now()
        // Interpolate live peers & update their spectral trails
        for (const [id, peer] of this.peers) {
            if (now - peer.lastSeen > 12000) {
                this.removePeer(id)
                this.notifyCount()
                continue
            }
            const k = 1 - Math.exp(-8 * dt)
            peer.group.position.lerp(peer.targetPos, k)
            peer.group.quaternion.slerp(peer.targetQuat, k)
            peer.ship.userData.thrust(peer.speed / 85, time)

            peer.trailPts[peer.cursor].copy(peer.group.position)
            peer.cursor = (peer.cursor + 1) % peer.maxPts
            const attr = peer.trailLine.geometry.getAttribute('position')
            const arr = attr.array
            for (let i = 0; i < peer.maxPts; i++) {
                const pt = peer.trailPts[(peer.cursor + i) % peer.maxPts]
                arr[i * 3] = pt.x
                arr[i * 3 + 1] = pt.y
                arr[i * 3 + 2] = pt.z
            }
            attr.needsUpdate = true
        }
    }

    getStatus() {
        return {
            pilots: this.peers.size + 1,
            peers: this.peers.size,
            peerHulls: [...this.peers.values()].map(p => p.hullIdx),
            live: this.connected,
            sector: this.sector,
            room: this.room,
            hull: this.hullIdx,
            forgeCount: this.verifiedForgeCount
        }
    }

    notifyCount() {
        this.onCount(this.getStatus())
    }
}
