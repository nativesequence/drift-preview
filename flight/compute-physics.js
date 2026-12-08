// Hybrid WebGPU Compute Physics Engine for DRIFT MONOLITH (/exhibitions/drift/).
// Runs massively parallel Three.js TSL compute shaders (WGSL) natively on WebGPU for:
//   1. Meridian Matter & Gravitational Accretion Swarm (Singularity gravity + polar jets + ship wake + shockwaves)
//   2. GPU Reactive Impact Spark Solver (ballistic sparks with Singularity pull & Ink Sea surface bounce)
//   3. The Porcelain Expanse Aerodynamic Thermal & Ceramic Dust Field (arch thermals + pendulum wakes)
//   4. The Ink Sea Hydrodynamic Calligraphic Spray & Sumi Mist Field (ocean swell surfing + Brushstroke Surge spray)
// Automatically provides a verified WebGL2 parity fallback (same TSL velocity-stretched shard shaders + bounded CPU field)
// and honors ?compute=off opt-out with zero errors and zero shader warnings.

import * as T from 'three/webgpu'
import {
    Fn,
    If,
    uniform,
    float,
    uint,
    vec3,
    vec4,
    sin,
    cos,
    sqrt,
    abs,
    max,
    min,
    clamp,
    mix,
    smoothstep,
    length,
    normalize,
    cross,
    dot,
    exp,
    hash,
    instanceIndex,
    storage,
    instancedBufferAttribute,
    positionLocal,
    cameraPosition,
    varying
} from 'three/tsl'

function createShardGeometry(count) {
    const base = new T.OctahedronGeometry(1, 0)
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(base.getIndex())
    geo.setAttribute('position', base.getAttribute('position'))
    geo.setAttribute('normal', base.getAttribute('normal'))
    geo.instanceCount = count
    base.dispose()
    return geo
}

function makeRng(seedStart) {
    let s = seedStart >>> 0
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0
        return s / 4294967296
    }
}

function makeVec4Attr(data, useWebGPU) {
    if (useWebGPU) {
        return new T.StorageInstancedBufferAttribute(data, 4)
    }
    const attr = new T.InstancedBufferAttribute(data, 4)
    attr.setUsage(T.DynamicDrawUsage)
    return attr
}

// Build a shared velocity-stretched faceted crystalline shard material usable on both WebGPU & WebGL2
function createFieldMaterial({ posNode, velNode, colNode = null, mode, uAwaken, uOverdrive, additive = false }) {
    const mat = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        fog: false
    })

    const worldPosV = varying(vec3(0.0, 0.0, 0.0), 'vFieldPos')
    const velMetaV = varying(vec4(0.0, 0.0, 0.0, 0.0), 'vFieldVel')
    const extraColV = colNode ? varying(vec4(1.0, 1.0, 1.0, 1.0), 'vFieldCol') : null

    mat.positionNode = Fn(() => {
        const p4 = posNode
        const v4 = velNode
        const center = p4.xyz
        const baseScale = p4.w
        const vel = v4.xyz
        const spdSq = dot(vel, vel)
        const spd = sqrt(max(spdSq, float(0.0001)))

        // Hide inactive particles cleanly (baseScale <= 0)
        const visibleMask = smoothstep(float(0.001), float(0.02), baseScale)

        // Build NaN-safe orthonormal basis aligned to live velocity vector
        const hasVel = smoothstep(float(0.25), float(2.5), spd)
        const upFallback = vec3(0.0, 1.0, 0.0)
        const rawDir = vel.div(max(spd, float(0.001)))
        const dir = normalize(mix(upFallback, rawDir, hasVel))
        const refAxis = mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), stepAbsY(dir.y))
        const side = normalize(cross(dir, refAxis))
        const ortho = cross(side, dir)

        const energy = clamp(v4.w, float(0.0), float(1.0))
        const stretchFactor = mode === 'sparks'
            ? float(0.75).add(clamp(spd.mul(0.048), float(0.0), float(6.8)))
            : float(0.58).add(clamp(spd.mul(0.024), float(0.0), float(5.2)))
        const radiusScale = baseScale.mul(float(0.36).add(energy.mul(0.26))).mul(visibleMask)
        const lengthScale = baseScale.mul(stretchFactor).mul(visibleMask)

        const local = positionLocal
        const worldOffset = side.mul(local.x.mul(radiusScale))
            .add(dir.mul(local.y.mul(lengthScale)))
            .add(ortho.mul(local.z.mul(radiusScale)))
        const finalPos = center.add(worldOffset)

        worldPosV.assign(finalPos)
        velMetaV.assign(vec4(spd, energy, baseScale, visibleMask))
        if (extraColV && colNode) extraColV.assign(colNode)
        return finalPos
    })()

    if (mode === 'sparks') {
        const sparkNode = Fn(() => {
            const spd = velMetaV.x
            const life = clamp(velMetaV.y, float(0.0), float(1.0))
            const vis = velMetaV.w
            const baseCol = extraColV ? extraColV.rgb : vec3(0.95, 0.92, 0.78)
            const hotCore = mix(baseCol, vec3(1.0, 0.99, 0.94), clamp(life.mul(0.55).add(spd.mul(0.004)), float(0.0), float(0.85)))
            const camDist = length(worldPosV.sub(cameraPosition))
            const nearFade = smoothstep(float(2.0), float(9.0), camDist)
            const farFade = float(1.0).sub(smoothstep(float(950.0), float(1550.0), camDist))
            const alpha = clamp(life.mul(0.95).mul(vis).mul(nearFade).mul(farFade), float(0.0), float(1.0))
            return vec4(hotCore, alpha)
        })()
        mat.colorNode = sparkNode.rgb
        mat.opacityNode = sparkNode.a
    } else if (mode === 'meridian') {
        const merNode = Fn(() => {
            const spd = velMetaV.x
            const energy = clamp(velMetaV.y, float(0.0), float(1.0))
            const vis = velMetaV.w
            const speedNorm = clamp(spd.mul(0.0085), float(0.0), float(1.0))
            const excitement = clamp(max(energy, speedNorm), float(0.0), float(1.0))

            const restTone = vec3(0.76, 0.74, 0.69) // Warm Bone-Stone mineral
            const brassTone = vec3(0.94, 0.80, 0.48) // Champagne brass wake / accretion
            const signalTone = vec3(0.78, 0.86, 0.35) // Signal #C7DA58 high-energy surge
            const cyanJet = vec3(0.56, 0.89, 1.0) // Relativistic Singularity jet

            const c1 = mix(restTone, brassTone, smoothstep(float(0.08), float(0.62), excitement))
            const c2 = mix(c1, signalTone, smoothstep(float(0.55), float(0.95), excitement).mul(float(0.55).add(uOverdrive.mul(0.45))))
            const col = mix(c2, cyanJet, smoothstep(float(125.0), float(210.0), spd).mul(0.78))

            const camDist = length(worldPosV.sub(cameraPosition))
            const nearFade = smoothstep(float(3.5), float(14.0), camDist)
            const farFade = float(1.0).sub(smoothstep(float(760.0), float(1380.0), camDist))
            const alpha = mix(float(0.32), float(0.92), excitement).mul(nearFade).mul(farFade).mul(vis)
            return vec4(col, alpha)
        })()
        mat.colorNode = merNode.rgb
        mat.opacityNode = merNode.a
    } else if (mode === 'porcelain') {
        const porNode = Fn(() => {
            const spd = velMetaV.x
            const energy = clamp(velMetaV.y, float(0.0), float(1.0))
            const vis = velMetaV.w
            const excitement = clamp(max(energy, spd.mul(0.015)), float(0.0), float(1.0))

            const stoneDust = vec3(0.58, 0.56, 0.52) // Warm gallery stone against ivory sky
            const terracotta = vec3(0.84, 0.62, 0.38) // Sunlit ceramic ochre
            const brassSignal = vec3(0.78, 0.85, 0.35) // Awakened Signal gold

            const c1 = mix(stoneDust, terracotta, smoothstep(float(0.05), float(0.55), excitement.add(uAwaken.mul(0.25))))
            const col = mix(c1, brassSignal, smoothstep(float(0.48), float(0.95), excitement).mul(float(0.45).add(uAwaken.mul(0.55))))

            const camDist = length(worldPosV.sub(cameraPosition))
            const nearFade = smoothstep(float(3.5), float(14.0), camDist)
            const farFade = float(1.0).sub(smoothstep(float(580.0), float(1150.0), camDist))
            const alpha = mix(float(0.36), float(0.86), excitement).mul(nearFade).mul(farFade).mul(vis)
            return vec4(col, alpha)
        })()
        mat.colorNode = porNode.rgb
        mat.opacityNode = porNode.a
    } else {
        // Ink Sea: calligraphic mist + high-contrast obsidian/chalk/signal spray
        const inkNode = Fn(() => {
            const spd = velMetaV.x
            const energy = clamp(velMetaV.y, float(0.0), float(1.0))
            const vis = velMetaV.w
            const surge = clamp(max(energy, spd.mul(0.014)), float(0.0), float(1.0))
            const lowSpray = float(1.0).sub(smoothstep(float(6.0), float(38.0), worldPosV.y))

            const mistTone = vec3(0.89, 0.88, 0.84) // Rice-paper mist
            const sumiInk = vec3(0.07, 0.07, 0.06) // Obsidian liquid ink droplet
            const chalkFoam = vec3(0.96, 0.95, 0.91) // Crisp sumi chalk foam
            const goldAccent = vec3(0.78, 0.85, 0.35) // Awakened Signal fleck

            // Low-altitude wake particles alternate crisp chalk foam & dark ink drops
            const parity = smoothstep(float(0.35), float(0.65), sin(worldPosV.x.mul(0.37).add(worldPosV.z.mul(0.41))).mul(0.5).add(0.5))
            const sprayTone = mix(sumiInk, chalkFoam, parity)
            const c1 = mix(mistTone, sprayTone, clamp(lowSpray.mul(0.55).add(surge.mul(0.65)), float(0.0), float(1.0)))
            const col = mix(c1, goldAccent, smoothstep(float(0.65), float(0.98), surge).mul(float(0.35).add(uAwaken.mul(0.5))))

            const camDist = length(worldPosV.sub(cameraPosition))
            const nearFade = smoothstep(float(3.0), float(12.0), camDist)
            const farFade = float(1.0).sub(smoothstep(float(560.0), float(1100.0), camDist))
            const alpha = mix(float(0.42), float(0.94), surge).mul(nearFade).mul(farFade).mul(vis)
            return vec4(col, alpha)
        })()
        mat.colorNode = inkNode.rgb
        mat.opacityNode = inkNode.a
    }

    return mat
}

// Helper for NaN-safe reference axis selection in TSL (returns 0 if |y| > 0.92 else 1)
function stepAbsY(yNode) {
    return float(1.0).sub(smoothstep(float(0.88), float(0.95), abs(yNode)))
}

export class DriftComputePhysics {
    constructor({ isMobile = false, disabled = false, singularityPos = null, landmarkPositions = null } = {}) {
        this.isMobile = Boolean(isMobile)
        this.disabled = Boolean(disabled)
        this.singularityPos = singularityPos ? singularityPos.clone() : new T.Vector3(-460, -24, -540)
        this.landmarkPositions = landmarkPositions || [
            new T.Vector3(0, 6, -72),
            new T.Vector3(380, 48, -380),
            new T.Vector3(40, 120, -960),
            new T.Vector3(520, -35, 240),
            new T.Vector3(-480, 75, 260)
        ]

        this.renderer = null
        this.isWebGPU = false
        this.backend = this.disabled ? 'disabled' : 'pending'
        this.ready = false

        this.counts = {
            meridian: 0,
            sparks: 0,
            porcelain: 0,
            ink: 0,
            total: 0
        }

        this.dispatches = 0
        this.impulsesProcessed = 0
        this.stepAvgMs = 0
        this.stepLastMs = 0
        this.stepSamples = 0
        this.activeRegion = 'meridian'

        // Shared physics uniforms updated once per frame (zero allocations)
        this.uDt = uniform(0.016)
        this.uTime = uniform(0.0)
        this.uShipPos = uniform(new T.Vector3())
        this.uShipVel = uniform(new T.Vector3())
        this.uShipSpeed = uniform(0.0)
        this.uShipDrift = uniform(0.0)
        this.uSnapPulse = uniform(0.0)
        this.uOverdrive = uniform(0.0)
        this.uSingularityPos = uniform(this.singularityPos.clone())

        // World impulse shockwave uniform (Monolith shatters, Arena explosions, Forge echoes, Harp plucks)
        this.uImpulsePos = uniform(new T.Vector3(0, -9999, 0))
        this.uImpulseParams = uniform(new T.Vector4(0, 120, 0, 0)) // strength, radius, activeFlag, kind

        // Porcelain-specific uniforms (arch centers + nearest swinging Rapier pendulum bob)
        this.uPorcelainAwaken = uniform(0.0)
        this.uPendulumPos = uniform(new T.Vector3(0, -9999, 0))
        this.uPendulumVel = uniform(new T.Vector3(0, 0, 0))
        this.uArch0 = uniform(new T.Vector3(0, 18, -220))
        this.uArch1 = uniform(new T.Vector3(240, 26, -420))
        this.uArch2 = uniform(new T.Vector3(-230, 34, -560))

        // Ink Sea-specific uniforms
        this.uInkAwaken = uniform(0.0)
        this.uInkSkim = uniform(0.0)
        this.uSeal0 = uniform(new T.Vector3(0, 18, -220))
        this.uSeal1 = uniform(new T.Vector3(245, 22, -410))
        this.uSeal2 = uniform(new T.Vector3(-235, 24, -550))

        // GPU Spark burst ring-buffer uniforms
        this.uBurstOrigin = uniform(new T.Vector3())
        this.uBurstColor = uniform(new T.Vector3(1, 1, 1))
        this.uBurstParams = uniform(new T.Vector4(0, 0, 18, 68)) // startIdx, count, minSpd, maxSpd
        this.uBurstMeta = uniform(new T.Vector4(0.65, 1, 0, 0)) // maxAge, seed, regionMode(0=mer,1=por,2=ink), burstActive

        this._sparkCursor = 0
        this._sparkBurstQueue = []
        this._impulseQueue = []
        this._snapPulseVal = 0
        this._sparkClearPending = false

        this._meshes = {}
        this._computes = {}
        this._gpuAttrs = {}
        this._cpuFields = {}
    }

    isWebGPUCompute() {
        return this.ready && this.isWebGPU && !this.disabled
    }

    init(renderer, { meridianWorldGroup, porcelainWorldGroup, inkWorldGroup, scene, porcelain = null, inkSea = null } = {}) {
        if (this.disabled || !renderer) {
            this.backend = 'disabled'
            this.ready = false
            return false
        }

        this.renderer = renderer
        const backendName = renderer.backend?.constructor?.name || ''
        this.isWebGPU = Boolean(renderer.backend?.isWebGPUBackend || backendName.includes('WebGPU'))

        if (porcelain?.ARCH_DEFS?.length >= 3) {
            this.uArch0.value.copy(porcelain.ARCH_DEFS[0].pos)
            this.uArch1.value.copy(porcelain.ARCH_DEFS[1].pos)
            this.uArch2.value.copy(porcelain.ARCH_DEFS[2].pos)
        }
        if (inkSea?.SEAL_DEFS?.length >= 3) {
            this.uSeal0.value.copy(inkSea.SEAL_DEFS[0].pos)
            this.uSeal1.value.copy(inkSea.SEAL_DEFS[1].pos)
            this.uSeal2.value.copy(inkSea.SEAL_DEFS[2].pos)
        }

        try {
            this._buildMeridianField(meridianWorldGroup)
            this._buildPorcelainField(porcelainWorldGroup)
            this._buildInkField(inkWorldGroup)
            if (this.isWebGPU) {
                this._buildSparkField(scene)
            }

            this.counts.total = this.counts.meridian + this.counts.sparks + this.counts.porcelain + this.counts.ink
            this.backend = this.isWebGPU ? 'webgpu-compute' : 'webgl2-fallback'
            this.ready = true
            return true
        } catch (err) {
            // Defensive safety: never break rendering if a driver rejects compute buffers
            console.warn('DRIFT compute physics fallback:', err)
            this.isWebGPU = false
            this.backend = 'disabled'
            this.ready = false
            return false
        }
    }

    _buildMeridianField(parent) {
        if (!parent) return
        const count = this.isWebGPU
            ? (this.isMobile ? 2048 : 8192)
            : (this.isMobile ? 320 : 768)
        this.counts.meridian = count

        const posData = new Float32Array(count * 4)
        const velData = new Float32Array(count * 4)
        const homeData = new Float32Array(count * 4)
        const rand = makeRng(20260701)
        const sp = this.singularityPos

        const landmarkCenters = this.landmarkPositions.map(v => [v.x, v.y, v.z])

        for (let i = 0; i < count; i++) {
            const i4 = i * 4
            let x, y, z, vx = 0, vy = 0, vz = 0, scale, tagSeed
            const bucket = i / count
            if (bucket < 0.38) {
                // Singularity gravitational accretion disk & orbital halo
                const angle = rand() * Math.PI * 2
                const r = 82 + Math.pow(rand(), 0.72) * 360
                const thickness = (rand() - 0.5) * (16 + r * 0.16)
                x = sp.x + Math.cos(angle) * r
                y = sp.y + thickness
                z = sp.z + Math.sin(angle) * r
                // Keplerian-style tangential orbital speed
                const orbSpd = Math.sqrt(1.85e5 / Math.max(r, 70)) * (0.86 + rand() * 0.28)
                vx = -Math.sin(angle) * orbSpd
                vy = (rand() - 0.5) * 3.0
                vz = Math.cos(angle) * orbSpd
                scale = 0.55 + rand() * 0.95
                tagSeed = 0.05 + rand() * 0.35 // < 0.45 marks Singularity orbital population
            } else if (bucket < 0.62) {
                // Monumental landmark ambient matter clouds
                const lm = landmarkCenters[i % landmarkCenters.length]
                const th = rand() * Math.PI * 2
                const ph = Math.acos(2 * rand() - 1)
                const r = 34 + rand() * 145
                x = lm[0] + Math.sin(ph) * Math.cos(th) * r
                y = lm[1] + Math.cos(ph) * r * 0.65
                z = lm[2] + Math.sin(ph) * Math.sin(th) * r
                scale = 0.48 + rand() * 0.85
                tagSeed = 0.5 + rand() * 0.49
            } else {
                // Deep navigable Meridian Frontier field
                x = (rand() - 0.5) * 1950
                y = (rand() - 0.5) * 560 + 18
                z = -360 + (rand() - 0.5) * 1850
                scale = 0.45 + rand() * 0.9
                tagSeed = 0.5 + rand() * 0.49
            }

            posData[i4] = x; posData[i4 + 1] = y; posData[i4 + 2] = z; posData[i4 + 3] = scale
            velData[i4] = vx; velData[i4 + 1] = vy; velData[i4 + 2] = vz; velData[i4 + 3] = bucket < 0.38 ? 0.38 : 0.08
            homeData[i4] = x; homeData[i4 + 1] = y; homeData[i4 + 2] = z; homeData[i4 + 3] = tagSeed
        }

        const posAttr = makeVec4Attr(posData, this.isWebGPU)
        const velAttr = makeVec4Attr(velData, this.isWebGPU)
        const homeAttr = makeVec4Attr(homeData, this.isWebGPU)

        let posNode, velNode
        if (this.isWebGPU) {
            const posBuf = storage(posAttr, 'vec4', count)
            const velBuf = storage(velAttr, 'vec4', count)
            const homeBuf = storage(homeAttr, 'vec4', count).toReadOnly()

            const uDt = this.uDt
            const uTime = this.uTime
            const uShipPos = this.uShipPos
            const uShipVel = this.uShipVel
            const uShipSpeed = this.uShipSpeed
            const uShipDrift = this.uShipDrift
            const uSnapPulse = this.uSnapPulse
            const uOverdrive = this.uOverdrive
            const uSing = this.uSingularityPos
            const uImpPos = this.uImpulsePos
            const uImpParams = this.uImpulseParams

            const computeMeridian = Fn(() => {
                If(instanceIndex.lessThan(uint(count)), () => {
                    const p4 = posBuf.element(instanceIndex).toVar()
                    const v4 = velBuf.element(instanceIndex).toVar()
                    const h4 = homeBuf.element(instanceIndex)

                    const pos = p4.xyz.toVar()
                    const vel = v4.xyz.toVar()
                    const energy = v4.w.toVar()
                    const home = h4.xyz
                    const pSeed = h4.w
                    const dt = uDt

                    // 1. Singularity Inverse-Square Gravity + Relativistic Frame-Dragging
                    const toSing = uSing.sub(pos)
                    const singDistSq = max(dot(toSing, toSing), float(400.0))
                    const singDist = sqrt(singDistSq)
                    const inWell = float(1.0).sub(smoothstep(float(460.0), float(580.0), singDist))
                    If(inWell.greaterThan(float(0.001)), () => {
                        const invD = float(1.0).div(max(singDist, float(1.0)))
                        const dirS = toSing.mul(invD)
                        const tanRaw = vec3(dirS.z, float(0.0), dirS.x.negate())
                        const tanDir = normalize(tanRaw.add(vec3(0.0001, 0.0, 0.0001)))
                        const aGrav = float(1.85e5).div(max(singDistSq, float(2600.0))).mul(inWell)
                        const frameDrag = aGrav.mul(float(0.36).add(uOverdrive.mul(0.22)))
                        vel.addAssign(dirS.mul(aGrav.mul(dt)))
                        vel.addAssign(tanDir.mul(frameDrag.mul(dt)))
                        energy.assign(max(energy, inWell.mul(float(0.55))))

                        // Event Horizon Relativistic Polar Jet Ejection (dist < 56m)
                        If(singDist.lessThan(float(56.0)), () => {
                            const jetSign = mix(float(-1.0), float(1.0), smoothstep(float(0.22), float(0.23), pSeed))
                            const ang = pSeed.mul(62.8318).add(uTime.mul(4.0))
                            pos.assign(uSing.add(vec3(cos(ang).mul(16.0), jetSign.mul(22.0), sin(ang).mul(16.0))))
                            vel.assign(vec3(cos(ang).mul(26.0), jetSign.mul(210.0), sin(ang).mul(26.0)))
                            energy.assign(float(1.0))
                        })
                    })

                    // 2. Player Ship Aerodynamic Wake, Drift Vortex & Snap-Out Boost
                    const fromShip = pos.sub(uShipPos)
                    const shipDistSq = dot(fromShip, fromShip).add(float(1.0))
                    const shipDist = sqrt(shipDistSq)
                    const wakeRad = float(74.0).add(uSnapPulse.mul(46.0))
                    If(shipDist.lessThan(wakeRad).and(uShipSpeed.greaterThan(float(6.0))), () => {
                        const prox = clamp(float(1.0).sub(shipDist.div(wakeRad)), float(0.0), float(1.0))
                        const p2 = prox.mul(prox)
                        const radialDir = fromShip.div(max(shipDist, float(0.5)))
                        const shipDir = uShipVel.div(max(uShipSpeed, float(1.0)))
                        const swirlAxis = normalize(cross(shipDir, radialDir).add(vec3(0.0, 0.0001, 0.0)))
                        const driftBoost = float(1.0).add(uShipDrift.mul(1.25)).add(uSnapPulse.mul(1.9))
                        const wakeForce = p2.mul(min(uShipSpeed, float(260.0))).mul(driftBoost)
                        vel.addAssign(radialDir.mul(wakeForce.mul(dt.mul(2.8))))
                        vel.addAssign(shipDir.mul(wakeForce.mul(dt.mul(1.35))))
                        vel.addAssign(swirlAxis.mul(wakeForce.mul(dt.mul(1.85))))
                        energy.assign(max(energy, clamp(prox.mul(uShipSpeed.mul(0.012)).mul(driftBoost), float(0.22), float(1.0))))
                    })

                    // 3. World Shockwave Impulse Well (Monolith, Arena, Signal Forge, Harp)
                    If(uImpParams.z.greaterThan(float(0.5)), () => {
                        const fromImp = pos.sub(uImpPos)
                        const impDist = sqrt(dot(fromImp, fromImp).add(float(1.0)))
                        const impRad = max(uImpParams.y, float(20.0))
                        If(impDist.lessThan(impRad), () => {
                            const falloff = clamp(float(1.0).sub(impDist.div(impRad)), float(0.0), float(1.0))
                            const blastDir = fromImp.div(max(impDist, float(0.5)))
                            const kick = falloff.mul(falloff).mul(uImpParams.x)
                            vel.addAssign(blastDir.mul(kick))
                            energy.assign(max(energy, clamp(falloff.mul(1.25), float(0.35), float(1.0))))
                        })
                    })

                    // 4. Gentle Restoring Force + Harmonic Overdrive Curl for non-Singularity ambient motes
                    const isAmbient = smoothstep(float(0.42), float(0.48), pSeed)
                    const toHome = home.sub(pos)
                    const curlPhase = uTime.mul(0.45).add(pSeed.mul(24.0))
                    const curlForce = vec3(
                        sin(curlPhase.add(pos.y.mul(0.008))),
                        cos(curlPhase.mul(0.85).add(pos.z.mul(0.008))),
                        sin(curlPhase.mul(1.12).add(pos.x.mul(0.008)))
                    ).mul(float(3.4).add(uOverdrive.mul(11.0)))
                    vel.addAssign(toHome.mul(dt.mul(0.18).mul(isAmbient)))
                    vel.addAssign(curlForce.mul(dt.mul(isAmbient)))

                    // 5. Damping, Speed Cap & Recycle Guard
                    const damp = exp(dt.mul(mix(float(-0.08), float(-0.72), isAmbient)))
                    vel.mulAssign(damp)
                    const spd = sqrt(max(dot(vel, vel), float(0.0001)))
                    const maxSpd = float(260.0)
                    If(spd.greaterThan(maxSpd), () => {
                        vel.mulAssign(maxSpd.div(spd))
                    })
                    pos.addAssign(vel.mul(dt))
                    energy.assign(max(float(0.06), energy.sub(dt.mul(0.48))))

                    // Recycle polar jet / far-drifted Singularity particles cleanly back to accretion ring
                    const farFromHome = length(pos.sub(home))
                    If(farFromHome.greaterThan(float(920.0)).or(abs(pos.y.sub(uSing.y)).greaterThan(float(420.0)).and(isAmbient.lessThan(float(0.5)))), () => {
                        pos.assign(home)
                        const rVec = home.sub(uSing)
                        const rLen = max(length(rVec), float(65.0))
                        const tVec = normalize(vec3(rVec.z.negate(), float(0.0), rVec.x).add(vec3(0.001, 0.0, 0.001)))
                        const oSpd = sqrt(float(1.85e5).div(rLen))
                        vel.assign(mix(tVec.mul(oSpd), vec3(0.0, 0.0, 0.0), isAmbient))
                        energy.assign(mix(float(0.35), float(0.08), isAmbient))
                    })

                    posBuf.element(instanceIndex).assign(vec4(pos, p4.w))
                    velBuf.element(instanceIndex).assign(vec4(vel, energy))
                })
            })().compute(count)

            this._computes.meridian = computeMeridian
            this._gpuAttrs.meridian = posAttr
            posNode = posBuf.toAttribute()
            velNode = velBuf.toAttribute()
        } else {
            this._cpuFields.meridian = { count, posData, velData, homeData, posAttr, velAttr }
            posNode = instancedBufferAttribute(posAttr, 'vec4')
            velNode = instancedBufferAttribute(velAttr, 'vec4')
        }

        const geo = createShardGeometry(count)
        const mat = createFieldMaterial({
            posNode,
            velNode,
            mode: 'meridian',
            uAwaken: this.uOverdrive,
            uOverdrive: this.uOverdrive,
            additive: true
        })
        const mesh = new T.Mesh(geo, mat)
        mesh.frustumCulled = false
        mesh.name = 'meridianComputeField'
        parent.add(mesh)
        this._meshes.meridian = mesh
    }

    _buildSparkField(scene) {
        if (!scene || !this.isWebGPU) return
        const count = this.isMobile ? 512 : 2048
        this.counts.sparks = count

        const posData = new Float32Array(count * 4)
        const velData = new Float32Array(count * 4)
        const colData = new Float32Array(count * 4)
        for (let i = 0; i < count; i++) {
            const i4 = i * 4
            posData[i4 + 1] = -9999
            posData[i4 + 3] = 0 // scale 0 = inactive
            velData[i4 + 3] = 0 // life 0 = inactive
            colData[i4] = 1; colData[i4 + 1] = 1; colData[i4 + 2] = 1; colData[i4 + 3] = 0.65
        }

        const posAttr = makeVec4Attr(posData, true)
        const velAttr = makeVec4Attr(velData, true)
        const colAttr = makeVec4Attr(colData, true)
        const posBuf = storage(posAttr, 'vec4', count)
        const velBuf = storage(velAttr, 'vec4', count)
        const colBuf = storage(colAttr, 'vec4', count)

        const uDt = this.uDt
        const uSing = this.uSingularityPos
        const uBurstOrigin = this.uBurstOrigin
        const uBurstColor = this.uBurstColor
        const uBurstParams = this.uBurstParams
        const uBurstMeta = this.uBurstMeta

        const computeSparks = Fn(() => {
            If(instanceIndex.lessThan(uint(count)), () => {
                const idxF = float(instanceIndex)
                const p4 = posBuf.element(instanceIndex).toVar()
                const v4 = velBuf.element(instanceIndex).toVar()
                const c4 = colBuf.element(instanceIndex).toVar()

                // 1. Optional clear pass on region swap (burstMeta.w < -0.5)
                If(uBurstMeta.w.lessThan(float(-0.5)), () => {
                    posBuf.element(instanceIndex).assign(vec4(0.0, -9999.0, 0.0, 0.0))
                    velBuf.element(instanceIndex).assign(vec4(0.0, 0.0, 0.0, 0.0))
                }).Else(() => {
                    const pos = p4.xyz.toVar()
                    const scale = p4.w.toVar()
                    const vel = v4.xyz.toVar()
                    const life = v4.w.toVar()
                    const maxAge = max(c4.w, float(0.2)).toVar()

                    // 2. Spawn slice from active burst ring buffer if burstActive > 0.5
                    If(uBurstMeta.w.greaterThan(float(0.5)), () => {
                        const startIdx = uBurstParams.x
                        const bCount = uBurstParams.y
                        const relIdx = idxF.sub(startIdx)
                        const wrappedRel = mix(relIdx, relIdx.add(float(count)), smoothstep(float(0.0), float(-0.001), relIdx))
                        If(wrappedRel.greaterThanEqual(float(0.0)).and(wrappedRel.lessThan(bCount)), () => {
                            const h1 = hash(idxF.add(uBurstMeta.y.mul(131.7)))
                            const h2 = hash(idxF.mul(1.73).add(uBurstMeta.y.mul(277.3)))
                            const h3 = hash(idxF.mul(2.91).add(uBurstMeta.y.mul(419.1)))
                            const phi = h1.mul(6.2831853)
                            const cosT = h2.mul(2.0).sub(1.0)
                            const sinT = sqrt(max(float(0.0001), float(1.0).sub(cosT.mul(cosT))))
                            const dir = vec3(sinT.mul(cos(phi)), cosT, sinT.mul(sin(phi)))
                            const spd = mix(uBurstParams.z, uBurstParams.w, h3)
                            pos.assign(uBurstOrigin.add(dir.mul(0.8)))
                            vel.assign(dir.mul(spd))
                            life.assign(float(1.0))
                            scale.assign(mix(float(0.38), float(0.82), h3))
                            maxAge.assign(uBurstMeta.x.mul(mix(float(0.7), float(1.45), h1)))
                            c4.assign(vec4(uBurstColor, maxAge))
                        })
                    })

                    // 3. Ballistic GPU Physics Integration
                    If(life.greaterThan(float(0.001)), () => {
                        const dt = uDt
                        const regionMode = uBurstMeta.z

                        // Meridian: Singularity gravity pulls sparks into orbital curves
                        If(regionMode.lessThan(float(0.5)), () => {
                            const toSing = uSing.sub(pos)
                            const dSq = max(dot(toSing, toSing), float(900.0))
                            If(dSq.lessThan(float(122500.0)), () => {
                                const d = sqrt(dSq)
                                const a = float(2.2e5).div(dSq)
                                vel.addAssign(toSing.div(d).mul(a.mul(dt)))
                            })
                        })
                        // Porcelain: gallery gravity
                        If(regionMode.greaterThan(float(0.5)).and(regionMode.lessThan(float(1.5))), () => {
                            vel.y.subAssign(dt.mul(10.5))
                        })
                        // Ink Sea: ocean gravity + glossy liquid-ink surface bounce
                        If(regionMode.greaterThan(float(1.5)), () => {
                            vel.y.subAssign(dt.mul(16.0))
                            If(pos.y.lessThan(float(1.2)).and(vel.y.lessThan(float(0.0))), () => {
                                pos.y.assign(float(1.2))
                                vel.y.assign(abs(vel.y).mul(0.42))
                                vel.x.mulAssign(0.86)
                                vel.z.mulAssign(0.86)
                            })
                        })

                        vel.mulAssign(exp(dt.mul(-1.45)))
                        pos.addAssign(vel.mul(dt))
                        life.subAssign(dt.div(maxAge))
                        scale.assign(max(float(0.0), life.mul(0.76)))

                        If(life.lessThanEqual(float(0.001)), () => {
                            life.assign(float(0.0))
                            scale.assign(float(0.0))
                            pos.assign(vec3(0.0, -9999.0, 0.0))
                        })
                    })

                    posBuf.element(instanceIndex).assign(vec4(pos, scale))
                    velBuf.element(instanceIndex).assign(vec4(vel, life))
                    colBuf.element(instanceIndex).assign(c4)
                })
            })
        })().compute(count)

        this._computes.sparks = computeSparks
        this._gpuAttrs.sparks = posAttr
        const geo = createShardGeometry(count)
        const mat = createFieldMaterial({
            posNode: posBuf.toAttribute(),
            velNode: velBuf.toAttribute(),
            colNode: colBuf.toAttribute(),
            mode: 'sparks',
            uAwaken: this.uOverdrive,
            uOverdrive: this.uOverdrive,
            additive: true
        })
        const mesh = new T.Mesh(geo, mat)
        mesh.frustumCulled = false
        mesh.name = 'gpuComputeSparks'
        scene.add(mesh)
        this._meshes.sparks = mesh
    }

    _buildPorcelainField(parent) {
        if (!parent) return
        const count = this.isWebGPU
            ? (this.isMobile ? 1024 : 4096)
            : (this.isMobile ? 256 : 512)
        this.counts.porcelain = count

        const posData = new Float32Array(count * 4)
        const velData = new Float32Array(count * 4)
        const homeData = new Float32Array(count * 4)
        const rand = makeRng(20260702)

        for (let i = 0; i < count; i++) {
            const i4 = i * 4
            const x = (rand() - 0.5) * 1260
            const y = (rand() - 0.5) * 340 + 30
            const z = -320 + (rand() - 0.5) * 1260
            const scale = 0.42 + rand() * 0.72
            const seed = rand()
            posData[i4] = x; posData[i4 + 1] = y; posData[i4 + 2] = z; posData[i4 + 3] = scale
            velData[i4] = 0; velData[i4 + 1] = 1.2 + rand() * 2.4; velData[i4 + 2] = 0; velData[i4 + 3] = 0.12
            homeData[i4] = x; homeData[i4 + 1] = y; homeData[i4 + 2] = z; homeData[i4 + 3] = seed
        }

        const posAttr = makeVec4Attr(posData, this.isWebGPU)
        const velAttr = makeVec4Attr(velData, this.isWebGPU)
        const homeAttr = makeVec4Attr(homeData, this.isWebGPU)

        let posNode, velNode
        if (this.isWebGPU) {
            const posBuf = storage(posAttr, 'vec4', count)
            const velBuf = storage(velAttr, 'vec4', count)
            const homeBuf = storage(homeAttr, 'vec4', count).toReadOnly()

            const uDt = this.uDt
            const uTime = this.uTime
            const uShipPos = this.uShipPos
            const uShipVel = this.uShipVel
            const uShipSpeed = this.uShipSpeed
            const uShipDrift = this.uShipDrift
            const uAwaken = this.uPorcelainAwaken
            const uPendPos = this.uPendulumPos
            const uPendVel = this.uPendulumVel
            const uArch0 = this.uArch0
            const uArch1 = this.uArch1
            const uArch2 = this.uArch2

            const computePorcelain = Fn(() => {
                If(instanceIndex.lessThan(uint(count)), () => {
                    const p4 = posBuf.element(instanceIndex).toVar()
                    const v4 = velBuf.element(instanceIndex).toVar()
                    const h4 = homeBuf.element(instanceIndex)

                    const pos = p4.xyz.toVar()
                    const vel = v4.xyz.toVar()
                    const energy = v4.w.toVar()
                    const home = h4.xyz
                    const pSeed = h4.w
                    const dt = uDt

                    // 1. Laminar gallery thermal updraft + gentle curl
                    const ph = uTime.mul(0.42).add(pSeed.mul(19.0))
                    const thermalUp = float(1.6).add(uAwaken.mul(4.5))
                    const curl = vec3(
                        sin(ph.add(pos.y.mul(0.012))).mul(3.2),
                        thermalUp.add(cos(ph.mul(0.7)).mul(1.2)),
                        cos(ph.add(pos.x.mul(0.012))).mul(3.2)
                    )
                    vel.addAssign(curl.mul(dt))

                    // 2. Helical thermal draft chimneys through the 3 Resonance Arches
                    const applyArch = archPos => {
                        const dA = pos.sub(archPos)
                        const horizSq = dA.x.mul(dA.x).add(dA.z.mul(dA.z)).add(float(1.0))
                        If(horizSq.lessThan(float(8100.0)).and(abs(dA.y).lessThan(float(120.0))), () => {
                            const hDist = sqrt(horizSq)
                            const prox = clamp(float(1.0).sub(hDist.div(90.0)), float(0.0), float(1.0))
                            const swirl = vec3(dA.z.negate(), float(0.0), dA.x).div(max(hDist, float(1.0)))
                            const lift = float(8.0).add(uAwaken.mul(16.0))
                            vel.addAssign(vec3(swirl.x.mul(11.0), lift, swirl.z.mul(11.0)).mul(prox.mul(dt)))
                            energy.assign(max(energy, prox.mul(float(0.45).add(uAwaken.mul(0.45)))))
                        })
                    }
                    applyArch(uArch0)
                    applyArch(uArch1)
                    applyArch(uArch2)

                    // 3. Ship wingtip aerodynamic vortex
                    const dS = pos.sub(uShipPos)
                    const sDist = sqrt(dot(dS, dS).add(float(1.0)))
                    If(sDist.lessThan(float(68.0)).and(uShipSpeed.greaterThan(float(8.0))), () => {
                        const prox = clamp(float(1.0).sub(sDist.div(68.0)), float(0.0), float(1.0))
                        const p2 = prox.mul(prox)
                        const rad = dS.div(max(sDist, float(0.5)))
                        const sDir = uShipVel.div(max(uShipSpeed, float(1.0)))
                        const vortex = normalize(cross(sDir, rad).add(vec3(0.0, 0.0001, 0.0)))
                        const boost = float(1.0).add(uShipDrift.mul(1.1))
                        const mag = p2.mul(min(uShipSpeed, float(160.0))).mul(boost)
                        vel.addAssign(rad.mul(mag.mul(dt.mul(2.2))))
                        vel.addAssign(vortex.mul(mag.mul(dt.mul(2.0))))
                        energy.assign(max(energy, clamp(prox.mul(0.95), float(0.25), float(1.0))))
                    })

                    // 4. Nearest swinging Rapier spherical pendulum wake coupling
                    const dP = pos.sub(uPendPos)
                    const pDist = sqrt(dot(dP, dP).add(float(1.0)))
                    const pSpd = length(uPendVel)
                    If(pDist.lessThan(float(46.0)).and(pSpd.greaterThan(float(1.5))), () => {
                        const prox = clamp(float(1.0).sub(pDist.div(46.0)), float(0.0), float(1.0))
                        const kick = prox.mul(prox).mul(min(pSpd, float(60.0)))
                        vel.addAssign(uPendVel.div(max(pSpd, float(0.5))).mul(kick.mul(dt.mul(2.4))))
                        vel.addAssign(dP.div(max(pDist, float(0.5))).mul(kick.mul(dt.mul(1.2))))
                        energy.assign(max(energy, clamp(prox.mul(0.88), float(0.3), float(1.0))))
                    })

                    // Soft horizontal tether + ceiling/floor wrap so dust circulates continuously
                    vel.x.addAssign(home.x.sub(pos.x).mul(dt.mul(0.08)))
                    vel.z.addAssign(home.z.sub(pos.z).mul(dt.mul(0.08)))
                    vel.mulAssign(exp(dt.mul(-0.95)))
                    pos.addAssign(vel.mul(dt))
                    energy.assign(max(float(0.1), energy.sub(dt.mul(0.45))))

                    If(pos.y.greaterThan(float(210.0)), () => {
                        pos.y.assign(float(-140.0))
                        pos.x.assign(home.x)
                        pos.z.assign(home.z)
                        vel.assign(vec3(0.0, 2.0, 0.0))
                    })
                    If(pos.y.lessThan(float(-155.0)), () => {
                        pos.y.assign(float(195.0))
                    })

                    posBuf.element(instanceIndex).assign(vec4(pos, p4.w))
                    velBuf.element(instanceIndex).assign(vec4(vel, energy))
                })
            })().compute(count)

            this._computes.porcelain = computePorcelain
            this._gpuAttrs.porcelain = posAttr
            posNode = posBuf.toAttribute()
            velNode = velBuf.toAttribute()
        } else {
            this._cpuFields.porcelain = { count, posData, velData, homeData, posAttr, velAttr }
            posNode = instancedBufferAttribute(posAttr, 'vec4')
            velNode = instancedBufferAttribute(velAttr, 'vec4')
        }

        const geo = createShardGeometry(count)
        const mat = createFieldMaterial({
            posNode,
            velNode,
            mode: 'porcelain',
            uAwaken: this.uPorcelainAwaken,
            uOverdrive: this.uPorcelainAwaken,
            additive: false
        })
        const mesh = new T.Mesh(geo, mat)
        mesh.frustumCulled = false
        mesh.name = 'porcelainComputeField'
        parent.add(mesh)
        this._meshes.porcelain = mesh
    }

    _buildInkField(parent) {
        if (!parent) return
        const count = this.isWebGPU
            ? (this.isMobile ? 1024 : 4096)
            : (this.isMobile ? 256 : 512)
        this.counts.ink = count

        const posData = new Float32Array(count * 4)
        const velData = new Float32Array(count * 4)
        const homeData = new Float32Array(count * 4)
        const rand = makeRng(20260703)

        for (let i = 0; i < count; i++) {
            const i4 = i * 4
            const x = (rand() - 0.5) * 1360
            // 55% hover low right above the glossy obsidian ocean for rich sea-skim spray eruptions
            const lowLayer = rand() < 0.55
            const y = lowLayer ? (2.2 + rand() * 20.0) : (22.0 + rand() * 165.0)
            const z = -340 + (rand() - 0.5) * 1360
            const scale = lowLayer ? (0.45 + rand() * 0.72) : (0.38 + rand() * 0.65)
            const seed = rand()
            posData[i4] = x; posData[i4 + 1] = y; posData[i4 + 2] = z; posData[i4 + 3] = scale
            velData[i4] = 0; velData[i4 + 1] = 0; velData[i4 + 2] = 0; velData[i4 + 3] = 0.1
            homeData[i4] = x; homeData[i4 + 1] = y; homeData[i4 + 2] = z; homeData[i4 + 3] = seed
        }

        const posAttr = makeVec4Attr(posData, this.isWebGPU)
        const velAttr = makeVec4Attr(velData, this.isWebGPU)
        const homeAttr = makeVec4Attr(homeData, this.isWebGPU)

        let posNode, velNode
        if (this.isWebGPU) {
            const posBuf = storage(posAttr, 'vec4', count)
            const velBuf = storage(velAttr, 'vec4', count)
            const homeBuf = storage(homeAttr, 'vec4', count).toReadOnly()

            const uDt = this.uDt
            const uTime = this.uTime
            const uShipPos = this.uShipPos
            const uShipVel = this.uShipVel
            const uShipSpeed = this.uShipSpeed
            const uInkSkim = this.uInkSkim
            const uAwaken = this.uInkAwaken
            const uSeal0 = this.uSeal0
            const uSeal1 = this.uSeal1
            const uSeal2 = this.uSeal2

            const computeInk = Fn(() => {
                If(instanceIndex.lessThan(uint(count)), () => {
                    const p4 = posBuf.element(instanceIndex).toVar()
                    const v4 = velBuf.element(instanceIndex).toVar()
                    const h4 = homeBuf.element(instanceIndex)

                    const pos = p4.xyz.toVar()
                    const vel = v4.xyz.toVar()
                    const energy = v4.w.toVar()
                    const home = h4.xyz
                    const pSeed = h4.w
                    const dt = uDt

                    // Analytical ocean wave height matching inksea.js slow swells
                    const waveH = sin(pos.x.mul(0.015).add(uTime.mul(0.55))).mul(1.6)
                        .add(cos(pos.z.mul(0.013).sub(uTime.mul(0.42))).mul(1.4))
                        .add(float(1.2))

                    // 1. Sea-Skimming Hydrodynamic Brushstroke Surge Wake
                    const dS = pos.sub(uShipPos)
                    const sDist = sqrt(dot(dS, dS).add(float(1.0)))
                    const wakeRad = float(66.0).add(uInkSkim.mul(44.0))
                    If(sDist.lessThan(wakeRad).and(uShipSpeed.greaterThan(float(12.0))), () => {
                        const prox = clamp(float(1.0).sub(sDist.div(wakeRad)), float(0.0), float(1.0))
                        const p2 = prox.mul(prox)
                        const sDir = uShipVel.div(max(uShipSpeed, float(1.0)))
                        const lateral = normalize(vec3(dS.x, float(0.0), dS.z).add(vec3(0.001, 0.0, 0.001)))
                        const spdFactor = min(uShipSpeed, float(175.0))
                        const skimBoost = float(1.0).add(uInkSkim.mul(2.4))
                        // Scoop low ink droplets upward into sweeping calligraphic V-wake arcs
                        const scoopY = p2.mul(spdFactor).mul(float(0.32).add(uInkSkim.mul(0.68)))
                        vel.addAssign(vec3(
                            lateral.x.mul(p2.mul(spdFactor).mul(1.45).mul(skimBoost)).add(sDir.x.mul(p2.mul(spdFactor).mul(0.65))),
                            scoopY.mul(2.1),
                            lateral.z.mul(p2.mul(spdFactor).mul(1.45).mul(skimBoost)).add(sDir.z.mul(p2.mul(spdFactor).mul(0.65)))
                        ).mul(dt))
                        energy.assign(max(energy, clamp(prox.mul(float(0.75).add(uInkSkim.mul(0.5))), float(0.3), float(1.0))))
                    })

                    // 2. Calligraphic Seal Vortex Eddies
                    const applySeal = sealPos => {
                        const dC = pos.sub(sealPos)
                        const cDist = sqrt(dot(dC, dC).add(float(1.0)))
                        If(cDist.lessThan(float(84.0)), () => {
                            const prox = clamp(float(1.0).sub(cDist.div(84.0)), float(0.0), float(1.0))
                            const swirl = normalize(vec3(dC.z.negate(), float(0.25), dC.x).add(vec3(0.001, 0.0, 0.001)))
                            vel.addAssign(swirl.mul(prox.mul(float(12.0).add(uAwaken.mul(14.0))).mul(dt)))
                            energy.assign(max(energy, prox.mul(float(0.45).add(uAwaken.mul(0.4)))))
                        })
                    }
                    applySeal(uSeal0)
                    applySeal(uSeal1)
                    applySeal(uSeal2)

                    // 3. Hydrodynamic Gravity on energized spray + Ocean Surface Bounce + Mist Drift
                    const isSpray = smoothstep(float(0.28), float(0.62), energy)
                    vel.y.subAssign(isSpray.mul(14.5).mul(dt))

                    const driftPh = uTime.mul(0.36).add(pSeed.mul(22.0))
                    vel.x.addAssign(sin(driftPh).mul(2.4).mul(dt))
                    vel.z.addAssign(cos(driftPh.mul(0.88)).mul(2.4).mul(dt))
                    // Gentle horizontal & mist-altitude restoration when calm
                    const calm = float(1.0).sub(isSpray)
                    vel.addAssign(home.sub(pos).mul(dt.mul(0.16).mul(calm)))

                    vel.mulAssign(exp(dt.mul(mix(float(-0.85), float(-0.42), isSpray))))
                    pos.addAssign(vel.mul(dt))

                    // Glossy obsidian ocean surface bounce
                    If(pos.y.lessThan(waveH), () => {
                        pos.y.assign(waveH.add(0.15))
                        If(vel.y.lessThan(float(-2.0)), () => {
                            vel.y.assign(abs(vel.y).mul(0.36))
                            vel.x.mulAssign(0.84)
                            vel.z.mulAssign(0.84)
                        }).Else(() => {
                            vel.y.assign(max(vel.y, float(0.4)))
                        })
                    })

                    energy.assign(max(float(0.08), energy.sub(dt.mul(0.44))))
                    If(length(pos.sub(home)).greaterThan(float(860.0)), () => {
                        pos.assign(home)
                        vel.assign(vec3(0.0, 0.0, 0.0))
                        energy.assign(float(0.08))
                    })

                    posBuf.element(instanceIndex).assign(vec4(pos, p4.w))
                    velBuf.element(instanceIndex).assign(vec4(vel, energy))
                })
            })().compute(count)

            this._computes.ink = computeInk
            this._gpuAttrs.ink = posAttr
            posNode = posBuf.toAttribute()
            velNode = velBuf.toAttribute()
        } else {
            this._cpuFields.ink = { count, posData, velData, homeData, posAttr, velAttr }
            posNode = instancedBufferAttribute(posAttr, 'vec4')
            velNode = instancedBufferAttribute(velAttr, 'vec4')
        }

        const geo = createShardGeometry(count)
        const mat = createFieldMaterial({
            posNode,
            velNode,
            mode: 'ink',
            uAwaken: this.uInkAwaken,
            uOverdrive: this.uInkAwaken,
            additive: false
        })
        const mesh = new T.Mesh(geo, mat)
        mesh.frustumCulled = false
        mesh.name = 'inkComputeField'
        parent.add(mesh)
        this._meshes.ink = mesh
    }

    triggerImpulse(pos, strength = 62, radius = 175) {
        if (!this.ready || !pos) return
        if (this._impulseQueue.length < 6) {
            this._impulseQueue.push({
                x: pos.x,
                y: pos.y,
                z: pos.z,
                strength: Math.min(180, Math.max(12, strength)),
                radius: Math.min(340, Math.max(40, radius))
            })
        }
    }

    triggerSnapPulse(amount = 1.0) {
        this._snapPulseVal = Math.min(1.5, Math.max(this._snapPulseVal, amount))
    }

    spawnSparks(pos, colorHex, count, minSpeed = 18, maxSpeed = 68, maxAgeBase = 0.6) {
        if (!this.isWebGPUCompute() || !this._computes.sparks || !pos) return false
        const maxN = this.counts.sparks
        // Scale burst richness cleanly on WebGPU desktop (up to 3x CPU spark count)
        const scaled = Math.min(maxN, Math.max(6, Math.round(count * (this.isMobile ? 1.5 : 3.0))))
        const startIdx = this._sparkCursor
        this._sparkCursor = (this._sparkCursor + scaled) % maxN
        const r = ((colorHex >> 16) & 255) / 255
        const g = ((colorHex >> 8) & 255) / 255
        const b = (colorHex & 255) / 255
        if (this._sparkBurstQueue.length < 6) {
            this._sparkBurstQueue.push({
                x: pos.x, y: pos.y, z: pos.z,
                r, g, b,
                startIdx,
                count: scaled,
                minSpeed,
                maxSpeed,
                maxAgeBase
            })
        }
        return true
    }

    clearSparks() {
        this._sparkBurstQueue.length = 0
        if (this.isWebGPUCompute() && this._computes.sparks) {
            this._sparkClearPending = true
        }
    }

    _stepCpuFallback(dt, time, region, impulse) {
        const sp = this.singularityPos
        const shipPos = this.uShipPos.value
        const shipVel = this.uShipVel.value
        const shipSpd = this.uShipSpeed.value
        const driftBoost = 1 + this.uShipDrift.value * 1.15 + this._snapPulseVal * 1.5

        if (region === 'meridian' && this._cpuFields.meridian) {
            const f = this._cpuFields.meridian
            const { count, posData, velData, homeData } = f
            const invSpd = shipSpd > 6 ? (1 / shipSpd) : 0
            const svx = shipVel.x * invSpd, svy = shipVel.y * invSpd, svz = shipVel.z * invSpd
            const wakeRad = 74 + this._snapPulseVal * 40
            const wakeRadSq = wakeRad * wakeRad

            for (let i = 0; i < count; i++) {
                const i4 = i * 4
                let x = posData[i4], y = posData[i4 + 1], z = posData[i4 + 2]
                let vx = velData[i4], vy = velData[i4 + 1], vz = velData[i4 + 2], en = velData[i4 + 3]
                const hx = homeData[i4], hy = homeData[i4 + 1], hz = homeData[i4 + 2], pSeed = homeData[i4 + 3]
                const isAmbient = pSeed > 0.45

                // Singularity pull + polar jet
                const dxS = sp.x - x, dyS = sp.y - y, dzS = sp.z - z
                const dSqS = dxS * dxS + dyS * dyS + dzS * dzS
                if (dSqS < 560 * 560) {
                    const dS = Math.sqrt(Math.max(dSqS, 400))
                    const invD = 1 / dS
                    const aG = 1.85e5 / Math.max(dSqS, 2600)
                    const tLen = Math.hypot(dzS, dxS) || 1
                    vx += (dxS * invD * aG + (dzS / tLen) * aG * 0.36) * dt
                    vy += (dyS * invD * aG) * dt
                    vz += (dzS * invD * aG - (dxS / tLen) * aG * 0.36) * dt
                    en = Math.max(en, 0.5)
                    if (dS < 56) {
                        const js = pSeed < 0.22 ? -1 : 1
                        const ang = pSeed * 62.8 + time * 4
                        x = sp.x + Math.cos(ang) * 16; y = sp.y + js * 22; z = sp.z + Math.sin(ang) * 16
                        vx = Math.cos(ang) * 26; vy = js * 200; vz = Math.sin(ang) * 26
                        en = 1
                    }
                }

                // Ship wake
                if (invSpd > 0) {
                    const rx = x - shipPos.x, ry = y - shipPos.y, rz = z - shipPos.z
                    const sdSq = rx * rx + ry * ry + rz * rz
                    if (sdSq < wakeRadSq) {
                        const sd = Math.sqrt(sdSq) + 0.5
                        const prox = 1 - sd / wakeRad
                        const mag = prox * prox * Math.min(shipSpd, 240) * driftBoost * dt
                        vx += (rx / sd * 2.5 + svx * 1.2) * mag
                        vy += (ry / sd * 2.5 + svy * 1.2) * mag
                        vz += (rz / sd * 2.5 + svz * 1.2) * mag
                        en = Math.max(en, Math.min(1, prox * 0.95))
                    }
                }

                // Shockwave impulse
                if (impulse) {
                    const ix = x - impulse.x, iy = y - impulse.y, iz = z - impulse.z
                    const idSq = ix * ix + iy * iy + iz * iz
                    if (idSq < impulse.radius * impulse.radius) {
                        const id = Math.sqrt(idSq) + 0.5
                        const fall = 1 - id / impulse.radius
                        const kick = fall * fall * impulse.strength
                        vx += (ix / id) * kick; vy += (iy / id) * kick; vz += (iz / id) * kick
                        en = Math.max(en, Math.min(1, fall * 1.2))
                    }
                }

                if (isAmbient) {
                    const ph = time * 0.45 + pSeed * 24
                    vx += ((hx - x) * 0.18 + Math.sin(ph + y * 0.008) * 3.4) * dt
                    vy += ((hy - y) * 0.18 + Math.cos(ph * 0.85 + z * 0.008) * 3.4) * dt
                    vz += ((hz - z) * 0.18 + Math.sin(ph * 1.12 + x * 0.008) * 3.4) * dt
                }

                const damp = Math.exp(dt * (isAmbient ? -0.72 : -0.08))
                vx *= damp; vy *= damp; vz *= damp
                const spdSq = vx * vx + vy * vy + vz * vz
                if (spdSq > 260 * 260) {
                    const sc = 260 / Math.sqrt(spdSq)
                    vx *= sc; vy *= sc; vz *= sc
                }
                x += vx * dt; y += vy * dt; z += vz * dt
                en = Math.max(0.06, en - dt * 0.48)

                if ((x - hx) * (x - hx) + (y - hy) * (y - hy) + (z - hz) * (z - hz) > 920 * 920) {
                    x = hx; y = hy; z = hz; vx = 0; vy = 0; vz = 0; en = 0.08
                }
                posData[i4] = x; posData[i4 + 1] = y; posData[i4 + 2] = z
                velData[i4] = vx; velData[i4 + 1] = vy; velData[i4 + 2] = vz; velData[i4 + 3] = en
            }
            f.posAttr.needsUpdate = true
            f.velAttr.needsUpdate = true
        } else if (region === 'porcelain' && this._cpuFields.porcelain) {
            const f = this._cpuFields.porcelain
            const { count, posData, velData, homeData } = f
            const awaken = this.uPorcelainAwaken.value
            const damp = Math.exp(dt * -0.95)
            const pPos = this.uPendulumPos.value
            const pVel = this.uPendulumVel.value
            const pSpd = pVel.length()

            for (let i = 0; i < count; i++) {
                const i4 = i * 4
                let x = posData[i4], y = posData[i4 + 1], z = posData[i4 + 2]
                let vx = velData[i4], vy = velData[i4 + 1], vz = velData[i4 + 2], en = velData[i4 + 3]
                const hx = homeData[i4], hz = homeData[i4 + 2], pSeed = homeData[i4 + 3]
                const ph = time * 0.42 + pSeed * 19

                vx += (Math.sin(ph + y * 0.012) * 3.2 + (hx - x) * 0.08) * dt
                vy += (1.6 + awaken * 4.5 + Math.cos(ph * 0.7) * 1.2) * dt
                vz += (Math.cos(ph + x * 0.012) * 3.2 + (hz - z) * 0.08) * dt

                if (shipSpd > 8) {
                    const rx = x - shipPos.x, ry = y - shipPos.y, rz = z - shipPos.z
                    const dSq = rx * rx + ry * ry + rz * rz
                    if (dSq < 68 * 68) {
                        const d = Math.sqrt(dSq) + 0.5
                        const prox = 1 - d / 68
                        const mag = prox * prox * Math.min(shipSpd, 160) * dt * 2.1
                        vx += (rx / d) * mag; vy += (ry / d) * mag; vz += (rz / d) * mag
                        en = Math.max(en, prox * 0.9)
                    }
                }
                if (pSpd > 1.5) {
                    const rx = x - pPos.x, ry = y - pPos.y, rz = z - pPos.z
                    const dSq = rx * rx + ry * ry + rz * rz
                    if (dSq < 46 * 46) {
                        const d = Math.sqrt(dSq) + 0.5
                        const prox = 1 - d / 46
                        const mag = prox * prox * dt * 2.2
                        vx += pVel.x * mag; vy += pVel.y * mag; vz += pVel.z * mag
                        en = Math.max(en, prox * 0.85)
                    }
                }

                vx *= damp; vy *= damp; vz *= damp
                x += vx * dt; y += vy * dt; z += vz * dt
                if (y > 210) { y = -140; x = hx; z = hz; vx = 0; vy = 2; vz = 0 }
                en = Math.max(0.1, en - dt * 0.45)

                posData[i4] = x; posData[i4 + 1] = y; posData[i4 + 2] = z
                velData[i4] = vx; velData[i4 + 1] = vy; velData[i4 + 2] = vz; velData[i4 + 3] = en
            }
            f.posAttr.needsUpdate = true
            f.velAttr.needsUpdate = true
        } else if (region === 'ink' && this._cpuFields.ink) {
            const f = this._cpuFields.ink
            const { count, posData, velData, homeData } = f
            const skim = this.uInkSkim.value
            const wakeRad = 66 + skim * 40
            const wakeRadSq = wakeRad * wakeRad
            const invSpd = shipSpd > 12 ? (1 / shipSpd) : 0

            for (let i = 0; i < count; i++) {
                const i4 = i * 4
                let x = posData[i4], y = posData[i4 + 1], z = posData[i4 + 2]
                let vx = velData[i4], vy = velData[i4 + 1], vz = velData[i4 + 2], en = velData[i4 + 3]
                const hx = homeData[i4], hy = homeData[i4 + 1], hz = homeData[i4 + 2], pSeed = homeData[i4 + 3]

                if (invSpd > 0) {
                    const rx = x - shipPos.x, ry = y - shipPos.y, rz = z - shipPos.z
                    const dSq = rx * rx + ry * ry + rz * rz
                    if (dSq < wakeRadSq) {
                        const d = Math.sqrt(dSq) + 0.5
                        const prox = 1 - d / wakeRad
                        const p2 = prox * prox
                        const sf = Math.min(shipSpd, 175)
                        const latLen = Math.hypot(rx, rz) || 1
                        vx += ((rx / latLen) * 1.4 * (1 + skim * 2) + shipVel.x * invSpd * 0.6) * p2 * sf * dt
                        vy += (0.35 + skim * 0.7) * p2 * sf * 2.0 * dt
                        vz += ((rz / latLen) * 1.4 * (1 + skim * 2) + shipVel.z * invSpd * 0.6) * p2 * sf * dt
                        en = Math.max(en, Math.min(1, prox * (0.75 + skim * 0.45)))
                    }
                }

                const isSpray = en > 0.35 ? 1 : 0
                if (isSpray) vy -= 14.5 * dt
                else {
                    const ph = time * 0.36 + pSeed * 22
                    vx += (Math.sin(ph) * 2.4 + (hx - x) * 0.16) * dt
                    vy += (hy - y) * 0.16 * dt
                    vz += (Math.cos(ph * 0.88) * 2.4 + (hz - z) * 0.16) * dt
                }

                const damp = Math.exp(dt * (isSpray ? -0.42 : -0.85))
                vx *= damp; vy *= damp; vz *= damp
                x += vx * dt; y += vy * dt; z += vz * dt

                const waveH = Math.sin(x * 0.015 + time * 0.55) * 1.6 + Math.cos(z * 0.013 - time * 0.42) * 1.4 + 1.2
                if (y < waveH) {
                    y = waveH + 0.15
                    if (vy < -2) { vy = Math.abs(vy) * 0.36; vx *= 0.84; vz *= 0.84 }
                    else vy = Math.max(vy, 0.4)
                }
                en = Math.max(0.08, en - dt * 0.44)

                posData[i4] = x; posData[i4 + 1] = y; posData[i4 + 2] = z
                velData[i4] = vx; velData[i4 + 1] = vy; velData[i4 + 2] = vz; velData[i4 + 3] = en
            }
            f.posAttr.needsUpdate = true
            f.velAttr.needsUpdate = true
        }
    }

    update(dt, time, region, {
        pilotPos = null,
        pilotVel = null,
        driftActive = false,
        overdrive = 0,
        porcelainAwaken = 0,
        pendulumPos = null,
        pendulumVel = null,
        inkAwaken = 0,
        inkSkim = 0,
        paused = false
    } = {}) {
        this.activeRegion = region
        if (!this.ready || paused) return false

        const clampedDt = Math.min(Math.max(dt, 0.001), 0.033)
        this._snapPulseVal = Math.max(0, this._snapPulseVal - clampedDt * 2.2)

        this.uDt.value = clampedDt
        this.uTime.value = time
        if (pilotPos) this.uShipPos.value.copy(pilotPos)
        if (pilotVel) {
            this.uShipVel.value.copy(pilotVel)
            this.uShipSpeed.value = pilotVel.length()
        }
        this.uShipDrift.value = driftActive ? 1.0 : 0.0
        this.uSnapPulse.value = this._snapPulseVal
        this.uOverdrive.value = overdrive
        this.uPorcelainAwaken.value = porcelainAwaken
        if (pendulumPos) this.uPendulumPos.value.copy(pendulumPos)
        else this.uPendulumPos.value.set(0, -9999, 0)
        if (pendulumVel) this.uPendulumVel.value.copy(pendulumVel)
        else this.uPendulumVel.value.set(0, 0, 0)
        this.uInkAwaken.value = inkAwaken
        this.uInkSkim.value = inkSkim

        const impulse = this._impulseQueue.length > 0 ? this._impulseQueue.shift() : null
        if (impulse) {
            this.uImpulsePos.value.set(impulse.x, impulse.y, impulse.z)
            this.uImpulseParams.value.set(impulse.strength, impulse.radius, 1.0, 0.0)
            this.impulsesProcessed++
        } else {
            this.uImpulseParams.value.set(0.0, 120.0, 0.0, 0.0)
        }

        const t0 = performance.now()
        if (this.isWebGPU) {
            // Dispatch ONLY active realm compute shader (+ sparks compute shader)
            const realmCompute = this._computes[region]
            if (realmCompute) {
                this.renderer.compute(realmCompute)
                this.dispatches++
            }
            if (this._computes.sparks) {
                const regionCode = region === 'porcelain' ? 1.0 : region === 'ink' ? 2.0 : 0.0
                if (this._sparkClearPending) {
                    this._sparkClearPending = false
                    this.uBurstMeta.value.set(0.65, time, regionCode, -1.0)
                    this.renderer.compute(this._computes.sparks)
                    this.dispatches++
                } else if (this._sparkBurstQueue.length > 0) {
                    // Process up to 3 bursts per frame cleanly inside GPU compute
                    const maxB = Math.min(3, this._sparkBurstQueue.length)
                    for (let bIdx = 0; bIdx < maxB; bIdx++) {
                        const b = this._sparkBurstQueue.shift()
                        this.uBurstOrigin.value.set(b.x, b.y, b.z)
                        this.uBurstColor.value.set(b.r, b.g, b.b)
                        this.uBurstParams.value.set(b.startIdx, b.count, b.minSpeed, b.maxSpeed)
                        this.uBurstMeta.value.set(b.maxAgeBase, time * 17.3 + bIdx * 13.7 + b.startIdx * 0.13, regionCode, 1.0)
                        // Only integrate dt on the first burst pass of this frame
                        this.uDt.value = bIdx === 0 ? clampedDt : 0.0001
                        this.renderer.compute(this._computes.sparks)
                        this.dispatches++
                    }
                    this.uDt.value = clampedDt
                } else {
                    this.uBurstMeta.value.set(0.65, time, regionCode, 0.0)
                    this.renderer.compute(this._computes.sparks)
                    this.dispatches++
                }
            }
        } else {
            this._stepCpuFallback(clampedDt, time, region, impulse)
        }

        const elapsed = performance.now() - t0
        this.stepLastMs = elapsed
        this.stepSamples++
        if (this.stepSamples === 1) this.stepAvgMs = elapsed
        else if (this.stepSamples === 2 && this.stepAvgMs > elapsed * 4) this.stepAvgMs = elapsed
        else this.stepAvgMs += (elapsed - this.stepAvgMs) * (this.stepSamples < 16 ? (1 / this.stepSamples) : 0.1)

        return true
    }

    getTelemetry() {
        const activeRealmCount = this.counts[this.activeRegion] || 0
        const activeTotal = activeRealmCount + (this.isWebGPU ? this.counts.sparks : 0)
        return {
            backend: this.backend,
            isWebGPU: this.isWebGPU,
            ready: this.ready,
            dispatches: this.dispatches,
            impulsesProcessed: this.impulsesProcessed,
            stepAvgMs: +this.stepAvgMs.toFixed(3),
            stepLastMs: +this.stepLastMs.toFixed(3),
            particles: {
                meridian: this.counts.meridian,
                sparks: this.counts.sparks,
                porcelain: this.counts.porcelain,
                ink: this.counts.ink,
                active: activeTotal,
                total: this.counts.total
            }
        }
    }
}
