// Persistent shared sky & live multiplayer presence for DRIFT.
// Connects to /ws when served by server/relay.mjs (or Cloudflare Durable Object),
// and gracefully falls back to localStorage persistence when offline.
import { createShip } from './ship.js'
import { SEED_BEACONS } from './atlas.js'

const STORAGE_KEY = 'tu-drift-beacons-v1'

export class SharedSky {
    constructor(T, scene, { onCount, onBeaconChime } = {}) {
        this.T = T
        this.scene = scene
        this.onCount = onCount || (() => {})
        this.onBeaconChime = onBeaconChime || (() => {})

        this.clientId = 'pilot-' + Math.random().toString(36).slice(2, 8)
        this.ws = null
        this.connected = false
        this.lastSend = 0

        this.peers = new Map() // id -> { group, ship, targetPos, targetQuat, trailPts, trailLine, lastSeen }
        this.beacons = new Map() // id -> { data, group, ring }
        this.chimedBeacons = new Set()

        this.loadLocalBeacons()
        this.connect()
    }

    loadLocalBeacons() {
        for (const b of SEED_BEACONS) this.addBeaconMesh(b)
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
            for (const b of saved) this.addBeaconMesh(b)
        } catch {}
        this.notifyCount()
    }

    saveLocalBeacon(beacon) {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
            if (!saved.some(x => x.id === beacon.id)) {
                saved.push(beacon)
                localStorage.setItem(STORAGE_KEY, JSON.stringify(saved.slice(-48)))
            }
        } catch {}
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
                        for (const b of msg.beacons || []) this.addBeaconMesh(b)
                        for (const p of msg.peers || []) if (p.id !== this.clientId) this.upsertPeer(p)
                        this.notifyCount()
                    } else if (msg.type === 'pose' && msg.id && msg.id !== this.clientId) {
                        this.upsertPeer(msg)
                        this.notifyCount()
                    } else if (msg.type === 'leave' && msg.id) {
                        this.removePeer(msg.id)
                        this.notifyCount()
                    } else if (msg.type === 'beacon' && msg.beacon) {
                        this.addBeaconMesh(msg.beacon)
                        this.saveLocalBeacon(msg.beacon)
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

    addBeaconMesh(b) {
        if (!b || !b.id || this.beacons.has(b.id)) return
        const T = this.T
        const group = new T.Group()
        group.position.set(b.x, b.y, b.z)

        const color = new T.Color(b.color || '#8be8ff')
        const core = new T.Mesh(
            new T.OctahedronGeometry(0.65, 0),
            new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
        )
        const ring = new T.Mesh(
            new T.TorusGeometry(1.75, 0.045, 8, 40),
            new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
        )
        const spire = new T.Mesh(
            new T.CylinderGeometry(0.02, 0.02, 16, 6),
            new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false })
        )
        group.add(core, ring, spire)
        this.scene.add(group)
        this.beacons.set(b.id, { data: b, group, core, ring })
    }

    dropBeacon(pos, accent = '#8be8ff', label) {
        const beacon = {
            id: 'b-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
            label: label || `SIGNAL · ${this.clientId.slice(-4).toUpperCase()}`,
            x: +pos.x.toFixed(1),
            y: +pos.y.toFixed(1),
            z: +pos.z.toFixed(1),
            color: accent,
            ts: Date.now()
        }
        this.addBeaconMesh(beacon)
        this.saveLocalBeacon(beacon)
        if (this.connected && this.ws?.readyState === 1) {
            this.ws.send(JSON.stringify({ type: 'beacon', beacon }))
        }
        this.notifyCount()
        return beacon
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

    update(dt, time, pilotPos) {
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

        // Animate persistent orbital beacons & trigger acoustic chimes on flyby
        for (const [id, b] of this.beacons) {
            b.core.rotation.y += dt * 0.9
            b.ring.rotation.x = Math.sin(time * 0.7 + b.data.x) * 0.6
            b.ring.rotation.y += dt * 0.55
            const d = pilotPos.distanceTo(b.group.position)
            if (d < 16 && !this.chimedBeacons.has(id)) {
                this.chimedBeacons.add(id)
                this.onBeaconChime(b.data)
            } else if (d > 28 && this.chimedBeacons.has(id)) {
                this.chimedBeacons.delete(id)
            }
        }
    }

    notifyCount() {
        this.onCount({
            pilots: this.peers.size + 1,
            beacons: this.beacons.size,
            live: this.connected
        })
    }
}
