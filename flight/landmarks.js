// Phase 2 Showpiece Landmarks for DRIFT MONOLITH (Meridian Frontier):
// 1. DRIFT MONOLITH ("The Shattering"): porcelain & champagne-brass sculpture, luminous core, instanced debris & magnetic reassembly.
// 2. CHROMATIC HARP ("The Cosmic Orchestra"): TSL standing-wave laser strings, instanced frequency shockwaves & melody replay.
// 3. SINGULARITY SLINGSHOT ("The Fold"): TSL gravitational lensing photon ring, Einstein mirage halo & curved orbital slingshot physics.
// 4. PRISM OBSERVATORY ("The Awakening"): TSL refractive crystal, spectral dispersion sub-beams & 60s sector-wide Resonance Overdrive.
import {
    Fn,
    abs,
    atan,
    cameraPosition,
    clamp,
    cos,
    dot,
    exp,
    float,
    max,
    mix,
    normalWorld,
    positionLocal,
    positionWorld,
    pow,
    sin,
    smoothstep,
    time as tslTime,
    uniform,
    uv,
    vec3,
    vec4
} from 'three/tsl'

// Lightweight non-indexed BufferGeometry merger to keep sculptural landmarks draw-call lean
function mergeGeometries(T, geos) {
    const parts = []
    let totalVerts = 0
    let hasUv = true
    for (const raw of geos) {
        const g = raw.index ? raw.toNonIndexed() : raw
        const pos = g.getAttribute('position')
        if (!pos) continue
        if (!g.getAttribute('normal')) g.computeVertexNormals()
        if (!g.getAttribute('uv')) hasUv = false
        totalVerts += pos.count
        parts.push(g)
    }
    const positions = new Float32Array(totalVerts * 3)
    const normals = new Float32Array(totalVerts * 3)
    const uvs = hasUv ? new Float32Array(totalVerts * 2) : null
    let vOff = 0
    for (const g of parts) {
        const pos = g.getAttribute('position')
        const norm = g.getAttribute('normal')
        positions.set(pos.array, vOff * 3)
        normals.set(norm.array, vOff * 3)
        if (uvs) uvs.set(g.getAttribute('uv').array, vOff * 2)
        vOff += pos.count
        g.dispose()
    }
    const merged = new T.BufferGeometry()
    merged.setAttribute('position', new T.BufferAttribute(positions, 3))
    merged.setAttribute('normal', new T.BufferAttribute(normals, 3))
    if (uvs) merged.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    return merged
}

function makeBoxPart(T, w, h, d, x, y, z, rotZ = 0) {
    const g = new T.BoxGeometry(w, h, d)
    if (rotZ) g.rotateZ(rotZ)
    g.translate(x, y, z)
    return g
}

// ===========================================================================
// LANDMARK 1 (ORIGIN): DRIFT MONOLITH - "The Shattering"
// ===========================================================================
const LETTER_STROKES = {
    D: [[-1.3, 0, 0.78, 4.5], [0.1, 1.88, 2.55, 0.76], [0.1, -1.88, 2.55, 0.76], [1.32, 0, 0.78, 3.3]],
    R: [[-1.3, 0, 0.78, 4.5], [0.1, 1.88, 2.55, 0.76], [0.1, -0.1, 2.45, 0.72], [1.08, 1.0, 0.78, 1.72], [0.78, -1.2, 0.78, 1.94, 0.51]],
    I: [[0, 0, 0.86, 4.5]],
    F: [[-1.2, 0, 0.78, 4.5], [0.15, 1.88, 2.65, 0.76], [-0.05, 0.15, 2.15, 0.72]],
    T: [[0, 0, 0.86, 4.5], [0, 1.9, 3.3, 0.76]]
}

// Closed outlines keep the face continuous across the joins in the compound
// Rapier colliders. All three layers share a contour, including the counters.
function castLetter(T, ch) {
    const shape = new T.Shape()
    if (ch === 'D') {
        shape.moveTo(-1.67, -2.2).lineTo(-1.67, 2.2).lineTo(-0.24, 2.2)
            .bezierCurveTo(1.06, 2.2, 1.66, 1.46, 1.66, 0)
            .bezierCurveTo(1.66, -1.46, 1.06, -2.2, -0.24, -2.2)
        const hole = new T.Path()
        hole.moveTo(-0.88, -1.5).lineTo(-0.24, -1.5)
            .bezierCurveTo(0.53, -1.5, 0.85, -1.05, 0.85, 0)
            .bezierCurveTo(0.85, 1.05, 0.53, 1.5, -0.24, 1.5).lineTo(-0.88, 1.5)
        hole.closePath()
        shape.holes.push(hole)
    } else if (ch === 'R') {
        shape.moveTo(-1.67, -2.2).lineTo(-1.67, 2.2).lineTo(0.12, 2.2)
            .bezierCurveTo(1.98, 2.2, 2.08, 0.01, 0.65, -0.35)
            .lineTo(1.7, -2.2).lineTo(0.77, -2.2).lineTo(-0.19, -0.45)
            .lineTo(-0.88, -0.45).lineTo(-0.88, -2.2)
        const hole = new T.Path()
        hole.moveTo(-0.88, 0.25).lineTo(0.03, 0.25)
            .bezierCurveTo(0.95, 0.25, 0.94, 1.5, 0.03, 1.5).lineTo(-0.88, 1.5)
        hole.closePath()
        shape.holes.push(hole)
    } else {
        const points = {
            I: [[-0.41,-2.2], [-0.41,2.2], [0.41,2.2], [0.41,-2.2]],
            F: [[-1.48,-2.2], [-1.48,2.2], [1.46,2.2], [1.46,1.48], [-0.69,1.48],
                [-0.69,0.3], [1.05,0.3], [1.05,-0.42], [-0.69,-0.42], [-0.69,-2.2]],
            T: [[-0.4,-2.2], [-0.4,1.48], [-1.67,1.48], [-1.67,2.2],
                [1.67,2.2], [1.67,1.48], [0.4,1.48], [0.4,-2.2]]
        }[ch]
        shape.moveTo(...points[0])
        for (let i = 1; i < points.length; i++) shape.lineTo(...points[i])
    }
    shape.closePath()
    const layer = (depth, bevelSize, bevelThickness) => new T.ExtrudeGeometry(shape, {
        depth, curveSegments: 10, bevelSize, bevelThickness, bevelSegments: 2
    }).translate(0, 0, -depth * 0.5)
    return {
        face: layer(1.52, 0.012, 0.075),
        rim: layer(1.05, 0.091, 0.19),
        seam: layer(0.19, 0.11, 0.04)
    }
}

// A suspended aperture behind the type. The leaves pivot around a tangent
// to the drum, so the inner radius opens while the outer bearings stay put.
function createAperture(T, scene, center, isMobile, brass, overdrive) {
    const root = new T.Group()
    root.position.copy(center)
    root.position.z -= 13
    root.position.y -= 1.6
    scene.add(root)
    const count = isMobile ? 48 : 72
    const span = 2 * Math.PI / count
    const pivot = 34
    const width = 0.88 * span * pivot
    const graphite = new T.MeshStandardMaterial({
        color: 0x46444b, metalness: 0.58, roughness: 0.36, emissive: 0x08090c
    })
    const tips = new T.MeshBasicMaterial({ color: 0xffce8a })
    const leaves = new T.InstancedMesh(
        new T.BoxGeometry(1, width, 0.84).translate(-0.5, 0, 0), graphite, count)
    const rim = new T.InstancedMesh(mergeGeometries(T, [
        makeBoxPart(T, 0.98, 0.105, 0.15, -0.49, width * 0.4, 0.46),
        makeBoxPart(T, 0.125, width * 0.82, 1.1, -0.062, 0, 0),
        makeBoxPart(T, 0.16, width * 0.89, 1.1, -0.92, 0, 0)
    ]), brass, count)
    const lights = new T.InstancedMesh(
        makeBoxPart(T, 0.028, width * 0.78, 1.17, -0.99, 0, 0), tips, count)
    const bearings = [new T.TorusGeometry(pivot, 0.28, 6, 128)]
    for (let i = 0; i < 5; i++) {
        const a = i * 2 * Math.PI / 5
        bearings.push(new T.TorusGeometry(37.2, 0.09, 5, 36, 1.16).rotateZ(a).translate(0, 0, -1.6))
        bearings.push(makeBoxPart(T, 6.5, 0.54, 0.9, 36.7, 0, -1.6).rotateZ(a))
    }
    root.add(leaves, rim, lights, new T.Mesh(mergeGeometries(T, bearings), brass))
    // The rear scrim goes clear when the mechanism opens.
    const opening = uniform(0)
    const veil = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
    const radial = positionLocal.xy.length().div(pivot)
    const warmth = exp(abs(radial.sub(0.825)).mul(-16))
    veil.colorNode = mix(vec3(0.004, 0.006, 0.013), vec3(0.34, 0.122, 0.038), warmth)
    veil.opacityNode = float(0.985).sub(opening.mul(0.94)).mul(float(1).sub(smoothstep(0.84, 1, radial)))
    const scrim = new T.Mesh(new T.CircleGeometry(pivot, 80), veil)
    scrim.position.z = -4
    root.add(scrim)

    const carrier = new T.Object3D()
    const gold = new T.Color(0xffcc87)
    const ice = new T.Color(0xa0f8ff)
    const meshes = [leaves, rim, lights]
    for (const mesh of meshes) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.boundingSphere = new T.Sphere(new T.Vector3(), 47)
    }
    return (dt, time, distance, damage, reduced) => {
        const proximity = 1 - T.MathUtils.smoothstep(distance, 16, 66)
        const target = Math.max(proximity, Math.min(1, damage * 0.18 + Math.min(1, damage) * 0.43))
        opening.value = T.MathUtils.damp(opening.value, target, 6, dt)
        const open = opening.value
        tips.color.copy(gold).lerp(ice, Math.max(open, overdrive.value))
        if (!reduced) root.rotation.z += dt * (0.032 + open * 0.24)
        for (let i = 0; i < count; i++) {
            const a = span * i
            const flute = Math.cos(a * 6 - (reduced ? 0 : time * 0.6))
            carrier.position.set(Math.cos(a) * pivot, Math.sin(a) * pivot, 0)
            carrier.rotation.set(-0.45, -0.34 - open * 1.12 + flute * 0.09, a + 0.24, 'ZYX')
            carrier.scale.set(6.1 + flute * 0.93 + (i % 3 === 0 ? 0.81 : 0), 1, 1)
            carrier.updateMatrix()
            for (const mesh of meshes) mesh.setMatrixAt(i, carrier.matrix)
        }
        for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
    }
}

export function createMonolithSystem(T, scene, {
    isMobile,
    DRIFT_POS,
    overdriveU,
    physics = null,
    audio,
    haptics,
    onFlow,
    onUnlock,
    onShake,
    onSparks,
    onToast,
    onBoost,
    onReassemble
}) {
    // Matte Bone porcelain faces + satin champagne-brass perimeter ribs
    const porcelainMat = new T.MeshStandardNodeMaterial({
        emissive: 0x1c1914,
        emissiveIntensity: 0.25,
        metalness: 0.12,
        roughness: 0.34
    })
    // Fine mineral threads and a warm edge sit in local coordinates so
    // the glaze rotates with the casting when the visitor knocks it loose.
    porcelainMat.colorNode = Fn(() => {
        const p = positionLocal
        const strata = p.x.add(p.y.mul(0.64)).add(sin(p.y.mul(4.2).add(p.z)).mul(0.12))
        const vein = abs(sin(strata.mul(3.4).add(sin(p.x.mul(7.3)).mul(0.21))))
        const thread = float(1).sub(smoothstep(0.0, 0.075, vein))
        const light = smoothstep(-2.3, 2.3, p.y.add(p.x.mul(0.48)))
        const glaze = mix(vec3(0.45, 0.36, 0.25), vec3(1.0, 0.98, 0.93), light)
        return mix(glaze, vec3(0.63, 0.33, 0.10), thread.mul(0.4))
    })()
    const brassRibMat = new T.MeshStandardMaterial({
        color: 0xe4aa68,
        emissive: 0x5c3614,
        emissiveIntensity: 0.48,
        metalness: 0.86,
        roughness: 0.2
    })

    const aperture = createAperture(T, scene, DRIFT_POS, isMobile, brassRibMat, overdriveU)
    const LETTER_SCALE = 2.16
    const letters = []
    ;['D', 'R', 'I', 'F', 'T'].forEach((ch, idx) => {
        const glyph = castLetter(T, ch)
        const uFracture = uniform(0.0)
        const coreMat = new T.MeshBasicNodeMaterial({
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending
        })
        const coreNode = Fn(() => {
            const pulse = sin(positionLocal.y.mul(2.4).sub(tslTime.mul(4.2)).add(float(idx * 1.1))).mul(0.5).add(0.5)
            const heat = clamp(uFracture.add(overdriveU.mul(0.75)), float(0.0), float(1.35))
            const warmGold = vec3(1.0, 0.84, 0.48)
            const cyanCore = vec3(0.54, 0.94, 1.0)
            const col = mix(warmGold, cyanCore, pulse.mul(0.45).add(overdriveU.mul(0.35)))
            const alpha = float(0.22).add(heat.mul(0.68)).mul(float(0.75).add(pulse.mul(0.25)))
            return vec4(col.mul(float(0.85).add(heat.mul(0.65))), clamp(alpha, float(0.0), float(0.95)))
        })()
        coreMat.colorNode = coreNode.rgb
        coreMat.opacityNode = coreNode.a

        const group = new T.Group()
        const porcelainMesh = new T.Mesh(glyph.face, porcelainMat)
        const brassMesh = new T.Mesh(glyph.rim, brassRibMat)
        const coreMesh = new T.Mesh(glyph.seam, coreMat)
        group.add(porcelainMesh, brassMesh, coreMesh)

        group.scale.setScalar(LETTER_SCALE)
        const home = new T.Vector3([-17.2, -7.5, 0, 7.2, 16.6][idx], DRIFT_POS.y, DRIFT_POS.z)
        group.position.copy(home)
        scene.add(group)

        letters.push({
            ch,
            id: `letter-${idx}`,
            idx,
            group,
            home,
            vel: new T.Vector3(),
            angVel: new T.Vector3(),
            startPos: new T.Vector3(),
            startQuat: new T.Quaternion(),
            uFracture,
            fracture: 0,
            smashed: false,
            ramCooldown: 0,
            dominoCooldown: 0,
            rb: null
        })
    })

    // Instanced ceramic + champagne-brass architectural debris shards (2 draw calls total)
    const MAX_CERAMIC = isMobile ? 64 : 112
    const MAX_BRASS = isMobile ? 36 : 64
    // Pooled Rapier shard rigid bodies (strictly bounded within mobile <= 64 / desktop <= 110 total world cap)
    const PHYS_CERAMIC = isMobile ? 11 : 34
    const PHYS_BRASS = isMobile ? 6 : 18
    const ceramicGeo = new T.BoxGeometry(1.15, 0.72, 0.36)
    const brassGeo = new T.BoxGeometry(1.55, 0.24, 0.24)
    const ceramicMesh = new T.InstancedMesh(ceramicGeo, porcelainMat, MAX_CERAMIC)
    const brassMesh = new T.InstancedMesh(brassGeo, brassRibMat, MAX_BRASS)
    ceramicMesh.frustumCulled = false
    brassMesh.frustumCulled = false

    const zeroDummy = new T.Object3D()
    zeroDummy.scale.set(0, 0, 0)
    zeroDummy.updateMatrix()

    const makeShardPool = (mesh, count, isBrass) => {
        const slots = []
        for (let i = 0; i < count; i++) {
            mesh.setMatrixAt(i, zeroDummy.matrix)
            slots.push({
                active: false,
                isBrass,
                slotIdx: i,
                letterIdx: 0,
                pos: new T.Vector3(),
                vel: new T.Vector3(),
                rot: new T.Euler(),
                quat: new T.Quaternion(),
                angVel: new T.Vector3(),
                scale: new T.Vector3(1, 1, 1),
                startPos: new T.Vector3(),
                homeOffset: new T.Vector3(),
                phase: 0,
                age: 0,
                rb: null
            })
        }
        mesh.instanceMatrix.needsUpdate = true
        scene.add(mesh)
        return { mesh, slots, cursor: 0, isBrass }
    }

    const ceramicPool = makeShardPool(ceramicMesh, MAX_CERAMIC, false)
    const brassPool = makeShardPool(brassMesh, MAX_BRASS, true)

    // Glowing Gravitational Reassembly Resonance Arcs (1 InstancedMesh draw call)
    const ARC_COUNT = 30
    const arcGeo = new T.CylinderGeometry(0.11, 0.11, 1, 6, 1, true)
    const arcMat = new T.MeshBasicMaterial({
        color: 0xffd882,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const arcMesh = new T.InstancedMesh(arcGeo, arcMat, ARC_COUNT)
    arcMesh.frustumCulled = false
    for (let i = 0; i < ARC_COUNT; i++) arcMesh.setMatrixAt(i, zeroDummy.matrix)
    arcMesh.instanceMatrix.needsUpdate = true
    scene.add(arcMesh)

    const dummy = new T.Object3D()
    const tmpA = new T.Vector3()
    const tmpB = new T.Vector3()
    const tmpDir = new T.Vector3()
    const upAxis = new T.Vector3(0, 1, 0)
    const identityQuat = new T.Quaternion()
    const tmpQuat = new T.Quaternion()

    let reassembling = false
    let reassembleT = 0
    const REASSEMBLE_DUR = 2.15
    let scatterAge = 0
    let passageCooldown = 0
    let lastAutoHint = 0
    let rapierRef = null

    function parkShardBody(s) {
        if (!s.rb) return
        s.rb.setEnabled(false)
        s.rb.setLinvel({ x: 0, y: 0, z: 0 }, false)
        s.rb.setAngvel({ x: 0, y: 0, z: 0 }, false)
        s.rb.setTranslation({ x: 0, y: -9000 - (s.isBrass ? 500 : 0) - s.slotIdx * 4, z: 0 }, false)
    }

    function spawnDebrisFromPool(pool, letter, impactDir, count, speedScale, originOverride = null) {
        const useRapier = Boolean(physics && physics.isRapier() && rapierRef)
        const physCap = pool.isBrass ? PHYS_BRASS : PHYS_CERAMIC
        for (let i = 0; i < count; i++) {
            // Favor physical Rapier slots first when active so ricochets are vivid and immediate
            const poolLen = useRapier ? Math.min(pool.slots.length, Math.max(physCap, count)) : pool.slots.length
            const s = pool.slots[pool.cursor % poolLen]
            pool.cursor = (pool.cursor + 1) % poolLen
            s.active = true
            s.letterIdx = letter.idx
            s.age = 0
            s.phase = Math.random() * Math.PI * 2
            s.homeOffset.set((Math.random() - 0.5) * 4.4, (Math.random() - 0.5) * 6.2, (Math.random() - 0.5) * 2.0)
            if (originOverride) {
                const zSign = (i % 2 === 0 ? 1 : -1)
                s.pos.set(
                    originOverride.x + (Math.random() - 0.5) * 2.2,
                    originOverride.y + (Math.random() - 0.5) * 3.4,
                    originOverride.z + zSign * (2.6 + Math.random() * 2.2)
                )
            } else {
                // Spawn around ±Z front/back faces so shards ricochet freely without blocking letter domino trajectory
                const zSign = (i % 2 === 0 ? 1 : -1)
                s.pos.set(
                    letter.group.position.x + (Math.random() - 0.5) * 3.6,
                    letter.group.position.y + (Math.random() - 0.5) * 6.2,
                    letter.group.position.z + zSign * (3.2 + Math.random() * 2.4)
                )
            }
            s.vel.set(
                (Math.random() - 0.5) * 26 + impactDir.x * speedScale * (0.55 + Math.random() * 0.7),
                (Math.random() - 0.5) * 26 + impactDir.y * speedScale * (0.55 + Math.random() * 0.7),
                (Math.random() - 0.5) * 26 + impactDir.z * speedScale * (0.55 + Math.random() * 0.7)
            )
            s.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
            s.quat.setFromEuler(s.rot)
            s.angVel.set((Math.random() - 0.5) * 5.2, (Math.random() - 0.5) * 5.2, (Math.random() - 0.5) * 5.2)
            const sc = 0.55 + Math.random() * 0.95
            s.scale.set(sc, sc * (0.7 + Math.random() * 0.6), sc)

            if (useRapier && s.rb && !reassembling) {
                s.rb.setBodyType(rapierRef.RigidBodyType.Dynamic, false)
                s.rb.setEnabled(true)
                s.rb.setTranslation({ x: s.pos.x, y: s.pos.y, z: s.pos.z }, true)
                s.rb.setRotation({ x: s.quat.x, y: s.quat.y, z: s.quat.z, w: s.quat.w }, true)
                s.rb.setLinvel({ x: s.vel.x, y: s.vel.y, z: s.vel.z }, true)
                s.rb.setAngvel({ x: s.angVel.x, y: s.angVel.y, z: s.angVel.z }, true)
            }
        }
    }

    function fractureLetter(letter, impactDir, power = 42, isRam = false) {
        if (reassembling || !letter) return
        tmpDir.copy(impactDir)
        if (tmpDir.lengthSq() < 1e-4) tmpDir.set(0, 0, -1)
        else tmpDir.normalize()

        if (isRam) letter.ramCooldown = 0.45

        const useRapier = Boolean(physics && physics.isRapier() && letter.rb && rapierRef)
        if (useRapier) {
            if (letter.rb.bodyType() !== rapierRef.RigidBodyType.Dynamic) {
                letter.rb.setBodyType(rapierRef.RigidBodyType.Dynamic, true)
            }
            letter.rb.wakeUp()
            const lv = letter.rb.linvel()
            const nvx = lv.x + tmpDir.x * power
            const nvy = lv.y + tmpDir.y * power
            const nvz = lv.z + tmpDir.z * power
            letter.rb.setLinvel({ x: nvx, y: nvy, z: nvz }, true)
            const av = letter.rb.angvel()
            letter.rb.setAngvel({
                x: av.x + (Math.random() - 0.5) * 3.8,
                y: av.y + (Math.random() - 0.5) * 3.8,
                z: av.z + (Math.random() - 0.5) * 3.8
            }, true)
            letter.vel.set(nvx, nvy, nvz)
        } else {
            letter.vel.addScaledVector(tmpDir, power)
            letter.angVel.set(
                (Math.random() - 0.5) * 4.4,
                (Math.random() - 0.5) * 4.4,
                (Math.random() - 0.5) * 4.4
            )
        }

        letter.fracture = 1.0
        const newlySmashed = !letter.smashed
        letter.smashed = true
        scatterAge = Math.max(scatterAge, 0.01)

        spawnDebrisFromPool(ceramicPool, letter, tmpDir, isRam ? 12 : 8, Math.min(54, power * 0.82))
        spawnDebrisFromPool(brassPool, letter, tmpDir, isRam ? 7 : 4, Math.min(60, power * 0.92))
        onSparks(letter.group.position, 0xffe4a8, isRam ? 22 : 14, 18, 66, 0.55)
        audio.smash()
        haptics.monolithShatter()
        if (isRam) onShake(0.45, 1.6)
        if (newlySmashed) {
            onFlow(1, 120)
            onUnlock('smash_name')
        }
    }

    // Invoked by DriftPhysicsBridge when two DRIFT letters physically collide (domino cascade)
    function onDominoImpact(letterA, letterB, point, relSpeed, pan = 0, allowAudio = true) {
        if (reassembling) return
        const intensity = Math.min(1.15, Math.max(0.28, relSpeed / 36))
        let anyNew = false
        for (const L of [letterA, letterB]) {
            if (!L) continue
            if (!L.smashed) {
                L.smashed = true
                anyNew = true
            }
            L.fracture = Math.max(L.fracture, Math.min(1.0, 0.55 + intensity * 0.45))
        }
        scatterAge = Math.max(scatterAge, 0.01)

        if (allowAudio) {
            tmpA.set(point.x, point.y, point.z)
            onSparks(tmpA, 0xffe4a8, Math.round(10 + intensity * 12), 14, 52, 0.45)
            audio.ceramicClink?.(intensity, pan)
            audio.brassChime?.(intensity * 0.78, pan)
            if (relSpeed > 12 && letterB) {
                tmpDir.copy(letterB.group.position).sub(letterA.group.position).normalize()
                spawnDebrisFromPool(ceramicPool, letterB, tmpDir, 5, Math.min(44, relSpeed * 0.9), point)
                spawnDebrisFromPool(brassPool, letterB, tmpDir, 3, Math.min(48, relSpeed), point)
            }
        }
        if (anyNew) {
            onFlow(1, 120)
            onUnlock('smash_name')
        }
    }

    // Invoked by DriftPhysicsBridge when kinematic ship hull directly strikes a letter
    function onShipHitLetter(letter, shipVel, point, relSpeed, pan = 0, allowAudio = true) {
        if (reassembling || !letter || letter.ramCooldown > 0) return
        tmpDir.set(shipVel.x, shipVel.y, shipVel.z)
        const spd = tmpDir.length()
        if (spd < 4) {
            tmpDir.set(letter.group.position.x - point.x, letter.group.position.y - point.y, letter.group.position.z - point.z)
        }
        fractureLetter(letter, tmpDir, Math.max(36, Math.min(82, Math.max(spd, relSpeed) * 0.95)), true)
        if (allowAudio) {
            audio.ceramicClink?.(Math.min(1.1, relSpeed / 35), pan)
        }
    }

    function applyExplosionImpulse(origin, radius, impulse) {
        if (reassembling) return
        for (const L of letters) {
            const d = L.group.position.distanceTo(origin)
            if (d < radius * 2.5) {
                tmpDir.copy(L.group.position).sub(origin)
                const power = (1 - d / (radius * 2.5)) * impulse
                fractureLetter(L, tmpDir, power, false)
            }
        }
    }

    function startReassembly({ auto = false } = {}) {
        const anyDisplaced = letters.some(L => L.smashed || L.group.position.distanceTo(L.home) > 1.2)
            || ceramicPool.slots.some(s => s.active)
            || brassPool.slots.some(s => s.active)
        if (!anyDisplaced) {
            if (!auto) onToast('DRIFT MONOLITH ALREADY INTACT')
            return false
        }
        if (reassembling) return false
        reassembling = true
        reassembleT = 0
        scatterAge = 0
        const useRapier = Boolean(physics && physics.isRapier() && rapierRef)
        for (const L of letters) {
            L.startPos.copy(L.group.position)
            L.startQuat.copy(L.group.quaternion)
            L.vel.set(0, 0, 0)
            L.angVel.set(0, 0, 0)
            L.fracture = 1.0
            if (useRapier && L.rb) {
                L.rb.setBodyType(rapierRef.RigidBodyType.KinematicPositionBased, false)
                L.rb.setLinvel({ x: 0, y: 0, z: 0 }, false)
                L.rb.setAngvel({ x: 0, y: 0, z: 0 }, false)
            }
        }
        for (const pool of [ceramicPool, brassPool]) {
            for (const s of pool.slots) {
                if (s.active) s.startPos.copy(s.pos)
                if (useRapier && s.rb) parkShardBody(s)
            }
        }
        audio.reassembleSwell(REASSEMBLE_DUR)
        haptics.reassemble()
        onToast(auto ? 'GRAVITATIONAL REASSEMBLY · MONOLITH CALLING' : 'GRAVITATIONAL REASSEMBLY INITIATED')
        return true
    }

    function updateDebrisPool(pool, dt, pEase, swirlAmt) {
        let dirty = false
        const useRapier = Boolean(physics && physics.isRapier() && !reassembling)
        for (let i = 0; i < pool.slots.length; i++) {
            const s = pool.slots[i]
            if (!s.active) continue
            dirty = true
            s.age += dt
            if (reassembling) {
                const home = letters[s.letterIdx].home
                tmpA.copy(home).add(s.homeOffset)
                s.pos.lerpVectors(s.startPos, tmpA, pEase)
                // Helical magnetic swirl tapering cleanly into the porcelain faces
                const rad = swirlAmt * (2.6 + (i % 5) * 0.9)
                const ang = s.phase + reassembleT * 8.5
                s.pos.x += Math.cos(ang) * rad
                s.pos.y += Math.sin(ang * 1.15) * rad
                s.pos.z += Math.sin(ang) * rad * 0.65
                s.rot.x += dt * 4.5
                s.rot.y += dt * 3.8
                const shrink = Math.max(0.01, 1 - Math.max(0, (pEase - 0.72) / 0.28))
                dummy.position.copy(s.pos)
                dummy.rotation.copy(s.rot)
                dummy.scale.copy(s.scale).multiplyScalar(shrink)
                dummy.updateMatrix()
                pool.mesh.setMatrixAt(i, dummy.matrix)
            } else if (useRapier && s.rb && s.rb.isEnabled()) {
                const tr = s.rb.translation()
                const qr = s.rb.rotation()
                s.pos.set(tr.x, tr.y, tr.z)
                s.quat.set(qr.x, qr.y, qr.z, qr.w)
                dummy.position.copy(s.pos)
                dummy.quaternion.copy(s.quat)
                dummy.scale.copy(s.scale)
                dummy.updateMatrix()
                pool.mesh.setMatrixAt(i, dummy.matrix)
            } else {
                s.pos.addScaledVector(s.vel, dt)
                s.vel.multiplyScalar(Math.exp(-0.38 * dt))
                s.rot.x += s.angVel.x * dt
                s.rot.y += s.angVel.y * dt
                s.rot.z += s.angVel.z * dt
                s.angVel.multiplyScalar(Math.exp(-0.3 * dt))
                dummy.position.copy(s.pos)
                dummy.rotation.copy(s.rot)
                dummy.scale.copy(s.scale)
                dummy.updateMatrix()
                pool.mesh.setMatrixAt(i, dummy.matrix)
            }
        }
        pool.mesh.visible = dirty
        if (dirty) pool.mesh.instanceMatrix.needsUpdate = true
    }

    function clearPool(pool) {
        pool.mesh.visible = false
        for (let i = 0; i < pool.slots.length; i++) {
            pool.slots[i].active = false
            parkShardBody(pool.slots[i])
            pool.mesh.setMatrixAt(i, zeroDummy.matrix)
        }
        pool.mesh.instanceMatrix.needsUpdate = true
    }

    function update(dt, time, pilot, flightSpeed, rightVec, pilotVel = null) {
        passageCooldown = Math.max(0, passageCooldown - dt)
        let smashedCount = 0
        for (const L of letters) {
            if (L.ramCooldown > 0) L.ramCooldown = Math.max(0, L.ramCooldown - dt)
            if (L.smashed) smashedCount++
        }

        aperture(dt, time, pilot.position.distanceTo(DRIFT_POS), reassembling ? smashedCount * (1 - reassembleT) : smashedCount, haptics.reducedMotion)
        arcMesh.visible = reassembling
        const useRapier = Boolean(physics && physics.isRapier() && rapierRef)

        if (reassembling) {
            reassembleT = Math.min(1, reassembleT + dt / REASSEMBLE_DUR)
            const t = reassembleT
            const pEase = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
            const swirl = Math.sin(t * Math.PI)

            for (const L of letters) {
                L.group.position.lerpVectors(L.startPos, L.home, pEase)
                const ang = L.idx * 1.25 + t * 6.8
                const radius = swirl * 3.8
                L.group.position.x += Math.cos(ang) * radius
                L.group.position.y += Math.sin(ang) * radius * 0.75
                L.group.quaternion.slerpQuaternions(L.startQuat, identityQuat, pEase)
                L.uFracture.value = 0.35 + swirl * 0.95
                if (useRapier && L.rb) {
                    L.rb.setNextKinematicTranslation({ x: L.group.position.x, y: L.group.position.y, z: L.group.position.z })
                    L.rb.setNextKinematicRotation({
                        x: L.group.quaternion.x,
                        y: L.group.quaternion.y,
                        z: L.group.quaternion.z,
                        w: L.group.quaternion.w
                    })
                }
            }

            updateDebrisPool(ceramicPool, dt, pEase, swirl)
            updateDebrisPool(brassPool, dt, pEase, swirl)

            // Update glowing magnetic resonance arcs linking letter homes & spiraling shards
            arcMat.opacity = 0.25 + swirl * 0.72
            let arcIdx = 0
            for (let i = 0; i < letters.length && arcIdx < ARC_COUNT; i++) {
                const L = letters[i]
                const nextL = letters[(i + 1) % letters.length]
                // Letter to its home anchor
                tmpA.copy(L.group.position)
                tmpB.copy(L.home)
                const len1 = tmpDir.copy(tmpB).sub(tmpA).length()
                if (len1 > 0.25) {
                    dummy.position.copy(tmpA).addScaledVector(tmpDir, 0.5)
                    tmpQuat.setFromUnitVectors(upAxis, tmpDir.divideScalar(len1))
                    dummy.quaternion.copy(tmpQuat)
                    dummy.scale.set(1.2, len1, 1.2)
                    dummy.updateMatrix()
                    arcMesh.setMatrixAt(arcIdx++, dummy.matrix)
                }
                // Cross-letter harmonic lattice arc
                if (arcIdx < ARC_COUNT) {
                    tmpA.copy(L.group.position)
                    tmpB.copy(nextL.group.position)
                    const len2 = tmpDir.copy(tmpB).sub(tmpA).length()
                    if (len2 > 0.5) {
                        dummy.position.copy(tmpA).addScaledVector(tmpDir, 0.5)
                        tmpQuat.setFromUnitVectors(upAxis, tmpDir.divideScalar(len2))
                        dummy.quaternion.copy(tmpQuat)
                        dummy.scale.set(0.85, len2, 0.85)
                        dummy.updateMatrix()
                        arcMesh.setMatrixAt(arcIdx++, dummy.matrix)
                    }
                }
            }
            // Pull-in resonance threads from active ceramic shards to letter homes
            for (let i = 0; i < ceramicPool.slots.length && arcIdx < ARC_COUNT; i += 3) {
                const s = ceramicPool.slots[i]
                if (!s.active) continue
                const home = letters[s.letterIdx].home
                const len = tmpDir.copy(home).sub(s.pos).length()
                if (len > 0.6) {
                    dummy.position.copy(s.pos).addScaledVector(tmpDir, 0.5)
                    tmpQuat.setFromUnitVectors(upAxis, tmpDir.divideScalar(len))
                    dummy.quaternion.copy(tmpQuat)
                    dummy.scale.set(0.65, len, 0.65)
                    dummy.updateMatrix()
                    arcMesh.setMatrixAt(arcIdx++, dummy.matrix)
                }
            }
            for (let i = arcIdx; i < ARC_COUNT; i++) arcMesh.setMatrixAt(i, zeroDummy.matrix)
            arcMesh.instanceMatrix.needsUpdate = true

            if (reassembleT >= 1) {
                reassembling = false
                for (const L of letters) {
                    L.group.position.copy(L.home)
                    L.group.rotation.set(0, 0, 0)
                    L.vel.set(0, 0, 0)
                    L.angVel.set(0, 0, 0)
                    L.smashed = false
                    L.fracture = 0
                    L.uFracture.value = 0
                    if (useRapier && L.rb) {
                        L.rb.setBodyType(rapierRef.RigidBodyType.Dynamic, false)
                        L.rb.setTranslation({ x: L.home.x, y: L.home.y, z: L.home.z }, false)
                        L.rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, false)
                        L.rb.setLinvel({ x: 0, y: 0, z: 0 }, false)
                        L.rb.setAngvel({ x: 0, y: 0, z: 0 }, false)
                        L.rb.sleep()
                    }
                }
                clearPool(ceramicPool)
                clearPool(brassPool)
                for (let i = 0; i < ARC_COUNT; i++) arcMesh.setMatrixAt(i, zeroDummy.matrix)
                arcMesh.instanceMatrix.needsUpdate = true
                onSparks(DRIFT_POS, 0xffe4a8, 28, 16, 62, 0.6)
                onShake(0.45, 1.4)
                onToast('DRIFT MONOLITH REFORMED')
                if (onReassemble) onReassemble()
            }
        } else {
            // Normal zero-G fractured monolith simulation
            if (smashedCount > 0) scatterAge += dt
            else scatterAge = 0

            for (const L of letters) {
                if (L.ramCooldown <= 0 && L.group.position.distanceTo(pilot.position) < 6.8) {
                    tmpDir.copy(L.group.position).sub(pilot.position)
                    if (pilotVel && pilotVel.lengthSq() > 100) {
                        // Blend flight velocity with impact vector so side-rams drive true domino chains
                        tmpA.copy(pilotVel).normalize()
                        tmpDir.normalize().multiplyScalar(0.35).addScaledVector(tmpA, 0.65)
                    }
                    fractureLetter(L, tmpDir, Math.max(36, flightSpeed * 1.05), true)
                }

                if (useRapier && L.rb) {
                    const tr = L.rb.translation()
                    const qr = L.rb.rotation()
                    const lv = L.rb.linvel()
                    const av = L.rb.angvel()
                    L.group.position.set(tr.x, tr.y, tr.z)
                    L.group.quaternion.set(qr.x, qr.y, qr.z, qr.w)
                    L.vel.set(lv.x, lv.y, lv.z)
                    L.angVel.set(av.x, av.y, av.z)
                    if (!L.smashed && (lv.x * lv.x + lv.y * lv.y + lv.z * lv.z > 2.25)) {
                        L.smashed = true
                        scatterAge = Math.max(scatterAge, 0.01)
                    }
                } else {
                    L.group.position.addScaledVector(L.vel, dt)
                    L.vel.multiplyScalar(Math.exp(-0.52 * dt))
                    L.group.rotation.x += L.angVel.x * dt
                    L.group.rotation.y += L.angVel.y * dt
                    L.group.rotation.z += L.angVel.z * dt
                    L.angVel.multiplyScalar(Math.exp(-0.42 * dt))
                }
                const targetFrac = L.smashed ? 0.85 + Math.sin(time * 3.5 + L.idx) * 0.15 : 0.0
                L.fracture = T.MathUtils.damp(L.fracture, targetFrac, 3.2, dt)
                L.uFracture.value = L.fracture
            }

            updateDebrisPool(ceramicPool, dt, 0, 0)
            updateDebrisPool(brassPool, dt, 0, 0)

            // Automatic gravitational reassembly when returning near a long-scattered monolith
            const distOrigin = pilot.position.distanceTo(DRIFT_POS)
            if (smashedCount >= 1 && scatterAge > 13 && distOrigin < 145) {
                startReassembly({ auto: true })
            } else if (smashedCount >= 1 && scatterAge > 6 && distOrigin < 85 && time - lastAutoHint > 18) {
                lastAutoHint = time
                onToast(isMobile ? 'REFORM THE LETTERS IN SECTOR' : 'PRESS R TO REFORM THE LETTERS')
            }
        }

        // Interior Passage Reward: zip cleanly through the fractured or reassembling Monolith core
        if ((smashedCount >= 1 || reassembling) && passageCooldown <= 0 && flightSpeed > 46) {
            const dx = Math.abs(pilot.position.x - DRIFT_POS.x)
            const dy = Math.abs(pilot.position.y - DRIFT_POS.y)
            const dz = Math.abs(pilot.position.z - DRIFT_POS.z)
            if (dx < 25 && dy < 11.5 && dz < 10.5) {
                passageCooldown = 4.5
                const side = tmpDir.copy(DRIFT_POS).sub(pilot.position).dot(rightVec) >= 0 ? 1 : -1
                onBoost(52, 185)
                onFlow(2, 220, false)
                audio.monolithPassage(side)
                haptics.nearMiss()
                onShake(0.45, 1.4)
                onSparks(pilot.position, 0xffdf8e, 20, 24, 72, 0.5)
                onToast('MONOLITH CORE PASSAGE · FLOW +2')
            }
        }
    }

    function getLetterState(idx = 0) {
        const L = letters[idx]
        if (!L) return null
        return {
            ch: L.ch,
            smashed: L.smashed,
            pos: L.group.position.toArray().map(v => +v.toFixed(2)),
            vel: L.vel.toArray().map(v => +v.toFixed(2)),
            angVel: L.angVel.toArray().map(v => +v.toFixed(2)),
            speed: +L.vel.length().toFixed(2),
            angSpeed: +L.angVel.length().toFixed(2),
            hasRapierBody: Boolean(L.rb)
        }
    }

    return {
        letters,
        _phys: {
            letters,
            LETTER_STROKES,
            LETTER_SCALE,
            ceramicPool,
            brassPool,
            PHYS_CERAMIC,
            PHYS_BRASS,
            isReassembling: () => reassembling,
            setRapier: R => { rapierRef = R }
        },
        fractureLetter,
        onDominoImpact,
        onShipHitLetter,
        applyExplosionImpulse,
        startReassembly,
        update,
        getLetterState,
        isReassembling: () => reassembling,
        getSmashedCount: () => letters.filter(L => L.smashed).length
    }
}

// ===========================================================================
// LANDMARK 2 (EAST): CHROMATIC HARP - "The Cosmic Orchestra"
// ===========================================================================
export const HARP_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25]
export const HARP_COLORS = [0xff7a6b, 0xffb35c, 0xffe478, 0x6bf2b2, 0x69e2ff, 0x8ea4ff, 0xd49eff]

export function createHarpSystem(T, scene, {
    HARP_POS,
    overdriveU,
    obsidianMat,
    brassMat,
    melody,
    audio,
    haptics,
    onFlow,
    onUnlock,
    onSparks,
    onToast
}) {
    const harpGroup = new T.Group()
    harpGroup.position.copy(HARP_POS)
    harpGroup.rotation.y = -0.55
    scene.add(harpGroup)

    // The curved yoke and its reflected keel leave the actual flight corridor
    // clear. Long bass resonators taper to the shorter treble pipes.
    const obsidianParts = []
    const brassParts = []
    for (const sign of [-1, 1]) {
        const rail = new T.CubicBezierCurve3(
            new T.Vector3(-59, sign * 50, 0), new T.Vector3(-21, sign * 92, -4),
            new T.Vector3(5, sign * 27, 6), new T.Vector3(59, sign * 50, 0))
        obsidianParts.push(new T.TubeGeometry(rail, 44, 2.4, 8))
        brassParts.push(new T.TubeGeometry(rail, 44, 0.42, 6).translate(0, 0, 2.45))
        brassParts.push(makeBoxPart(T, 112, 0.66, 3.2, 0, sign * 46.5, 0))
        const column = new T.CubicBezierCurve3(
            new T.Vector3(sign * 59, 52, 0), new T.Vector3(sign * 62, 28, 2),
            new T.Vector3(sign * 94, 4, -18), new T.Vector3(sign * 59, -52, 0))
        obsidianParts.push(new T.TubeGeometry(column, 36, 3.5, 8))
        for (let i = -1; i <= 1; i++) {
            brassParts.push(new T.TubeGeometry(column, 36, 0.37, 6).translate(i * 2, 0, 3.5))
        }
        for (let i = 0; i < 7; i++) {
            const lx = (i - 3) * 15
            brassParts.push(new T.CylinderGeometry(1.8, 1.8, 3.1, 12).translate(lx, 47 * sign, 0))
            const length = 8 + 28 * (1 - i / 6)
            for (const side of [-1, 1]) {
                const dx = lx + side * 2.25
                const len = length * (side > 0 ? 0.76 : 1)
                brassParts.push(new T.CylinderGeometry(0.8, 0.8, len, 8).translate(dx, sign * (47 + len * 0.5), 0))
                obsidianParts.push(new T.CylinderGeometry(1.15, 1.15, 1.6, 8).translate(dx, sign * (46 + len), 0))
            }
        }
    }
    harpGroup.add(
        new T.Mesh(mergeGeometries(T, obsidianParts), obsidianMat),
        new T.Mesh(mergeGeometries(T, brassParts), brassMat)
    )

    // Each string drives two opposing piston heads. The pistons move during
    // replay too, without treating sympathetic vibration as another note.
    const stops = new T.InstancedMesh(
        new T.OctahedronGeometry(1.8),
        new T.MeshBasicMaterial({ color: 0xffffff }), 14)
    stops.boundingSphere = new T.Sphere(new T.Vector3(), 116)
    harpGroup.add(stops)

    // 7 TSL standing-wave resonant laser strings
    const stringGeo = new T.CylinderGeometry(0.4, 0.4, 92.4, 8, 28, true)
    const strings = []
    const pluckedSet = new Set()

    for (let i = 0; i < 7; i++) {
        const localX = (i - 3) * 15
        const baseCol = new T.Color(HARP_COLORS[i])
        const uVibe = uniform(0.0)
        const harmonicK = float(Math.PI * (2.0 + i * 0.5))
        const freqSpeed = float(16.0 + i * 3.1)
        const idleRate = float(2.0 + i * 0.35)
        const baseVec = vec3(baseCol.r, baseCol.g, baseCol.b)

        const mat = new T.MeshBasicNodeMaterial({
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending
        })
        mat.positionNode = Fn(() => {
            const env = sin(uv().y.mul(float(Math.PI)))
            const waveX = sin(uv().y.mul(harmonicK).add(tslTime.mul(freqSpeed))).mul(uVibe).mul(3.1)
            const waveZ = cos(uv().y.mul(harmonicK).sub(tslTime.mul(freqSpeed.mul(0.88)))).mul(uVibe).mul(2.1)
            const idleSway = sin(tslTime.mul(idleRate).add(float(i))).mul(0.18)
            return vec3(
                positionLocal.x.add(env.mul(waveX.add(idleSway))),
                positionLocal.y,
                positionLocal.z.add(env.mul(waveZ))
            )
        })()
        mat.colorNode = Fn(() => {
            const antinode = abs(sin(uv().y.mul(harmonicK).add(tslTime.mul(freqSpeed.mul(0.5)))))
            const boneFlash = vec3(1.0, 0.96, 0.88)
            const goldShimmer = vec3(1.0, 0.85, 0.52)
            const pluckedCol = mix(baseVec, boneFlash, uVibe.mul(0.55).add(antinode.mul(uVibe).mul(0.35)))
            const withOverdrive = mix(pluckedCol, goldShimmer, overdriveU.mul(0.35).mul(antinode))
            return withOverdrive.mul(float(1.05).add(uVibe.mul(0.9)).add(overdriveU.mul(0.35)))
        })()
        mat.opacityNode = Fn(() => {
            return clamp(float(0.76).add(uVibe.mul(0.24)).add(overdriveU.mul(0.14)), float(0.0), float(1.0))
        })()

        const mesh = new T.Mesh(stringGeo, mat)
        mesh.position.x = localX
        harpGroup.add(mesh)
        stops.setColorAt(i * 2, baseCol)
        stops.setColorAt(i * 2 + 1, baseCol)
        strings.push({
            touching: false,
            idx: i,
            mesh,
            uVibe,
            note: HARP_NOTES[i],
            color: HARP_COLORS[i],
            vibe: 0,
            cooldown: 0
        })
    }

    // Expanding radial frequency shockwave rings (1 InstancedMesh draw call total!)
    const MAX_WAVES = 16
    const waveGeo = new T.TorusGeometry(1, 0.055, 8, 48)
    const waveMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const waveMesh = new T.InstancedMesh(waveGeo, waveMat, MAX_WAVES)
    waveMesh.frustumCulled = false
    const zeroDummy = new T.Object3D()
    zeroDummy.scale.set(0, 0, 0)
    zeroDummy.updateMatrix()
    const tmpColor = new T.Color()
    const waveSlots = Array.from({ length: MAX_WAVES }, (_, idx) => {
        waveMesh.setMatrixAt(idx, zeroDummy.matrix)
        waveMesh.setColorAt(idx, tmpColor.setHex(0xffffff))
        return {
            active: false,
            pos: new T.Vector3(),
            quat: new T.Quaternion(),
            color: new T.Color(),
            age: 0,
            maxAge: 1.45,
            maxScale: 42
        }
    })
    waveMesh.instanceMatrix.needsUpdate = true
    if (waveMesh.instanceColor) waveMesh.instanceColor.needsUpdate = true
    scene.add(waveMesh)
    let waveCursor = 0

    const dummy = new T.Object3D()
    const tmpWorld = new T.Vector3()
    const tmpTo = new T.Vector3()
    const harpQuat = new T.Quaternion()

    function spawnHarpWave(worldPos, colorHex, maxScale = 44, maxAge = 1.45) {
        const slot = waveSlots[waveCursor]
        waveCursor = (waveCursor + 1) % MAX_WAVES
        slot.active = true
        slot.pos.copy(worldPos)
        harpGroup.getWorldQuaternion(harpQuat)
        slot.quat.copy(harpQuat)
        slot.color.setHex(colorHex)
        slot.age = 0
        slot.maxAge = maxAge
        slot.maxScale = maxScale
    }

    function pluckString(st, { pilotPos = null, rightVec = null, isReplay = false, nowMs = performance.now() } = {}) {
        if (!isReplay && st.cooldown > 0) return
        if (!isReplay) st.cooldown = 0.45
        st.vibe = 1.0
        st.uVibe.value = 1.0

        st.mesh.getWorldPosition(tmpWorld)
        if (pilotPos && !isReplay) tmpWorld.y += T.MathUtils.clamp(pilotPos.y - tmpWorld.y, -45, 45)
        for (const adjacent of [strings[st.idx - 1], strings[st.idx + 1]]) {
            if (adjacent) adjacent.vibe = Math.max(adjacent.vibe, 0.32)
        }
        let pan = (st.idx - 3) / 3.5
        if (pilotPos && rightVec) {
            pan = T.MathUtils.clamp(tmpTo.copy(tmpWorld).sub(pilotPos).normalize().dot(rightVec), -1, 1)
        }

        const isOverdrive = overdriveU.value > 0.25
        audio.harpChord(st.note, pan, isOverdrive)
        spawnHarpWave(tmpWorld, st.color, isOverdrive ? 54 : 42, 1.45)
        if (isOverdrive) {
            spawnHarpWave(tmpWorld, 0xffe49e, 34, 1.1)
        }
        onSparks(tmpWorld, st.color, isReplay ? 10 : 16, 14, 48, 0.55)

        if (!isReplay) {
            pluckedSet.add(st.idx)
            haptics.harpPluck()
            onFlow(1, 120)
            const phraseJustReady = melody.record(st.idx, nowMs)
            if (phraseJustReady) {
                onToast('SKY MELODY CAPTURED · PRESS P OR REPLAY')
            }
            if (pluckedSet.size >= 3) onUnlock('harp_play')
        }
    }

    function update(dt, pilotPos, rightVec, nowMs) {
        // Replay active melody cleanly synchronized with the frame loop
        melody.update(dt, idx => {
            const st = strings[idx]
            if (st) pluckString(st, { pilotPos, rightVec, isReplay: true, nowMs })
        })

        for (const st of strings) {
            st.cooldown = Math.max(0, st.cooldown - dt)
            st.vibe = Math.max(0, st.vibe - dt * 1.15)
            st.uVibe.value = st.vibe
            st.mesh.getWorldPosition(tmpWorld)
            const dxz = Math.hypot(pilotPos.x - tmpWorld.x, pilotPos.z - tmpWorld.z)
            // A slow crossing counts once. Small hysteresis avoids retriggering
            // when the pilot holds a position on the edge of the string.
            const touching = dxz < (st.touching ? 8.3 : 7.2) && Math.abs(pilotPos.y - tmpWorld.y) < 46
            if (touching && !st.touching) pluckString(st, { pilotPos, rightVec, isReplay: false, nowMs })
            st.touching = touching
            const lift = st.vibe * (haptics.reducedMotion ? 3 : 8 + Math.sin(nowMs * 0.015 + st.idx) * 1.8)
            for (let side = 0; side < 2; side++) {
                dummy.position.set(st.mesh.position.x, (side ? 1 : -1) * (50 + lift), 0)
                dummy.quaternion.identity()
                dummy.scale.set(0.75, 2.25 + lift * 0.55, 0.75)
                dummy.updateMatrix()
                stops.setMatrixAt(st.idx * 2 + side, dummy.matrix)
            }
        }
        stops.instanceMatrix.needsUpdate = true

        let wavesDirty = false
        for (let i = 0; i < MAX_WAVES; i++) {
            const w = waveSlots[i]
            if (!w.active) continue
            wavesDirty = true
            w.age += dt
            const p = w.age / w.maxAge
            if (p >= 1) {
                w.active = false
                waveMesh.setMatrixAt(i, zeroDummy.matrix)
            } else {
                const ease = 1 - Math.pow(1 - p, 2.4)
                const sc = 1.8 + w.maxScale * ease
                dummy.position.copy(w.pos)
                dummy.quaternion.copy(w.quat)
                dummy.scale.set(sc, sc, Math.max(0.25, 1 - p * 0.7))
                dummy.updateMatrix()
                waveMesh.setMatrixAt(i, dummy.matrix)
                // Additive blending fades cleanly to transparent as color dims toward black
                const fade = Math.pow(1 - p, 1.55)
                tmpColor.copy(w.color).multiplyScalar(fade)
                waveMesh.setColorAt(i, tmpColor)
            }
        }
        waveMesh.visible = wavesDirty
        if (wavesDirty) {
            waveMesh.instanceMatrix.needsUpdate = true
            if (waveMesh.instanceColor) waveMesh.instanceColor.needsUpdate = true
        }
    }

    function testBoltHit(boltPos, pilotPos, rightVec, nowMs) {
        for (const st of strings) {
            st.mesh.getWorldPosition(tmpWorld)
            if (Math.hypot(boltPos.x - tmpWorld.x, boltPos.z - tmpWorld.z) < 4.8 && Math.abs(boltPos.y - tmpWorld.y) < 46) {
                pluckString(st, { pilotPos, rightVec, isReplay: false, nowMs })
                return true
            }
        }
        return false
    }

    return {
        group: harpGroup,
        strings,
        pluckString,
        testBoltHit,
        update
    }
}

// ===========================================================================
// LANDMARK 3 (WEST): SINGULARITY SLINGSHOT - "The Fold"
// ===========================================================================
export function createSingularitySystem(T, scene, {
    SINGULARITY_POS,
    overdriveU,
    obsidianMat,
    audio,
    haptics,
    onFlow,
    onUnlock,
    onShake,
    onSparks,
    onToast
}) {
    const group = new T.Group()
    group.position.copy(SINGULARITY_POS)
    scene.add(group)

    const uCharge = uniform(0.0)

    // Light-absorbing Event Horizon Shadow Sphere
    group.add(new T.Mesh(
        new T.SphereGeometry(46, 52, 36),
        new T.MeshBasicMaterial({ color: 0x020307 })
    ))

    // TSL Gravitational Lensing Photon Ring & Spacetime Warp Halo
    const lensMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const lensNode = Fn(() => {
        const vd = cameraPosition.sub(positionWorld).normalize()
        const ndotv = max(float(0.0001), dot(normalWorld.normalize(), vd))
        const rim = pow(max(float(0.0001), float(1.0).sub(ndotv)), float(2.4))
        // Razor-sharp relativistic photon sphere ring hugging the black shadow silhouette
        const photonRing = exp(abs(ndotv.sub(0.56)).mul(-24.0))
        // Azimuthal bent spacetime mirage filaments
        const ang = atan(positionLocal.y, positionLocal.x)
        const warpWave = sin(ang.mul(5.0).sub(tslTime.mul(2.4)).add(positionLocal.z.mul(0.08))).mul(0.5).add(0.5)
        const warmPhoton = vec3(1.0, 0.86, 0.56)
        const cyanWarp = vec3(0.42, 0.92, 1.0)
        const violetEdge = vec3(0.76, 0.62, 1.0)
        const rimCol = mix(warmPhoton, mix(cyanWarp, violetEdge, warpWave.mul(0.45)), rim)
        const boost = float(1.0).add(uCharge.mul(0.75)).add(overdriveU.mul(0.32))
        const col = rimCol.mul(rim.mul(1.15).add(photonRing.mul(1.9))).mul(boost)
        const alpha = clamp(rim.mul(0.88).add(photonRing.mul(0.95)), float(0.0), float(1.0))
        return vec4(col, alpha)
    })()
    lensMat.colorNode = lensNode.rgb
    lensMat.opacityNode = lensNode.a
    group.add(new T.Mesh(new T.SphereGeometry(62, 52, 36), lensMat))

    // Einstein Vertical Gravitational Mirage Halo (bends far-side accretion glow above/below the shadow)
    const einsteinMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const einsteinNode = Fn(() => {
        const r = positionLocal.xy.length()
        const norm = clamp(r.sub(50.0).div(62.0), float(0.0), float(1.0))
        const ang = atan(positionLocal.y, positionLocal.x)
        const polarWeight = pow(max(float(0.0001), abs(sin(ang))), float(1.4))
        const arc = exp(abs(norm.sub(0.24)).mul(-11.0))
        const swirl = sin(ang.mul(6.0).add(tslTime.mul(2.8)).sub(r.mul(0.18))).mul(0.5).add(0.5)
        const col = mix(vec3(1.0, 0.82, 0.48), vec3(0.48, 0.9, 1.0), norm.mul(0.75).add(uCharge.mul(0.25)))
        const alpha = arc.mul(polarWeight).mul(float(0.36).add(swirl.mul(0.34))).mul(float(1.0).add(uCharge.mul(0.65)))
        return vec4(col.mul(float(1.25).add(uCharge.mul(0.5))), clamp(alpha, float(0.0), float(0.92)))
    })()
    einsteinMat.colorNode = einsteinNode.rgb
    einsteinMat.opacityNode = einsteinNode.a
    const einsteinHalo = new T.Mesh(new T.RingGeometry(50, 112, 96, 1), einsteinMat)
    group.add(einsteinHalo)

    // Upgraded Multi-Band Differential-Shear TSL Accretion Disk
    const diskMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const diskNode = Fn(() => {
        const r = positionLocal.xy.length()
        const norm = clamp(r.sub(55.0).div(124.0), float(0.0), float(1.0))
        const ang = atan(positionLocal.y, positionLocal.x)
        const shearSpeed = float(2.8).sub(norm.mul(1.5))
        const spiral1 = sin(r.mul(0.46).sub(tslTime.mul(shearSpeed)).add(ang.mul(4.0))).mul(0.5).add(0.5)
        const spiral2 = sin(r.mul(0.92).add(tslTime.mul(shearSpeed.mul(1.3))).sub(ang.mul(7.0))).mul(0.5).add(0.5)
        const filaments = spiral1.mul(0.62).add(spiral2.mul(0.38))
        const edge = smoothstep(float(0.0), float(0.1), norm).mul(float(1.0).sub(smoothstep(float(0.66), float(1.0), norm)))
        const innerHot = vec3(2.2, 0.87, 0.34)
        const midAmber = vec3(0.95, 0.24, 0.048)
        const outerCyan = vec3(0.058, 0.14, 0.34)
        const baseCol = mix(mix(innerHot, midAmber, smoothstep(float(0.0), float(0.34), norm)), outerCyan, smoothstep(float(0.38), float(0.92), norm))
        // Fine shearing bands and a brighter approaching limb give the
        // disc direction, even in a still view from outside the gravity well.
        const streak = sin(r.mul(2.7).add(ang.mul(5)).add(spiral2.mul(4.3))).mul(0.36).add(0.64)
        const limb = cos(ang).mul(0.34).add(0.65)
        const alpha = edge.mul(filaments.mul(0.62).add(0.38)).mul(streak).mul(limb)
            .mul(float(0.86).add(uCharge.mul(0.24)))
        return vec4(baseCol.mul(float(1.05).add(uCharge.mul(0.45)).add(overdriveU.mul(0.2))), clamp(alpha, float(0.0), float(0.95)))
    })()
    diskMat.colorNode = diskNode.rgb
    diskMat.opacityNode = diskNode.a
    const accretionDisk = new T.Mesh(new T.RingGeometry(55, 179, 144, 1), diskMat)
    accretionDisk.rotation.set(1.18, -0.27, 0)
    group.add(accretionDisk)

    // Orbital Slingshot Guide Ring
    const markers = []
    const tracks = []
    for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2
        tracks.push(new T.TorusGeometry(188, 1.4, 6, 36, 1.11).rotateZ(angle))
        markers.push(new T.TorusGeometry(186.4, 0.56, 5, 24, 1.11).rotateZ(angle))
        for (let j = 0; j < 9; j++) {
            markers.push(makeBoxPart(T, j === 0 ? 14 : 4, 0.8, 0.8, 190, 0, 0)
                .rotateZ(angle + j * 0.135))
        }
    }
    const slingRing = new T.Mesh(mergeGeometries(T, tracks), obsidianMat)
    const slingGlowMat = new T.MeshBasicMaterial({ color: 0xffcf78 })
    const slingGlow = new T.Mesh(mergeGeometries(T, markers), slingGlowMat)
    const slingGroup = new T.Group()
    slingGroup.rotation.set(0.35, 0.25, 0)
    slingGroup.add(slingRing, slingGlow)
    group.add(slingGroup)

    // Swirling TSL Relativistic Polar Jets
    const jetMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending
    })
    const jetNode = Fn(() => {
        const v = uv().y
        const helix = sin(uv().x.mul(float(Math.PI * 6.0)).add(v.mul(14.0)).sub(tslTime.mul(4.5))).mul(0.5).add(0.5)
        const fade = smoothstep(float(0.0), float(0.18), v).mul(float(1.0).sub(smoothstep(float(0.42), float(1.0), v)))
        const col = mix(vec3(1.0, 0.43, 0.09), vec3(0.05, 0.41, 0.85), v)
        const thread = pow(max(helix, float(0.0001)), float(5))
        return vec4(col, fade.mul(float(0.012).add(thread.mul(0.12))).mul(float(1.0).add(uCharge.mul(1.4))))
    })()
    jetMat.colorNode = jetNode.rgb
    jetMat.opacityNode = jetNode.a
    for (const dir of [-1, 1]) {
        const jet = new T.Mesh(new T.CylinderGeometry(11.5, 4.5, 540, 24, 1, true), jetMat)
        jet.position.y = dir * 290
        if (dir < 0) jet.rotation.x = Math.PI
        group.add(jet)
    }

    const tmpToCenter = new T.Vector3()
    const tmpRadialDir = new T.Vector3()
    const tmpTangent = new T.Vector3()
    const tmpCamLocal = new T.Vector3()
    const tmpColorA = new T.Color(0xffcf78)
    const tmpColorB = new T.Color(0x7beeff)

    const WELL_RADIUS = 238
    const HORIZON_RADIUS = 62
    const SKIM_OUTER = 148

    let charge = 0
    let cooldown = 0
    let minDist = Infinity
    let prevDist = Infinity
    let sparkAcc = 0

    function update(dt, pilot, camera, kinematics, { driftActive = false, paused = false } = {}) {
        accretionDisk.rotation.z += dt * (0.08 + charge * 0.22)
        slingGroup.rotation.z += dt * (0.04 + charge * 0.14)
        // Billboard Einstein vertical lensing halo toward camera around singularity center
        tmpCamLocal.copy(camera.position).sub(SINGULARITY_POS)
        einsteinHalo.lookAt(SINGULARITY_POS.x + tmpCamLocal.x, SINGULARITY_POS.y + tmpCamLocal.y, SINGULARITY_POS.z + tmpCamLocal.z)

        cooldown = Math.max(0, cooldown - dt)
        tmpToCenter.copy(SINGULARITY_POS).sub(pilot.position)
        const dist = tmpToCenter.length()
        const inWell = dist < WELL_RADIUS

        let gravWell = 0
        let gravRadial = 0
        let tidalPull = 0

        if (!paused && inWell) {
            if (dist < 0.001) tmpRadialDir.copy(kinematics.forward)
            else tmpRadialDir.copy(tmpToCenter).divideScalar(dist)
            gravWell = T.MathUtils.clamp((WELL_RADIUS - dist) / (WELL_RADIUS - HORIZON_RADIUS), 0, 1)
            const radialSpeed = kinematics.velocity.dot(tmpRadialDir) // >0 inward, <0 outward
            gravRadial = T.MathUtils.clamp(-radialSpeed / 160, -1, 1)

            // Compute true orbital tangent vector perpendicular to radial direction
            tmpTangent.copy(kinematics.velocity).addScaledVector(tmpRadialDir, -radialSpeed)
            if (tmpTangent.lengthSq() < 4) {
                tmpTangent.copy(kinematics.forward).addScaledVector(tmpRadialDir, -kinematics.forward.dot(tmpRadialDir))
            }
            // A head-on flight has no angular momentum. Pick an orthogonal
            // escape direction instead of accelerating back into the horizon.
            if (tmpTangent.lengthSq() < 1e-4) {
                tmpTangent.set(0, 1, 0)
                if (Math.abs(tmpRadialDir.y) > 0.95) tmpTangent.set(1, 0, 0)
                tmpTangent.cross(tmpRadialDir)
            }
            tmpTangent.normalize()

            // Hard safety boundary outside the Event Horizon shadow: smoothly deflect along orbit tangent
            if (dist < HORIZON_RADIUS) {
                pilot.position.copy(SINGULARITY_POS).addScaledVector(tmpRadialDir, -HORIZON_RADIUS)
                const exitSpeed = Math.max(125, kinematics.velocity.length())
                kinematics.velocity.copy(tmpTangent).multiplyScalar(exitSpeed)
            } else {
                // Genuine curved orbital pull + conservation-of-angular-momentum tangential acceleration
                const pullAccel = Math.pow(gravWell, 1.35) * 62
                const tangentialAccel = Math.pow(gravWell, 1.1) * (driftActive ? 78 : 48)
                kinematics.velocity.addScaledVector(tmpRadialDir, pullAccel * dt)
                kinematics.velocity.addScaledVector(tmpTangent, tangentialAccel * dt)
                kinematics.speed = Math.max(kinematics.speed, kinematics.velocity.length())
            }

            if (dist < minDist) minDist = dist

            // Build Slingshot Overdrive charge inside the tight skim shell (62m - 148m)
            if (cooldown <= 0 && dist < SKIM_OUTER) {
                const skimTight = T.MathUtils.clamp((SKIM_OUTER - dist) / (SKIM_OUTER - 66), 0.2, 1.0)
                const chargeRate = (0.58 + skimTight * 0.92) * (driftActive ? 1.55 : 1.0)
                charge = Math.min(1, charge + dt * chargeRate)
                tidalPull = gravWell * (0.45 + charge * 0.65)

                // Golden-cyan plasma shear sparks streaming off the ship inside periapsis
                sparkAcc += dt * (12 + charge * 26)
                if (sparkAcc >= 1) {
                    const n = Math.floor(sparkAcc)
                    sparkAcc -= n
                    onSparks(pilot.position, charge > 0.65 ? 0x7beeff : 0xffd578, Math.min(4, n), 12, 42, 0.32)
                }

                // Trigger Slingshot Overdrive burst at periapsis escape or full charge tangent exit!
                const movingOutward = dist > prevDist + 0.12 || radialSpeed < -12
                const noseOutward = kinematics.forward.dot(tmpRadialDir) < 0.24
                const readyPeriapsis = minDist < 138 && charge >= 0.38 && movingOutward
                const readyFullCharge = charge >= 0.92 && noseOutward
                if (readyPeriapsis || readyFullCharge) {
                    const exitSpeed = Math.round(340 + charge * 25) // 340 - 365 m/s!
                    // Blend orbital tangent slightly outward for a clean exhilarating escape vector
                    tmpTangent.addScaledVector(tmpRadialDir, -0.22).normalize()
                    kinematics.launchSlingshot(tmpTangent, exitSpeed, pilot)
                    cooldown = 4.8
                    const burstCharge = charge
                    charge = 0
                    minDist = Infinity

                    onFlow(2, 350, false)
                    onUnlock('slingshot')
                    audio.slingshotBurst(0.9 + burstCharge * 0.3)
                    haptics.slingshot()
                    onShake(1.35, 2.5)
                    onSparks(pilot.position, 0xffe49e, 24, 28, 95, 0.62)
                    onSparks(pilot.position, 0x7beeff, 18, 22, 82, 0.58)
                    onToast(`SLINGSHOT OVERDRIVE · ${exitSpeed} M/S`)
                }
            } else {
                charge = Math.max(0, charge - dt * 0.42)
                tidalPull = gravWell * 0.35
            }
        } else {
            charge = Math.max(0, charge - dt * 0.65)
            minDist = Infinity
        }

        prevDist = dist
        uCharge.value = T.MathUtils.damp(uCharge.value, charge, 5.5, dt)
        slingGlowMat.color.copy(tmpColorA).lerp(tmpColorB, uCharge.value)

        return {
            inWell,
            dist,
            gravWell,
            gravRadial,
            charge,
            tidalPull,
            cooldown
        }
    }

    return {
        group,
        update,
        getCharge: () => charge
    }
}

// ===========================================================================
// LANDMARK 4 (DEEP NORTH): PRISM OBSERVATORY & RESONANCE OVERDRIVE ("The Awakening")
// ===========================================================================
const SPECTRAL_HEX = [0xff7a6b, 0xffc864, 0xc7da58, 0x6bf2b2, 0x69e2ff, 0xc29eff]

export function createPrismSystem(T, scene, {
    PRISM_POS,
    landmarkTargets,
    overdriveU,
    obsidianMat,
    audio,
    haptics,
    onFlow,
    onUnlock,
    onExplosion,
    onToast,
    onOverdriveStart,
    onOverdriveEnd
}) {
    const prismGroup = new T.Group()
    prismGroup.position.copy(PRISM_POS)
    scene.add(prismGroup)

    const uAlignRatio = uniform(0.0)

    // TSL Iridescent / Refractive Fresnel Central Prism Crystal
    const crystalMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide
    })
    const crystalNode = Fn(() => {
        const vd = cameraPosition.sub(positionWorld).normalize()
        const nrm = normalWorld.normalize()
        const ndotv = max(float(0.0001), abs(dot(nrm, vd)))
        const fresnel = pow(max(float(0.0001), float(1.0).sub(ndotv)), float(2.1))
        const phase = ndotv.mul(5.2).add(positionLocal.y.mul(0.08)).sub(tslTime.mul(0.85))
        // Cosine chromatic spectral dispersion across crystal facets
        const specR = cos(phase).mul(0.42).add(0.58)
        const specG = cos(phase.add(2.094)).mul(0.42).add(0.58)
        const specB = cos(phase.add(4.188)).mul(0.42).add(0.58)
        const spectrum = vec3(specR, specG, specB)
        const coolGlass = vec3(0.32, 0.78, 0.94)
        const goldWake = vec3(1.0, 0.88, 0.58)
        const col = mix(coolGlass, spectrum, float(0.42).add(uAlignRatio.mul(0.58)))
        const radiant = mix(col, goldWake, overdriveU.mul(0.38).mul(fresnel))
        const alpha = clamp(float(0.46).add(fresnel.mul(0.48)).add(overdriveU.mul(0.12)), float(0.0), float(0.95))
        return vec4(radiant.mul(float(0.95).add(fresnel.mul(0.85)).add(overdriveU.mul(0.45))), alpha)
    })()
    crystalMat.colorNode = crystalNode.rgb
    crystalMat.opacityNode = crystalNode.a

    const prismCrystal = new T.Mesh(new T.OctahedronGeometry(24, 0), crystalMat)
    const prismCageMat = new T.MeshBasicMaterial({ color: 0xe6a868, wireframe: true, transparent: true, opacity: 0.48 })
    const prismCage = new T.Mesh(new T.OctahedronGeometry(28.5, 0), prismCageMat)
    prismGroup.add(prismCrystal, prismCage)

    const prismSkyBeam = new T.Mesh(
        new T.CylinderGeometry(2.6, 2.6, 1450, 14, 1, true),
        new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending })
    )
    prismSkyBeam.rotation.x = Math.PI / 2
    prismSkyBeam.position.z = 725
    prismGroup.add(prismSkyBeam)

    // Multi-hue Spectral Dispersion Sub-Beams fanning out to other landmarks (1 InstancedMesh draw call!)
    const beamGeo = new T.CylinderGeometry(0.95, 1.8, 1, 8, 1, true)
    const beamMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const dispersionCount = Math.min(6, landmarkTargets.length)
    const dispersionMesh = new T.InstancedMesh(beamGeo, beamMat, dispersionCount)
    dispersionMesh.frustumCulled = false
    const zeroDummy = new T.Object3D()
    zeroDummy.scale.set(0, 0, 0)
    zeroDummy.updateMatrix()
    const beamDummy = new T.Object3D()
    const upAxis = new T.Vector3(0, 1, 0)
    const tmpDir = new T.Vector3()
    const tmpQuat = new T.Quaternion()
    const tmpColor = new T.Color()

    const dispersionBeams = []
    for (let i = 0; i < dispersionCount; i++) {
        const targetPos = landmarkTargets[i]
        const len = tmpDir.copy(targetPos).sub(PRISM_POS).length()
        beamDummy.position.copy(PRISM_POS).addScaledVector(tmpDir, 0.5)
        tmpQuat.setFromUnitVectors(upAxis, tmpDir.clone().divideScalar(Math.max(1, len)))
        beamDummy.quaternion.copy(tmpQuat)
        beamDummy.scale.set(1, len, 1)
        beamDummy.updateMatrix()
        dispersionBeams.push({
            matrix: beamDummy.matrix.clone(),
            baseColor: new T.Color(SPECTRAL_HEX[i % SPECTRAL_HEX.length]),
            unlockAt: i < 2 ? 1 : i < 4 ? 2 : 3
        })
        dispersionMesh.setMatrixAt(i, zeroDummy.matrix)
        dispersionMesh.setColorAt(i, dispersionBeams[i].baseColor)
    }
    dispersionMesh.instanceMatrix.needsUpdate = true
    if (dispersionMesh.instanceColor) dispersionMesh.instanceColor.needsUpdate = true
    scene.add(dispersionMesh)

    // Each pair of colours belongs to one mirror. The vanes stand upright
    // and extend when that mirror is aligned.
    const vaneGeometry = new T.OctahedronGeometry(1)
    vaneGeometry.scale(2.7, 15, 2.7)
    const vanes = new T.InstancedMesh(vaneGeometry,
        new T.MeshStandardMaterial({ metalness: 0.25, roughness: 0.21 }), 18)
    const vaneCarrier = new T.Object3D()
    const vaneColor = new T.Color()
    vanes.boundingSphere = new T.Sphere(new T.Vector3(), 68)
    prismGroup.add(vanes)
    const brassRails = []
    for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
            const a = i * 2 * Math.PI / 3
            brassRails.push(new T.TorusGeometry(33, 0.66, 6, 32, 1.74)
                .rotateZ(a).rotateX(Math.PI / 2).translate(0, sign * 19, 0))
            brassRails.push(new T.ConeGeometry(2.5, 9, 5)
                .rotateX(sign === 1 ? 0 : Math.PI).translate(33, sign * 23, 0).rotateY(-a))
        }
    }
    const rails = new T.Mesh(mergeGeometries(T, brassRails),
        new T.MeshStandardMaterial({ color: 0xdeaf72, emissive: 0x492405, metalness: 0.62, roughness: 0.31 }))
    prismGroup.add(rails)

    // 3 Orbiting Refractive Mirror Satellites
    const mirrorSats = []
    const satCoreGeo = mergeGeometries(T, [
        new T.OctahedronGeometry(4.5, 0),
        new T.TorusGeometry(7.9, 0.62, 6, 8)
    ])
    const satRingGeo = new T.TorusGeometry(6.8, 0.35, 8, 32)
    const satBeamGeo = new T.CylinderGeometry(0.5, 0.5, 68, 8, 1, true)
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2
        const satGroup = new T.Group()
        const ringMat = new T.MeshBasicMaterial({ color: 0xffb35c })
        const beamMatSat = new T.MeshBasicMaterial({
            color: SPECTRAL_HEX[i * 2],
            transparent: true,
            opacity: 0.0,
            depthWrite: false,
            blending: T.AdditiveBlending
        })
        satGroup.add(new T.Mesh(satCoreGeo, obsidianMat))
        satGroup.add(new T.Mesh(satRingGeo, ringMat))
        const beam = new T.Mesh(satBeamGeo, beamMatSat)
        beam.rotation.x = Math.PI / 2
        beam.position.z = 34
        satGroup.add(beam)
        scene.add(satGroup)
        mirrorSats.push({ id: `mirror-${i}`, idx: i, angle: a, lock: 0, group: satGroup, mat: ringMat, beam, aligned: false })
    }

    const OVERDRIVE_DURATION = 60.0
    let alignedMirrors = 0
    let overdriveRemaining = 0

    function refreshDispersionBeams(time) {
        const pulse = 0.85 + 0.25 * Math.sin(time * 4.2)
        for (let i = 0; i < dispersionBeams.length; i++) {
            const b = dispersionBeams[i]
            if (alignedMirrors >= b.unlockAt) {
                dispersionMesh.setMatrixAt(i, b.matrix)
                const mult = overdriveRemaining > 0 ? 1.15 * pulse : 0.72
                tmpColor.copy(b.baseColor).multiplyScalar(mult)
                dispersionMesh.setColorAt(i, tmpColor)
            } else {
                dispersionMesh.setMatrixAt(i, zeroDummy.matrix)
            }
        }
        dispersionMesh.instanceMatrix.needsUpdate = true
        if (dispersionMesh.instanceColor) dispersionMesh.instanceColor.needsUpdate = true
    }

    function alignMirror(sat) {
        if (sat.aligned) return
        sat.aligned = true
        sat.mat.color.setHex(0x8be8ff)
        sat.beam.material.opacity = 0.72
        alignedMirrors++
        uAlignRatio.value = alignedMirrors / 3
        onFlow(1, 250)
        audio.chime(440 + alignedMirrors * 130, 1.2, 0.16)
        haptics.slipstream()
        onExplosion(sat.group.position.clone(), { color: 0x8be8ff, radius: 18, count: 22, impulse: 16, intensity: 0.65 })
        refreshDispersionBeams(0)

        if (alignedMirrors >= 3) {
            overdriveRemaining = OVERDRIVE_DURATION
            prismSkyBeam.material.opacity = 0.48
            prismSkyBeam.material.color.setHex(0xffe49e)
            for (const m of mirrorSats) m.mat.color.setHex(0xffe082)
            onUnlock('prism_align')
            audio.overdriveAwaken()
            haptics.overdrive()
            onExplosion(PRISM_POS.clone(), { color: 0xffe49e, radius: 42, count: 36, impulse: 30, intensity: 1.1 })
            onToast('RESONANCE OVERDRIVE · 60S SECTOR AWAKENING · 2X FLOW')
            if (onOverdriveStart) onOverdriveStart()
        } else {
            onToast(`MIRROR ALIGNED · ${alignedMirrors} / 3 · DISPERSION ACTIVE`)
        }
    }

    function resetMirrors() {
        alignedMirrors = 0
        uAlignRatio.value = 0
        prismSkyBeam.material.opacity = 0.0
        prismSkyBeam.material.color.setHex(0x8be8ff)
        for (const sat of mirrorSats) {
            sat.aligned = false
            sat.mat.color.setHex(0xffb35c)
            sat.beam.material.opacity = 0.0
        }
        refreshDispersionBeams(0)
    }

    function update(dt, time, pilotPos) {
        const spinMult = overdriveRemaining > 0 ? 2.4 : 1.0
        prismCrystal.rotation.y += dt * 0.36 * spinMult
        prismCrystal.rotation.x = Math.sin(time * 0.5) * 0.14
        prismCage.rotation.y -= dt * 0.24 * spinMult
        prismCageMat.color.setHex(overdriveRemaining > 0 ? 0xffe082 : 0xe6a868)

        if (!haptics.reducedMotion) rails.rotation.y += dt * 0.18 * spinMult
        vanes.rotation.y = rails.rotation.y
        for (const sat of mirrorSats) {
            sat.lock = T.MathUtils.damp(sat.lock, sat.aligned ? 1 : 0, 5, dt)
            for (let j = 0; j < 6; j++) {
                const i = sat.idx * 6 + j
                const a = i * Math.PI / 9
                const fan = Math.sin(a * 3 + (haptics.reducedMotion ? 0 : time * 1.6)) * (1 - sat.lock)
                const radius = 33 + 8 * sat.lock
                vaneCarrier.position.set(radius * Math.cos(a), 8 * fan, radius * Math.sin(a))
                vaneCarrier.rotation.set(0, -a, fan * 0.48, 'YXZ')
                vaneCarrier.scale.set(1, 0.7 + sat.lock, 1)
                vaneCarrier.updateMatrix()
                vanes.setMatrixAt(i, vaneCarrier.matrix)
                vaneColor.setHex(SPECTRAL_HEX[sat.idx * 2 + j % 2]).multiplyScalar(0.53 + 1.65 * sat.lock)
                vanes.setColorAt(i, vaneColor)
            }
            sat.angle += dt * (overdriveRemaining > 0 ? 0.52 : 0.28)
            sat.group.position.set(
                PRISM_POS.x + Math.cos(sat.angle) * 68,
                PRISM_POS.y + Math.sin(sat.angle * 2) * 18,
                PRISM_POS.z + Math.sin(sat.angle) * 68
            )
            sat.group.lookAt(PRISM_POS)
            sat.beam.visible = sat.aligned
            sat.beam.scale.y = sat.group.position.distanceTo(PRISM_POS) / 68
            sat.beam.position.z = 34 * sat.beam.scale.y
            if (!sat.aligned && sat.group.position.distanceTo(pilotPos) < 13) alignMirror(sat)
        }

        vanes.instanceMatrix.needsUpdate = true
        vanes.instanceColor.needsUpdate = true
        dispersionMesh.visible = alignedMirrors > 0
        prismSkyBeam.visible = overdriveRemaining > 0
        if (overdriveRemaining > 0) {
            overdriveRemaining = Math.max(0, overdriveRemaining - dt)
            overdriveU.value = T.MathUtils.damp(overdriveU.value, 1.0, 2.2, dt)
            prismSkyBeam.material.opacity = 0.38 + 0.14 * Math.sin(time * 5.0)
            refreshDispersionBeams(time)
            if (overdriveRemaining <= 0) {
                resetMirrors()
                onToast('RESONANCE OVERDRIVE COMPLETE · PRISM MIRRORS RESET')
                if (onOverdriveEnd) onOverdriveEnd()
            }
        } else {
            if (overdriveU.value > 0.001) {
                overdriveU.value = T.MathUtils.damp(overdriveU.value, 0.0, 1.8, dt)
            } else {
                overdriveU.value = 0
            }
        }
    }

    return {
        group: prismGroup,
        mirrorSats,
        alignMirror,
        update,
        isOverdrive: () => overdriveRemaining > 0,
        getOverdriveRemaining: () => overdriveRemaining,
        getAlignedCount: () => alignedMirrors
    }
}
