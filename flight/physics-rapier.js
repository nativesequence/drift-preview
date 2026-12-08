// Lazy-loaded Rapier3D WASM runtime, 3-realm system binders, contact router,
// aerodynamic wake impulses, and tactile physics audio for DRIFT MONOLITH (/exhibitions/drift/).
// Built separately by scripts/build.mjs -> rapier-physics.js so Orbital Atlas (/orbit/)
// and #home-orbit stay 100% Rapier-free (+0 bytes) and meridian.js cold growth stays < 15 KB.
import RAPIER from '@dimforge/rapier3d-compat'
import { attachPhysicsAudio } from './audio.js'

const FIXED_DT = 1 / 60
const MAX_SUBSTEPS = 2

const REGION_GRAVITY = {
    meridian: { x: 0, y: 0, z: 0 },
    porcelain: { x: 0, y: -9.8, z: 0 },
    ink: { x: 0, y: 0, z: 0 }
}

let readyPromise = null

export async function loadRapier() {
    if (!readyPromise) {
        readyPromise = Promise.resolve(RAPIER.init()).then(() => {
            // Warm up V8 WASM JIT for World.step once during async boot so frame 1 after load has zero hitch
            try {
                const w = new RAPIER.World({ x: 0, y: 0, z: 0 })
                const eq = new RAPIER.EventQueue(true)
                const rb = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 0, 0))
                w.createCollider(RAPIER.ColliderDesc.ball(1), rb)
                w.step(eq)
                eq.drainCollisionEvents(() => {})
                eq.free()
                w.free()
            } catch { /* ignore */ }
            return RAPIER
        })
    }
    return readyPromise
}

export function createRapierRuntime(R, { isMobile = false } = {}) {
    const maxDynamicBodies = isMobile ? 64 : 110
    const worlds = {}
    const preStepHooks = { meridian: [], porcelain: [], ink: [] }
    const lastContactMs = new Map()

    let accum = 0
    let activeRegion = 'meridian'
    let stepAvgMs = 0
    let stepLastMs = 0
    let stepSamples = 0
    let sys = null

    const shipPos = { x: 0, y: 0, z: 0 }
    const shipVel = { x: 0, y: 0, z: 0 }
    const shipRight = { x: 1, y: 0, z: 0 }
    let shipLiveSpeed = 0

    for (const region of ['meridian', 'porcelain', 'ink']) {
        const world = new R.World(REGION_GRAVITY[region])
        world.timestep = FIXED_DT
        const eventQueue = new R.EventQueue(true)

        const shipBody = world.createRigidBody(
            R.RigidBodyDesc.kinematicPositionBased()
                .setTranslation(0, 0, 0)
                .setCcdEnabled(true)
        )
        const shipCollider = world.createCollider(
            R.ColliderDesc.cuboid(2.6, 1.45, 3.6)
                .setRestitution(0.75)
                .setFriction(0.18)
                .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
            shipBody
        )
        const colliderMeta = new Map()
        colliderMeta.set(shipCollider.handle, {
            kind: 'ship',
            id: 'player-ship',
            index: 0,
            material: 'hull',
            body: shipBody,
            ref: null
        })
        worlds[region] = { region, world, eventQueue, shipBody, shipCollider, colliderMeta, dynamicCount: 0 }
    }

    const canAdd = region => (worlds[region]?.dynamicCount || 0) < maxDynamicBodies
    const regBody = (region, body) => { if (worlds[region] && body) worlds[region].dynamicCount++ }
    const regCol = (region, col, meta) => { if (worlds[region] && col) worlds[region].colliderMeta.set(col.handle, meta) }
    const addHook = (region, fn) => { if (preStepHooks[region]) preStepHooks[region].push(fn) }

    function handleContact(rw, a, b, relSpeed, point, pan, allowAudio) {
        if (!sys) return
        const { monolith, arena, audio, haptics, onSparks } = sys
        const intensity = Math.min(1.15, Math.max(0.24, relSpeed / 36))

        if (rw.region === 'meridian') {
            if (a.kind === 'letter' && b.kind === 'letter') {
                monolith?.onDominoImpact(a.ref, b.ref, point, relSpeed, pan, allowAudio)
                return
            }
            if ((a.kind === 'ship' && b.kind === 'letter') || (b.kind === 'ship' && a.kind === 'letter')) {
                const L = a.kind === 'letter' ? a.ref : b.ref
                monolith?.onShipHitLetter(L, shipVel, point, relSpeed, pan, allowAudio)
                return
            }
            if (a.kind === 'brassShard' || b.kind === 'brassShard' || a.kind === 'ceramicShard' || b.kind === 'ceramicShard') {
                if (allowAudio && relSpeed > 4.5) {
                    const isBrass = a.kind === 'brassShard' || b.kind === 'brassShard'
                    onSparks?.(point, isBrass ? 0xffd578 : 0xf1eee7, Math.min(10, Math.round(4 + intensity * 6)), 8, 34, 0.32)
                    if (isBrass) audio?.brassChime?.(intensity * 0.78, pan)
                    else audio?.ceramicClink?.(intensity * 0.82, pan)
                }
                return
            }
            if (a.kind === 'asteroid' || b.kind === 'asteroid') {
                if (a.kind === 'asteroid' && a.ref) a.ref.disturbed = true
                if (b.kind === 'asteroid' && b.ref) b.ref.disturbed = true
                if (allowAudio && relSpeed > 4.0) {
                    onSparks?.(point, 0xd8c6a6, Math.min(16, Math.round(6 + intensity * 10)), 10, 42, 0.42)
                    audio?.asteroidThud?.(intensity, pan)
                }
                return
            }
            if ((a.kind === 'ship' && b.kind === 'arenaCore') || (b.kind === 'ship' && a.kind === 'arenaCore')) {
                const core = a.kind === 'arenaCore' ? a.ref : b.ref
                arena?.onShipHitCore(core, shipVel, point, relSpeed, pan, allowAudio)
            }
        } else if (rw.region === 'porcelain') {
            if ((a.kind === 'ship' && b.kind === 'pendulum') || (b.kind === 'ship' && a.kind === 'pendulum')) {
                const p = a.kind === 'pendulum' ? a.ref : b.ref
                if (!p?.rb) return
                const m = p.rb.mass()
                const kick = Math.min(34, Math.max(8, relSpeed * 0.45))
                const len = Math.sqrt(shipVel.x * shipVel.x + shipVel.y * shipVel.y + shipVel.z * shipVel.z) + 0.001
                p.rb.applyImpulse({
                    x: (shipVel.x / len) * kick * m,
                    y: (shipVel.y / len) * kick * m * 0.25,
                    z: (shipVel.z / len) * kick * m
                }, true)
                if (allowAudio && p.chimeCooldown <= 0) {
                    p.chimeCooldown = 1.25
                    audio?.porcelainBell?.(p.idx % 3, false)
                    haptics?.nearMiss?.()
                    onSparks?.(p.bobPos, 0xe6c87a, 18, 12, 38, 0.7)
                }
            }
        } else if (rw.region === 'ink') {
            if ((a.kind === 'ship' && b.kind === 'inkDrop') || (b.kind === 'ship' && a.kind === 'inkDrop')) {
                const d = a.kind === 'inkDrop' ? a.ref : b.ref
                if (!d?.rb) return
                const m = d.rb.mass()
                const spd = Math.sqrt(shipVel.x * shipVel.x + shipVel.y * shipVel.y + shipVel.z * shipVel.z) + 0.001
                const kick = Math.min(26, Math.max(8, relSpeed * 0.38))
                const vx = shipVel.x / spd, vz = shipVel.z / spd
                d.rb.applyImpulse({ x: vx * kick * m, y: -kick * 0.35 * m, z: vz * kick * m }, true)
                // cross((0,1,0), (vx, 0, vz)) = (vz, 0, -vx)
                d.rb.applyTorqueImpulse({ x: vz * kick * m * 5.2, y: 0, z: -vx * kick * m * 5.2 }, true)
                if (allowAudio && d.wakeCooldown <= 0) {
                    d.wakeCooldown = 0.65
                    audio?.inkSkim?.(0.85)
                    onSparks?.(d.livePos, 0xf1eee7, 14, 12, 36, 0.55)
                }
            }
        }
    }

    function drainEvents(rw, nowMs) {
        rw.eventQueue.drainCollisionEvents((h1, h2, started) => {
            if (!started) return
            const a = rw.colliderMeta.get(h1)
            const b = rw.colliderMeta.get(h2)
            if (!a || !b || !a.body || !b.body) return

            const vA = a.kind === 'ship' ? shipVel : a.body.linvel()
            const vB = b.kind === 'ship' ? shipVel : b.body.linvel()
            const dvx = vA.x - vB.x, dvy = vA.y - vB.y, dvz = vA.z - vB.z
            const relSpeed = Math.sqrt(dvx * dvx + dvy * dvy + dvz * dvz)
            if (relSpeed < 2.2) return

            const pA = a.body.translation(), pB = b.body.translation()
            const cx = (pA.x + pB.x) * 0.5, cy = (pA.y + pB.y) * 0.5, cz = (pA.z + pB.z) * 0.5
            const rx = cx - shipPos.x, ry = cy - shipPos.y, rz = cz - shipPos.z
            const dist = Math.sqrt(rx * rx + ry * ry + rz * rz) + 0.001
            const pan = Math.max(-1, Math.min(1, (rx * shipRight.x + ry * shipRight.y + rz * shipRight.z) / Math.max(24, dist)))

            const pairKey = a.kind < b.kind ? `${a.kind}:${b.kind}` : `${b.kind}:${a.kind}`
            const throttleMs = pairKey.includes('shard') ? 68 : 45
            const allowAudio = (nowMs - (lastContactMs.get(pairKey) || 0)) >= throttleMs
            if (allowAudio) lastContactMs.set(pairKey, nowMs)

            handleContact(rw, a, b, relSpeed, { x: cx, y: cy, z: cz }, pan, allowAudio)
        })
    }

    function bindAllSystems(systems) {
        sys = systems
        const { monolith, arena, shards, SINGULARITY_POS, porcelain, inkSea, audio, onSparks } = systems
        if (audio) attachPhysicsAudio(audio)

        // A. DRIFT MONOLITH: 5 compound-box letters + pooled ceramic/brass shards
        if (monolith && monolith._phys) {
            const rw = worlds.meridian
            const { letters, LETTER_STROKES, LETTER_SCALE, ceramicPool, brassPool, PHYS_CERAMIC, PHYS_BRASS, isReassembling } = monolith._phys
            monolith._phys.setRapier(R)

            for (const L of letters) {
                if (!canAdd('meridian')) break
                const rb = rw.world.createRigidBody(
                    R.RigidBodyDesc.dynamic()
                        .setTranslation(L.group.position.x, L.group.position.y, L.group.position.z)
                        .setRotation({ x: L.group.quaternion.x, y: L.group.quaternion.y, z: L.group.quaternion.z, w: L.group.quaternion.w })
                        .setLinearDamping(0.42)
                        .setAngularDamping(0.36)
                        .setCcdEnabled(true)
                        .setCanSleep(true)
                )
                regBody('meridian', rb)
                for (const [x, y, w, h, rot = 0] of LETTER_STROKES[L.ch]) {
                    const desc = R.ColliderDesc.cuboid((w * LETTER_SCALE) * 0.5, (h * LETTER_SCALE) * 0.5, (1.66 * LETTER_SCALE) * 0.5)
                        .setTranslation(x * LETTER_SCALE, y * LETTER_SCALE, 0)
                        .setRestitution(0.68)
                        .setFriction(0.22)
                        .setDensity(2.8)
                        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
                    if (rot !== 0) desc.setRotation({ x: 0, y: 0, z: Math.sin(rot * 0.5), w: Math.cos(rot * 0.5) })
                    regCol('meridian', rw.world.createCollider(desc, rb), {
                        kind: 'letter', id: L.id, index: L.idx, material: 'porcelain', body: rb, ref: L
                    })
                }
                if (L.smashed && !isReassembling()) {
                    rb.setLinvel({ x: L.vel.x, y: L.vel.y, z: L.vel.z }, true)
                    rb.setAngvel({ x: L.angVel.x, y: L.angVel.y, z: L.angVel.z }, true)
                } else {
                    rb.sleep()
                }
                L.rb = rb
            }

            const bindShardPool = (pool, cap, hx, hy, hz) => {
                for (let i = 0; i < Math.min(cap, pool.slots.length); i++) {
                    if (!canAdd('meridian')) break
                    const s = pool.slots[i]
                    const rb = rw.world.createRigidBody(
                        R.RigidBodyDesc.dynamic()
                            .setTranslation(0, -9000 - (pool.isBrass ? 500 : 0) - i * 4, 0)
                            .setLinearDamping(0.32)
                            .setAngularDamping(0.28)
                            .setCanSleep(true)
                    )
                    regBody('meridian', rb)
                    const col = rw.world.createCollider(
                        R.ColliderDesc.cuboid(hx, hy, hz)
                            .setRestitution(0.72)
                            .setFriction(0.2)
                            .setDensity(pool.isBrass ? 0.12 : 0.08)
                            .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
                        rb
                    )
                    regCol('meridian', col, {
                        kind: pool.isBrass ? 'brassShard' : 'ceramicShard',
                        id: `${pool.isBrass ? 'brass' : 'ceramic'}-${i}`,
                        index: i,
                        material: pool.isBrass ? 'brass' : 'porcelain',
                        body: rb,
                        ref: s
                    })
                    rb.setEnabled(false)
                    s.rb = rb
                }
            }
            bindShardPool(ceramicPool, PHYS_CERAMIC, 0.58, 0.36, 0.18)
            bindShardPool(brassPool, PHYS_BRASS, 0.78, 0.13, 0.13)
        }

        // D. SENTINEL KINETIC ARENA: 6 Pinball Volatile Plasma Cores + spring tether
        if (arena && arena.cores) {
            const rw = worlds.meridian
            for (let i = 0; i < arena.cores.length; i++) {
                if (!canAdd('meridian')) break
                const c = arena.cores[i]
                const rb = rw.world.createRigidBody(
                    R.RigidBodyDesc.dynamic()
                        .setTranslation(c.pos.x, c.pos.y, c.pos.z)
                        .setLinearDamping(0.32)
                        .setAngularDamping(0.24)
                        .setCcdEnabled(true)
                        .setCanSleep(true)
                )
                regBody('meridian', rb)
                const col = rw.world.createCollider(
                    R.ColliderDesc.ball(2.85)
                        .setRestitution(0.86)
                        .setFriction(0.12)
                        .setDensity(0.65)
                        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
                    rb
                )
                regCol('meridian', col, { kind: 'arenaCore', id: c.id, index: c.slot, material: 'plasma', body: rb, ref: c })
                if (!c.alive) rb.setEnabled(false)
                else rb.sleep()
                c.rb = rb
            }
            addHook('meridian', () => {
                for (let i = 0; i < arena.cores.length; i++) {
                    const c = arena.cores[i]
                    if (!c.alive || !c.rb || !c.rb.isEnabled()) continue
                    const tr = c.rb.translation()
                    const dx = c.home.x - tr.x, dy = c.home.y - tr.y, dz = c.home.z - tr.z
                    if (dx * dx + dy * dy + dz * dz > 0.25) {
                        const k = 0.44 * c.rb.mass()
                        c.rb.resetForces(false)
                        c.rb.addForce({ x: dx * k, y: dy * k, z: dz * k }, true)
                    } else if (!c.rb.isSleeping()) {
                        c.rb.resetForces(false)
                    }
                }
            })
        }

        // C. MERIDIAN ASTEROID BILLIARDS & SINGULARITY ORBITAL CAPTURE (36 shards)
        if (shards && SINGULARITY_POS) {
            const rw = worlds.meridian
            for (let i = 0; i < shards.length; i++) {
                if (!canAdd('meridian')) break
                const s = shards[i]
                const rb = rw.world.createRigidBody(
                    R.RigidBodyDesc.dynamic()
                        .setTranslation(s.pos.x, s.pos.y, s.pos.z)
                        .setRotation({ x: s.quat.x, y: s.quat.y, z: s.quat.z, w: s.quat.w })
                        .setLinearDamping(0.06)
                        .setAngularDamping(0.05)
                        .setCanSleep(true)
                )
                regBody('meridian', rb)
                const col = rw.world.createCollider(
                    R.ColliderDesc.ball(s.radius)
                        .setRestitution(0.72)
                        .setFriction(0.18)
                        .setDensity(1.25)
                        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
                    rb
                )
                regCol('meridian', col, { kind: 'asteroid', id: s.id, index: i, material: 'obsidian', body: rb, ref: s })
                rb.sleep()
                s.rb = rb
            }
            addHook('meridian', () => {
                for (let i = 0; i < shards.length; i++) {
                    const s = shards[i]
                    if (!s.rb) continue
                    const tr = s.rb.translation()
                    const dx = SINGULARITY_POS.x - tr.x
                    const dy = SINGULARITY_POS.y - tr.y
                    const dz = SINGULARITY_POS.z - tr.z
                    const distSq = dx * dx + dy * dy + dz * dz
                    if (distSq < 54 * 54) {
                        onSparks?.({ x: tr.x, y: tr.y, z: tr.z }, 0xffc768, 18, 16, 54, 0.55)
                        s.swallowCount++
                        s.captured = false
                        s.disturbed = false
                        let rx = s.home.x, ry = s.home.y, rz = s.home.z
                        if (s.home.distanceTo(SINGULARITY_POS) < 280) {
                            rx = 320 + (i % 7) * 45
                            ry = ((i % 5) - 2) * 35
                            rz = -280 - (i % 6) * 55
                        }
                        s.pos.set(rx, ry, rz)
                        s.rb.resetForces(false)
                        s.rb.setTranslation({ x: rx, y: ry, z: rz }, false)
                        s.rb.setLinvel({ x: 0, y: 0, z: 0 }, false)
                        s.rb.setAngvel({ x: 0, y: 0, z: 0 }, false)
                        s.rb.sleep()
                    } else if (distSq < 260 * 260) {
                        const dist = Math.sqrt(distSq)
                        const invD = 1 / dist
                        const nx = dx * invD, ny = dy * invD, nz = dz * invD
                        const tLen = Math.sqrt(nz * nz + nx * nx) || 1
                        const tx = nz / tLen, tz = -nx / tLen
                        const m = s.rb.mass()
                        const aGrav = 1.65e6 / Math.max(distSq, 3600)
                        const aTan = aGrav * 0.44
                        s.captured = true
                        s.disturbed = true
                        s.rb.resetForces(false)
                        s.rb.addForce({
                            x: (nx * aGrav + tx * aTan) * m,
                            y: ny * aGrav * m,
                            z: (nz * aGrav + tz * aTan) * m
                        }, true)
                        const lv = s.rb.linvel()
                        const spdSq = lv.x * lv.x + lv.y * lv.y + lv.z * lv.z
                        if (spdSq > 250 * 250) {
                            const sc = 250 / Math.sqrt(spdSq)
                            s.rb.setLinvel({ x: lv.x * sc, y: lv.y * sc, z: lv.z * sc }, false)
                        }
                    } else if (s.captured) {
                        s.captured = false
                        s.rb.resetForces(false)
                    }
                }
            })
        }

        // B. THE PORCELAIN EXPANSE: 10 JointData.spherical Plumb Pendulums + aerodynamic wake
        if (porcelain && porcelain.PENDULUM_DEFS) {
            const rw = worlds.porcelain
            const L = porcelain.PENDULUM_LEN || 132
            const omega = Math.sqrt(9.8 / L)
            for (let i = 0; i < porcelain.PENDULUM_DEFS.length; i++) {
                if (!canAdd('porcelain')) break
                const p = porcelain.PENDULUM_DEFS[i]
                const anchorRb = rw.world.createRigidBody(
                    R.RigidBodyDesc.fixed().setTranslation(p.pivot.x, p.pivot.y, p.pivot.z)
                )
                const bobRb = rw.world.createRigidBody(
                    R.RigidBodyDesc.dynamic()
                        .setTranslation(p.pivot.x, p.pivot.y - L, p.pivot.z)
                        .setLinearDamping(0.08)
                        .setAngularDamping(0.18)
                        .setCanSleep(false)
                )
                regBody('porcelain', bobRb)
                const col = rw.world.createCollider(
                    R.ColliderDesc.ball(7.4)
                        .setRestitution(0.45)
                        .setFriction(0.16)
                        .setDensity(2.0)
                        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
                    bobRb
                )
                rw.world.createImpulseJoint(
                    R.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: L, z: 0 }),
                    anchorRb,
                    bobRb,
                    true
                )
                const v0 = p.amp * L * omega * Math.cos(p.phase)
                bobRb.setLinvel(p.axis === 'x' ? { x: 0, y: 0, z: v0 } : { x: v0, y: 0, z: 0 }, true)
                regCol('porcelain', col, { kind: 'pendulum', id: `pendulum-${i}`, index: i, material: 'porcelain', body: bobRb, ref: p })
                p.anchorRb = anchorRb
                p.rb = bobRb
            }

            addHook('porcelain', fixedDt => {
                if (shipLiveSpeed <= 18) return
                const invSpd = 1 / (shipLiveSpeed + 0.01)
                const svx = shipVel.x * invSpd, svy = shipVel.y * invSpd, svz = shipVel.z * invSpd
                for (let i = 0; i < porcelain.PENDULUM_DEFS.length; i++) {
                    const p = porcelain.PENDULUM_DEFS[i]
                    if (!p.rb) continue
                    const tr = p.rb.translation()
                    const dx = tr.x - shipPos.x, dy = tr.y - shipPos.y, dz = tr.z - shipPos.z
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
                    if (dist < 44) {
                        const prox = 1 - dist / 44
                        const invD = 1 / (dist + 0.01)
                        const wakeMag = p.rb.mass() * prox * prox * Math.min(145, shipLiveSpeed) * fixedDt * 2.4
                        p.rb.applyImpulse({
                            x: (svx * 0.72 + dx * invD * 0.28) * wakeMag,
                            y: (svy * 0.25 + dy * invD * 0.12) * wakeMag,
                            z: (svz * 0.72 + dz * invD * 0.28) * wakeMag
                        }, true)
                        if (prox > 0.28 && p.chimeCooldown <= 0) {
                            p.chimeCooldown = 1.6
                            audio?.porcelainBell?.(i % 3, false)
                            onSparks?.(tr, 0xe6c87a, 14, 10, 32, 0.65)
                        }
                    }
                }
            })
        }

        // E. THE INK SEA: 11 Buoyant Wake-Tilting Floating Drop Monoliths
        if (inkSea && inkSea.DROP_DEFS) {
            const rw = worlds.ink
            for (let i = 0; i < inkSea.DROP_DEFS.length; i++) {
                if (!canAdd('ink')) break
                const d = inkSea.DROP_DEFS[i]
                const rb = rw.world.createRigidBody(
                    R.RigidBodyDesc.dynamic()
                        .setTranslation(d.pos.x, d.pos.y, d.pos.z)
                        .setLinearDamping(1.15)
                        .setAngularDamping(1.35)
                        .setCanSleep(false)
                )
                regBody('ink', rb)
                const col = rw.world.createCollider(
                    R.ColliderDesc.capsule(10.5 * d.sc, 6.2 * d.sc)
                        .setRestitution(0.45)
                        .setFriction(0.18)
                        .setDensity(1.4)
                        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
                    rb
                )
                regCol('ink', col, { kind: 'inkDrop', id: `ink-drop-${i}`, index: i, material: 'obsidian', body: rb, ref: d })
                d.rb = rb
            }
            addHook('ink', fixedDt => {
                const t = inkSea.getSimTime ? inkSea.getSimTime() : 0
                const invSpd = shipLiveSpeed > 24 ? (1 / (shipLiveSpeed + 0.01)) : 0
                const svx = shipVel.x * invSpd, svz = shipVel.z * invSpd
                for (let i = 0; i < inkSea.DROP_DEFS.length; i++) {
                    const d = inkSea.DROP_DEFS[i]
                    if (!d.rb) continue
                    const tr = d.rb.translation()
                    const qr = d.rb.rotation()
                    const m = d.rb.mass()
                    const targetY = d.pos.y + Math.sin(t * d.freq + d.phase) * 3.4
                    const kLin = 2.4 * m
                    d.rb.resetForces(false)
                    d.rb.addForce({
                        x: (d.pos.x - tr.x) * kLin,
                        y: (targetY - tr.y) * kLin * 1.15,
                        z: (d.pos.z - tr.z) * kLin
                    }, true)
                    // Rotate (0, 1, 0) by qr and compute upright righting torque cross(u, (0,1,0)) = (-uz, 0, ux)
                    const ux = 2 * (qr.x * qr.y - qr.w * qr.z)
                    const uz = 2 * (qr.y * qr.z + qr.w * qr.x)
                    const kRot = 24.0 * m * d.sc * d.sc
                    const av = d.rb.angvel()
                    d.rb.resetTorques(false)
                    d.rb.addTorque({ x: -uz * kRot, y: -av.y * m * 8.0, z: ux * kRot }, true)

                    // Sea-skim wake rocks, tilts, and bobs nearby floating ink-drop monoliths
                    if (invSpd > 0) {
                        const wakeRadius = 64 * d.sc
                        const dx = tr.x - shipPos.x, dy = tr.y - shipPos.y, dz = tr.z - shipPos.z
                        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
                        if (dist < wakeRadius) {
                            const prox = 1 - dist / wakeRadius
                            const p2 = prox * prox
                            const spdCap = Math.min(155, shipLiveSpeed)
                            const imp = m * p2 * spdCap * fixedDt * 3.2
                            d.rb.applyImpulse({ x: svx * imp, y: -imp * 0.45, z: svz * imp }, true)
                            const tq = m * d.sc * d.sc * p2 * spdCap * fixedDt * 18.0
                            d.rb.applyTorqueImpulse({ x: svz * tq, y: 0, z: -svx * tq }, true)
                            if (prox > 0.25 && d.wakeCooldown <= 0) {
                                d.wakeCooldown = 0.72
                                onSparks?.(tr, 0xf1eee7, 10, 10, 32, 0.55)
                                audio?.inkSkim?.(0.55 + prox * 0.35)
                            }
                        }
                    }
                }
            })
        }
    }

    const debug = {
        getAsteroidState(idx = 0) {
            const s = sys?.shards?.[idx]
            if (!s) return null
            const lv = s.rb ? s.rb.linvel() : { x: 0, y: 0, z: 0 }
            const av = s.rb ? s.rb.angvel() : { x: 0, y: 0, z: 0 }
            return {
                id: s.id,
                pos: s.pos.toArray().map(v => +v.toFixed(2)),
                vel: [+lv.x.toFixed(2), +lv.y.toFixed(2), +lv.z.toFixed(2)],
                speed: +Math.sqrt(lv.x * lv.x + lv.y * lv.y + lv.z * lv.z).toFixed(2),
                angSpeed: +Math.sqrt(av.x * av.x + av.y * av.y + av.z * av.z).toFixed(2),
                disturbed: s.disturbed,
                captured: s.captured,
                swallowCount: s.swallowCount,
                distToSingularity: +s.pos.distanceTo(sys.SINGULARITY_POS).toFixed(2),
                hasRapierBody: Boolean(s.rb)
            }
        },
        placeAsteroidForBilliard(idxA = 0, idxB = 1) {
            const a = sys?.shards?.[idxA], b = sys?.shards?.[idxB]
            if (!a?.rb || !b?.rb) return false
            const gap = a.radius + b.radius + 14
            a.pos.set(-gap, 60, -260)
            b.pos.set(0, 60, -260)
            a.disturbed = true; b.disturbed = false
            a.rb.setTranslation({ x: a.pos.x, y: a.pos.y, z: a.pos.z }, true)
            a.rb.setLinvel({ x: 52, y: 0, z: 0 }, true)
            a.rb.setAngvel({ x: 0, y: 0, z: 0 }, true)
            b.rb.setTranslation({ x: b.pos.x, y: b.pos.y, z: b.pos.z }, true)
            b.rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
            b.rb.setAngvel({ x: 0, y: 0, z: 0 }, true)
            b.rb.wakeUp()
            return true
        },
        placeAsteroidNearSingularity(idx = 2) {
            const s = sys?.shards?.[idx]
            if (!s?.rb) return false
            const sp = sys.SINGULARITY_POS
            s.pos.set(sp.x + 195, sp.y, sp.z)
            s.disturbed = true
            s.rb.setTranslation({ x: s.pos.x, y: s.pos.y, z: s.pos.z }, true)
            s.rb.setLinvel({ x: 0, y: 0, z: 32 }, true)
            s.rb.wakeUp()
            return true
        }
    }

    return {
        RAPIER: R,
        maxDynamicBodies,
        shipVel,
        debug,
        setActiveRegion(region) {
            if (activeRegion !== region) {
                activeRegion = region
                accum = 0
            }
        },
        syncShipImmediate(region, pos, quat) {
            const rw = worlds[region || activeRegion]
            if (!rw) return
            rw.shipBody.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true)
            rw.shipBody.setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w }, true)
            rw.shipBody.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z })
            rw.shipBody.setNextKinematicRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w })
            shipPos.x = pos.x; shipPos.y = pos.y; shipPos.z = pos.z
        },
        step(dt, region, { pilotPos, pilotQuat, pilotVel, pilotRight, paused = false, nowMs = performance.now() } = {}) {
            activeRegion = region
            if (paused) return false
            const rw = worlds[region]
            if (!rw) return false

            if (pilotPos) {
                shipPos.x = pilotPos.x; shipPos.y = pilotPos.y; shipPos.z = pilotPos.z
                rw.shipBody.setNextKinematicTranslation(shipPos)
            }
            if (pilotQuat) {
                rw.shipBody.setNextKinematicRotation({ x: pilotQuat.x, y: pilotQuat.y, z: pilotQuat.z, w: pilotQuat.w })
            }
            if (pilotVel) {
                shipVel.x = pilotVel.x; shipVel.y = pilotVel.y; shipVel.z = pilotVel.z
                shipLiveSpeed = Math.sqrt(shipVel.x * shipVel.x + shipVel.y * shipVel.y + shipVel.z * shipVel.z)
            }
            if (pilotRight) {
                shipRight.x = pilotRight.x; shipRight.y = pilotRight.y; shipRight.z = pilotRight.z
            }

            accum = Math.min(accum + Math.min(dt, FIXED_DT * MAX_SUBSTEPS), FIXED_DT * MAX_SUBSTEPS)
            let substeps = 0
            let stepMsTotal = 0
            const hooks = preStepHooks[region]
            while (accum >= FIXED_DT && substeps < MAX_SUBSTEPS) {
                for (let i = 0; i < hooks.length; i++) hooks[i](FIXED_DT, rw)
                const t0 = performance.now()
                rw.world.step(rw.eventQueue)
                stepMsTotal += performance.now() - t0
                drainEvents(rw, nowMs)
                accum -= FIXED_DT
                substeps++
            }
            if (substeps > 0) {
                const perStep = stepMsTotal / substeps
                stepLastMs = perStep
                stepSamples++
                // Skip very first cold-cache step if an outlier spike occurred, then smooth steadily
                if (stepSamples === 1) {
                    stepAvgMs = perStep
                } else if (stepSamples === 2 && stepAvgMs > perStep * 4) {
                    stepAvgMs = perStep
                } else {
                    const alpha = stepSamples < 16 ? (1 / stepSamples) : 0.1
                    stepAvgMs += (perStep - stepAvgMs) * alpha
                }
            }
            return substeps > 0
        },
        bindAllSystems,
        getTelemetry() {
            return {
                backend: 'rapier',
                bootState: 'ready',
                stepAvgMs: +stepAvgMs.toFixed(3),
                stepLastMs: +stepLastMs.toFixed(3),
                stepSamples,
                maxDynamicBodies,
                bodies: {
                    meridian: worlds.meridian.dynamicCount,
                    porcelain: worlds.porcelain.dynamicCount,
                    ink: worlds.ink.dynamicCount,
                    active: worlds[activeRegion]?.dynamicCount || 0
                }
            }
        }
    }
}

export { RAPIER }
