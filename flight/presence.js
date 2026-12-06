// Live spectral pilot presence for DRIFT.
// Connects to an opt-in ?relay=wss://... WebSocket endpoint (server/relay.mjs or Cloudflare Durable Object)
// and stays cleanly solo when no relay is configured.
import { createShip } from './ship.js'

export class SharedSky {
    constructor(T, scene, { onCount } = {}) {
        this.T = T
        this.scene = scene
        this.onCount = onCount || (() => {})

        this.clientId = 'pilot-' + Math.random().toString(36).slice(2, 8)
        this.ws = null
        this.connected = false
        this.lastSend = 0

        this.peers = new Map() // id -> { group, ship, targetPos, targetQuat, trailPts, trailLine, lastSeen }

        this.notifyCount()
        this.connect()
    }

    connect() {
        if (typeof WebSocket === 'undefined') return
        // Opt-in only (?relay=wss://...): the museum has no relay, and a failed socket would only add noise.
        // With server/relay.mjs locally (npm run dev), add ?relay=ws://localhost:8000/ws
        const relayParam = new URLSearchParams(location.search).get('relay')
        if (!relayParam) return
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
        const url = relayParam || `${proto}//${location.host}/ws`
        try {
            const ws = new WebSocket(url)
            this.ws = ws
            ws.onopen = () => {
                this.connected = true
                ws.send(JSON.stringify({ type: 'hello', id: this.clientId }))
                this.notifyCount()
            }
            ws.onmessage = e => {
                try {
                    const msg = JSON.parse(e.data)
                    if (msg.type === 'snapshot') {
                        for (const p of msg.peers || []) if (p.id !== this.clientId) this.upsertPeer(p)
                        this.notifyCount()
                    } else if (msg.type === 'pose' && msg.id && msg.id !== this.clientId) {
                        this.upsertPeer(msg)
                        this.notifyCount()
                    } else if (msg.type === 'leave' && msg.id) {
                        this.removePeer(msg.id)
                        this.notifyCount()
                    }
                } catch {}
            }
            ws.onclose = () => {
                this.connected = false
                this.notifyCount()
                setTimeout(() => this.connect(), 6000)
            }
            ws.onerror = () => {}
        } catch {}
    }

    upsertPeer(p) {
        const T = this.T
        let peer = this.peers.get(p.id)
        if (!peer) {
            const group = new T.Group()
            const ship = createShip(T, { spectral: true })
            group.add(ship)
            this.scene.add(group)

            // Spectral ribbon trail
            const maxPts = 28
            const positions = new Float32Array(maxPts * 3)
            const geo = new T.BufferGeometry()
            geo.setAttribute('position', new T.BufferAttribute(positions, 3))
            const trailLine = new T.Line(
                geo,
                new T.LineBasicMaterial({ color: 0x7ae8ff, transparent: true, opacity: 0.45 })
            )
            trailLine.frustumCulled = false
            this.scene.add(trailLine)

            peer = {
                group,
                ship,
                targetPos: new T.Vector3(p.x, p.y, p.z),
                targetQuat: new T.Quaternion(),
                speed: p.s || 0,
                trailPts: [],
                maxPts,
                trailLine,
                lastSeen: performance.now()
            }
            group.position.copy(peer.targetPos)
            this.peers.set(p.id, peer)
        }
        peer.targetPos.set(p.x, p.y, p.z)
        peer.targetQuat.setFromEuler(new T.Euler(p.pitch || 0, p.yaw || 0, p.roll || 0, 'YXZ'))
        peer.speed = p.s || 0
        peer.lastSeen = performance.now()
    }

    removePeer(id) {
        const peer = this.peers.get(id)
        if (!peer) return
        this.scene.remove(peer.group)
        this.scene.remove(peer.trailLine)
        this.peers.delete(id)
    }

    broadcastPose(pos, yaw, pitch, roll, speed, nowMs) {
        if (!this.connected || this.ws?.readyState !== 1) return
        if (nowMs - this.lastSend < 66) return // ~15 Hz
        this.lastSend = nowMs
        this.ws.send(JSON.stringify({
            type: 'pose',
            id: this.clientId,
            x: +pos.x.toFixed(2),
            y: +pos.y.toFixed(2),
            z: +pos.z.toFixed(2),
            yaw: +yaw.toFixed(3),
            pitch: +pitch.toFixed(3),
            roll: +roll.toFixed(3),
            s: Math.round(speed)
        }))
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

            peer.trailPts.push(peer.group.position.clone())
            if (peer.trailPts.length > peer.maxPts) peer.trailPts.shift()
            const attr = peer.trailLine.geometry.getAttribute('position')
            const arr = attr.array
            for (let i = 0; i < peer.maxPts; i++) {
                const pt = peer.trailPts[Math.min(i, peer.trailPts.length - 1)] || peer.group.position
                arr[i * 3] = pt.x
                arr[i * 3 + 1] = pt.y
                arr[i * 3 + 2] = pt.z
            }
            attr.needsUpdate = true
        }
    }

    notifyCount() {
        this.onCount({
            pilots: this.peers.size + 1,
            live: this.connected
        })
    }
}

