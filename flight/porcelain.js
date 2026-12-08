// First Radical Tier-2 Visual Region Commission: THE PORCELAIN EXPANSE
// Warm Bone (#F1EEE7) / Ink (#11110F) / Stone (#96958C) / Signal (#C7DA58) architectural gallery world.
// Designed for WebGPU + WebGL2 TSL parity with <= 12 world draw calls (~34 total including player vessel)
// and zero idle draw calls while in Meridian Frontier (porcelainWorldGroup.visible = false).
import {
    Fn,
    abs,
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
    vec3,
    vec4
} from 'three/tsl'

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

// ===========================================================================
// MERIDIAN FRONTIER THRESHOLD ARCH (3 draw calls inside meridianWorldGroup)
// Unmistakable Ivory Aperture Gateway beckoning into The Porcelain Expanse
// ===========================================================================
export function createThresholdArch(T, parent, { pos, lookAt, brassMat }) {
    const group = new T.Group()
    group.position.copy(pos)
    if (lookAt) group.lookAt(lookAt)
    parent.add(group)

    // 1. Merged Matte Bone-Porcelain Monumental Aperture Gateway (1 draw call)
    const boneMat = new T.MeshStandardMaterial({
        color: 0xf1eee7,
        emissive: 0x302b22,
        emissiveIntensity: 0.34,
        roughness: 0.34,
        metalness: 0.1
    })
    const archParts = []
    for (const side of [-1, 1]) {
        const pier = new T.BoxGeometry(4.8, 44, 5.6)
        pier.translate(side * 16.5, 0, 0)
        archParts.push(pier)

        const innerStep = new T.BoxGeometry(1.6, 38, 6.8)
        innerStep.translate(side * 13.6, 0, 0)
        archParts.push(innerStep)

        const flute = new T.CylinderGeometry(1.1, 1.35, 46, 10)
        flute.translate(side * 19.2, 0, 0)
        archParts.push(flute)
    }
    const lintelTop = new T.BoxGeometry(40, 4.6, 6.4)
    lintelTop.translate(0, 22.8, 0)
    archParts.push(lintelTop)
    const lintelBot = new T.BoxGeometry(36, 3.2, 6.0)
    lintelBot.translate(0, -21.8, 0)
    archParts.push(lintelBot)
    const crownArc = new T.TorusGeometry(16.5, 1.35, 10, 36, Math.PI)
    crownArc.translate(0, 14.5, 0)
    archParts.push(crownArc)
    group.add(new T.Mesh(mergeGeometries(T, archParts), boneMat))

    // 2. Merged Champagne-Brass Aperture Inlay & Crown Plumb (1 draw call)
    const trimParts = []
    for (const side of [-1, 1]) {
        const slit = new T.BoxGeometry(0.45, 36, 7.1)
        slit.translate(side * 12.6, 0, 0)
        trimParts.push(slit)
    }
    const crestRing = new T.TorusGeometry(4.2, 0.24, 8, 32)
    crestRing.translate(0, 28.5, 0)
    trimParts.push(crestRing)
    const plumb = new T.OctahedronGeometry(1.25, 0)
    plumb.scale(0.7, 2.2, 0.7)
    plumb.translate(0, -27.5, 0)
    trimParts.push(plumb)
    group.add(new T.Mesh(mergeGeometries(T, trimParts), brassMat))

    // 3. TSL Sunlit Bone-Porcelain Portal Membrane (1 draw call)
    const veilMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false
    })
    const veilNode = Fn(() => {
        const p = positionLocal.xy
        const nx = p.x.div(12.2)
        const ny = p.y.div(19.5)
        const r = max(float(0.0001), nx.mul(nx).add(ny.mul(ny))).sqrt()
        const ripple = sin(r.mul(10.0).sub(tslTime.mul(2.4))).mul(0.5).add(0.5)
        const strata = sin(p.y.mul(0.55).add(tslTime.mul(0.9))).mul(0.5).add(0.5)
        const bone = vec3(0.955, 0.941, 0.908)
        const champ = vec3(0.89, 0.81, 0.64)
        const sig = vec3(0.78, 0.855, 0.345)
        const col = mix(mix(bone, champ, ripple.mul(0.32)), sig, pow(max(float(0.0001), strata), float(4.0)).mul(0.28))
        const edge = float(1.0).sub(smoothstep(float(0.68), float(1.02), r))
        const rimGlow = smoothstep(float(0.55), float(0.92), r).mul(float(1.0).sub(smoothstep(float(0.92), float(1.06), r)))
        const alpha = clamp(edge.mul(0.72).add(rimGlow.mul(0.65)), float(0.0), float(0.92))
        return vec4(col, alpha)
    })()
    veilMat.colorNode = veilNode.rgb
    veilMat.opacityNode = veilNode.a
    const veil = new T.Mesh(new T.PlaneGeometry(24.5, 39.5, 1, 1), veilMat)
    group.add(veil)

    return {
        group,
        pos: pos.clone(),
        update(dt, time) {
            veil.position.z = Math.sin(time * 1.4) * 0.25
        }
    }
}

// ===========================================================================
// THE PORCELAIN EXPANSE - Complete Tier-2 Commission World
// Total world draw calls: 12 (TSL Sky + 4 Megastructure InstancedMeshes +
// 2 Pendulum InstancedMeshes + 3 Resonance Arch InstancedMeshes + 2 Return Portal)
// ===========================================================================
export function createPorcelainExpanse(T, parent, {
    isMobile = false,
    physics = null,
    audio,
    haptics,
    onSparks,
    onToast,
    onArchAwaken,
    onExpanseAwakened
}) {
    const uPorcelainAwaken = uniform(0.0)
    let awakenTarget = 0.0
    let awakenCurrent = 0.0
    let fullyAwakened = false

    let seed = 40819
    function rand() {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
    }

    // -----------------------------------------------------------------------
    // 1. TSL Warm Ivory Gallery Sky Dome (1 draw call; follows pilot)
    // -----------------------------------------------------------------------
    const skyGroup = new T.Group()
    parent.add(skyGroup)

    const skyMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false })
    skyMat.colorNode = Fn(() => {
        const d = positionLocal.normalize()
        const t = tslTime.mul(0.014)
        const h = clamp(d.y.mul(0.5).add(0.5), float(0.0), float(1.0))

        // Bone #F1EEE7 horizon, soft alabaster #DED8CA mid-sky, pale stone-champagne zenith
        const lowerFloor = vec3(0.845, 0.822, 0.772)
        const boneHorizon = vec3(0.952, 0.941, 0.912)
        const alabasterMid = vec3(0.878, 0.855, 0.802)
        const champagneZenith = vec3(0.795, 0.774, 0.728)

        const horizonBand = exp(abs(d.y.sub(0.02)).mul(-4.2))
        const baseSky = mix(mix(lowerFloor, alabasterMid, smoothstep(float(0.28), float(0.62), h)), champagneZenith, smoothstep(float(0.62), float(0.98), h))
        const withHorizon = mix(baseSky, boneHorizon, horizonBand.mul(0.88))

        // Soft drifting mineral dust strata across the sunlit dome
        const strataA = sin(d.y.mul(22.0).add(sin(d.x.mul(3.5).add(t)).mul(1.2))).mul(0.5).add(0.5)
        const strataB = cos(d.z.mul(5.2).sub(d.x.mul(4.1)).add(t.mul(1.6))).mul(0.5).add(0.5)
        const strataGlow = strataA.mul(strataB).mul(exp(abs(d.y.sub(0.18)).mul(-3.2)))

        // Warm architectural studio sun glow
        const sunDir = vec3(0.54, 0.62, 0.56).normalize()
        const sunHalo = pow(max(float(0.0001), dot(d, sunDir)), float(14.0))

        // Awakened gold-and-Signal (#C7DA58) atmospheric filigree ribbons
        const ribbon = exp(abs(d.y.sub(0.28).add(sin(d.x.mul(4.0).add(t.mul(2.5))).mul(0.08))).mul(-16.0))
        const awakenTint = mix(vec3(0.94, 0.84, 0.52), vec3(0.78, 0.855, 0.345), strataB)

        return withHorizon
            .add(vec3(0.04, 0.036, 0.026).mul(strataGlow))
            .add(vec3(0.09, 0.075, 0.042).mul(sunHalo))
            .add(awakenTint.mul(ribbon.mul(uPorcelainAwaken).mul(0.32)))
    })()
    skyGroup.add(new T.Mesh(new T.SphereGeometry(14000, 40, 28), skyMat))

    // -----------------------------------------------------------------------
    // Shared TSL Matte Bone-Porcelain Ceramic Material (Stone veining + Fresnel + Awaken Filigree)
    // -----------------------------------------------------------------------
    const ceramicMat = new T.MeshStandardNodeMaterial({
        roughness: 0.42,
        metalness: 0.08
    })
    ceramicMat.colorNode = Fn(() => {
        const wp = positionWorld
        const vd = cameraPosition.sub(wp).normalize()
        const ndotv = max(float(0.0001), dot(normalWorld.normalize(), vd))
        const fresnel = pow(max(float(0.0001), float(1.0).sub(ndotv)), float(2.6))

        // Delicate world-space Stone (#96958C) porcelain micro-veining
        const v1 = sin(wp.x.mul(0.045).add(wp.y.mul(0.018)).add(sin(wp.z.mul(0.038)).mul(1.8))).mul(0.5).add(0.5)
        const v2 = cos(wp.z.mul(0.062).sub(wp.y.mul(0.024))).mul(0.5).add(0.5)
        const vein = pow(max(float(0.0001), float(1.0).sub(abs(v1.sub(0.5)).mul(2.0))), float(7.0))

        const bone = vec3(0.945, 0.933, 0.904)
        const warmCream = vec3(0.905, 0.888, 0.848)
        const stoneVein = vec3(0.64, 0.63, 0.585)
        const base = mix(warmCream, bone, v2.mul(0.55).add(0.35))
        const veined = mix(base, stoneVein, vein.mul(0.24))

        // Soft warm Fresnel porcelain sheen
        return mix(veined, vec3(0.99, 0.98, 0.95), fresnel.mul(0.32))
    })()
    ceramicMat.emissiveNode = Fn(() => {
        const wp = positionWorld
        // Architectural filigree veins along vertical flutes & horizontal seams wake up with uPorcelainAwaken
        const fluteWave = sin(wp.y.mul(0.11).sub(tslTime.mul(1.35)).add(wp.x.mul(0.03))).mul(0.5).add(0.5)
        const fineLine = pow(max(float(0.0001), float(1.0).sub(abs(sin(wp.y.mul(0.16).add(wp.z.mul(0.02)))).mul(1.0))), float(10.0))
        const sigCol = vec3(0.78, 0.855, 0.345) // Signal #C7DA58
        const goldCol = vec3(0.96, 0.8, 0.44)   // Champagne Gold
        const filigree = mix(goldCol, sigCol, fluteWave)
        return filigree.mul(fineLine).mul(uPorcelainAwaken).mul(1.28)
    })()

    const inkObsidianMat = new T.MeshStandardMaterial({
        color: 0x11110f,
        metalness: 0.45,
        roughness: 0.38
    })
    const champagneBrassMat = new T.MeshStandardMaterial({
        color: 0xe6b873,
        emissive: 0x5c3e18,
        emissiveIntensity: 0.36,
        metalness: 0.84,
        roughness: 0.22
    })

    const dummy = new T.Object3D()

    // -----------------------------------------------------------------------
    // 2. Colossal Fluted Ivory Monolith Colonnades (1 InstancedMesh draw call)
    // -----------------------------------------------------------------------
    const colParts = []
    colParts.push(new T.CylinderGeometry(5.8, 7.2, 160, 12))
    const capTop = new T.BoxGeometry(16, 6, 16)
    capTop.translate(0, 82, 0)
    colParts.push(capTop)
    const capMid = new T.CylinderGeometry(8.4, 8.4, 4, 12)
    capMid.translate(0, 22, 0)
    colParts.push(capMid)
    for (let f = 0; f < 4; f++) {
        const a = (f / 4) * Math.PI * 2
        const rib = new T.BoxGeometry(1.4, 154, 1.9)
        rib.translate(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5)
        rib.rotateY(-a)
        colParts.push(rib)
    }
    const colonnadeGeo = mergeGeometries(T, colParts)

    const COLONNADE_COUNT = isMobile ? 22 : 30
    const colonnadeMesh = new T.InstancedMesh(colonnadeGeo, ceramicMat, COLONNADE_COUNT)
    const colonnadeCoords = [
        // Grand foreground sanctuary avenue flanking arrival sightline (clear central axis toward Arch I)
        [-88, -20, -140, 1.35, 1.55], [88, -16, -140, 1.35, 1.55],
        [-115, 6, -310, 1.5, 1.9], [115, 12, -310, 1.5, 1.9],
        [-155, 22, -510, 1.75, 2.2], [165, 18, -480, 1.65, 2.1],
        [-84, -35, -720, 1.85, 2.4], [110, -25, -760, 1.8, 2.3],
        // Distant monumental horizon colonnade arrays
        [-340, 15, -240, 2.1, 2.5], [340, 25, -260, 2.1, 2.5],
        [-420, -10, -560, 2.4, 2.8], [410, 40, -580, 2.3, 2.7],
        [-290, 45, -860, 2.5, 2.9], [280, 30, -890, 2.5, 2.9],
        [0, 60, -980, 2.8, 3.2], [-480, 65, -40, 2.0, 2.4],
        [460, -20, -60, 2.0, 2.4], [-260, -30, 180, 1.7, 2.1],
        [270, -24, 190, 1.7, 2.1], [-180, 95, -360, 1.4, 1.6],
        [240, 90, -220, 1.4, 1.6], [-108, -72, -415, 1.85, 1.4]
    ]
    for (let i = 0; i < COLONNADE_COUNT; i++) {
        const preset = colonnadeCoords[i]
        if (preset) {
            dummy.position.set(preset[0], preset[1], preset[2])
            dummy.rotation.set(0, (i * 0.45) % Math.PI, (i % 5 === 0 ? 0.04 : 0))
            dummy.scale.set(preset[3], preset[4], preset[3])
        } else {
            const ang = rand() * Math.PI * 2
            const r = 460 + rand() * 520
            let px = Math.cos(ang) * r
            const py = (rand() - 0.5) * 180
            const pz = -360 + Math.sin(ang) * r
            if (Math.abs(px) < 150 && pz > -300 && pz < 180) {
                px = (px >= 0 ? 1 : -1) * (220 + rand() * 140)
            }
            dummy.position.set(px, py, pz)
            dummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.06)
            const s = 1.8 + rand() * 1.4
            dummy.scale.set(s, s * (1.2 + rand() * 0.6), s)
        }
        dummy.updateMatrix()
        colonnadeMesh.setMatrixAt(i, dummy.matrix)
    }
    colonnadeMesh.instanceMatrix.needsUpdate = true
    parent.add(colonnadeMesh)

    // -----------------------------------------------------------------------
    // 3. Sweeping Cantilevered Ceramic Arches & Vault Ribs (1 InstancedMesh draw call)
    // -----------------------------------------------------------------------
    const vaultParts = []
    vaultParts.push(new T.TorusGeometry(68, 4.6, 10, 42, Math.PI))
    const cantL = new T.BoxGeometry(28, 7.5, 11)
    cantL.translate(-68, -4, 0)
    vaultParts.push(cantL)
    const cantR = new T.BoxGeometry(28, 7.5, 11)
    cantR.translate(68, -4, 0)
    vaultParts.push(cantR)
    const spineBeam = new T.BoxGeometry(92, 3.2, 5.2)
    spineBeam.translate(0, 68.5, 0)
    vaultParts.push(spineBeam)
    const vaultGeo = mergeGeometries(T, vaultParts)

    const VAULT_DEFS = [
        { pos: new T.Vector3(0, -14, -120), rot: [0, 0, 0.04], sc: 1.45 },
        { pos: new T.Vector3(24, 10, -310), rot: [0.06, -0.28, -0.05], sc: 1.72 },
        { pos: new T.Vector3(-42, 38, -510), rot: [-0.04, 0.34, 0.06], sc: 1.95 },
        { pos: new T.Vector3(195, 22, -390), rot: [0.05, 0.92, -0.08], sc: 1.55 },
        { pos: new T.Vector3(-210, 48, -560), rot: [-0.06, -0.82, 0.06], sc: 1.65 },
        { pos: new T.Vector3(0, 62, -780), rot: [0.04, 0.08, -0.04], sc: 2.35 },
        { pos: new T.Vector3(-310, 12, -180), rot: [0, 0.72, 0.14], sc: 1.8 },
        { pos: new T.Vector3(320, 26, -160), rot: [0, -0.68, -0.12], sc: 1.8 },
        { pos: new T.Vector3(140, 88, -680), rot: [0.12, -0.45, 0.08], sc: 2.1 },
        { pos: new T.Vector3(-140, -68, -320), rot: [Math.PI, 0.25, 0.08], sc: 1.85 },
        { pos: new T.Vector3(160, -82, -520), rot: [Math.PI, -0.35, -0.06], sc: 1.95 },
        { pos: new T.Vector3(0, 4, 210), rot: [0, Math.PI, 0], sc: 1.4 }
    ]
    const vaultMesh = new T.InstancedMesh(vaultGeo, ceramicMat, VAULT_DEFS.length)
    VAULT_DEFS.forEach((v, i) => {
        dummy.position.copy(v.pos)
        dummy.rotation.set(v.rot[0], v.rot[1], v.rot[2])
        dummy.scale.setScalar(v.sc)
        dummy.updateMatrix()
        vaultMesh.setMatrixAt(i, dummy.matrix)
    })
    vaultMesh.instanceMatrix.needsUpdate = true
    parent.add(vaultMesh)

    // -----------------------------------------------------------------------
    // 4. Tilted Monumental Porcelain Rings (1 InstancedMesh draw call)
    // -----------------------------------------------------------------------
    const RING_DEFS = [
        { pos: new T.Vector3(0, 28, -360), rot: [0.68, 0.24, 0.18], sc: 1.85, spin: 0.012 },
        { pos: new T.Vector3(240, 56, -450), rot: [1.18, -0.42, 0.32], sc: 1.35, spin: -0.015 },
        { pos: new T.Vector3(-210, 88, -600), rot: [0.85, 0.56, -0.25], sc: 1.48, spin: 0.014 },
        { pos: new T.Vector3(0, 120, -820), rot: [1.32, 0.08, 0.12], sc: 2.65, spin: -0.008 },
        { pos: new T.Vector3(-360, 42, -320), rot: [0.92, -0.78, 0.2], sc: 2.1, spin: 0.01 },
        { pos: new T.Vector3(360, -24, -260), rot: [1.08, 0.68, -0.18], sc: 1.95, spin: -0.011 },
        { pos: new T.Vector3(0, -120, -280), rot: [Math.PI / 2.08, 0.06, 0.04], sc: 2.4, spin: 0.007 }
    ]
    const giantRingMesh = new T.InstancedMesh(new T.TorusGeometry(62, 2.6, 10, 56), ceramicMat, RING_DEFS.length)
    parent.add(giantRingMesh)

    // -----------------------------------------------------------------------
    // 5. Suspended Matte-Obsidian & Champagne-Brass Plumb Pendulums (2 InstancedMesh draws)
    // -----------------------------------------------------------------------
    const plumbShaftParts = []
    const rod = new T.CylinderGeometry(0.32, 0.32, 130, 8)
    rod.translate(0, -65, 0)
    plumbShaftParts.push(rod)
    const bob = new T.OctahedronGeometry(5.4, 0)
    bob.scale(0.65, 2.45, 0.65)
    bob.translate(0, -132, 0)
    plumbShaftParts.push(bob)
    const plumbObsGeo = mergeGeometries(T, plumbShaftParts)

    const plumbBrassParts = []
    const bRing = new T.TorusGeometry(7.2, 0.36, 8, 28)
    bRing.rotateX(Math.PI / 2)
    bRing.translate(0, -132, 0)
    plumbBrassParts.push(bRing)
    const bCollar = new T.CylinderGeometry(1.4, 1.4, 3.2, 10)
    bCollar.translate(0, -116, 0)
    plumbBrassParts.push(bCollar)
    const plumbBrassGeo = mergeGeometries(T, plumbBrassParts)

    const PENDULUM_LEN = 132
    const PENDULUM_DEFS = [
        { idx: 0, pivot: new T.Vector3(-56, 140, -165), amp: 0.085, freq: 0.42, phase: 0.0, axis: 'z' },
        { idx: 1, pivot: new T.Vector3(58, 146, -185), amp: 0.075, freq: 0.39, phase: 1.6, axis: 'z' },
        { idx: 2, pivot: new T.Vector3(-92, 168, -340), amp: 0.09, freq: 0.35, phase: 2.4, axis: 'x' },
        { idx: 3, pivot: new T.Vector3(122, 174, -365), amp: 0.08, freq: 0.44, phase: 0.9, axis: 'z' },
        { idx: 4, pivot: new T.Vector3(215, 192, -460), amp: 0.095, freq: 0.36, phase: 3.1, axis: 'z' },
        { idx: 5, pivot: new T.Vector3(-195, 212, -575), amp: 0.085, freq: 0.41, phase: 4.2, axis: 'x' },
        { idx: 6, pivot: new T.Vector3(18, 205, -670), amp: 0.07, freq: 0.32, phase: 5.0, axis: 'z' },
        { idx: 7, pivot: new T.Vector3(-280, 155, -240), amp: 0.09, freq: 0.37, phase: 1.1, axis: 'z' },
        { idx: 8, pivot: new T.Vector3(290, 162, -260), amp: 0.08, freq: 0.34, phase: 2.8, axis: 'x' },
        { idx: 9, pivot: new T.Vector3(0, 150, 48), amp: 0.065, freq: 0.45, phase: 3.7, axis: 'z' }
    ].map(p => ({
        ...p,
        bobPos: new T.Vector3(p.pivot.x, p.pivot.y - PENDULUM_LEN, p.pivot.z),
        swingRad: 0,
        chimeCooldown: 0,
        rb: null,
        anchorRb: null
    }))
    const pendObsMesh = new T.InstancedMesh(plumbObsGeo, inkObsidianMat, PENDULUM_DEFS.length)
    const pendBrassMesh = new T.InstancedMesh(plumbBrassGeo, champagneBrassMat, PENDULUM_DEFS.length)
    parent.add(pendObsMesh, pendBrassMesh)

    const downAxis = new T.Vector3(0, -1, 0)
    const tmpPendDir = new T.Vector3()

    // -----------------------------------------------------------------------
    // 6. The Three Resonance Arches (Signature Discovery, 3 InstancedMesh draws)
    // -----------------------------------------------------------------------
    const ARCH_DEFS = [
        {
            id: 'arch-1',
            edition: 'ARCH I · EXPANSE',
            name: 'First Silence',
            subtitle: 'Resonance Arch I · Fly through to awaken filigree',
            pos: new T.Vector3(0, 14, -220),
            lookAt: new T.Vector3(120, 32, -360),
            awakened: false,
            thermalCooldown: 0
        },
        {
            id: 'arch-2',
            edition: 'ARCH II · EXPANSE',
            name: 'Cantilever Choir',
            subtitle: 'Resonance Arch II · Ascending acoustic draft',
            pos: new T.Vector3(220, 48, -440),
            lookAt: new T.Vector3(0, 68, -540),
            awakened: false,
            thermalCooldown: 0
        },
        {
            id: 'arch-3',
            edition: 'ARCH III · EXPANSE',
            name: 'Crown of Alabaster',
            subtitle: 'Resonance Arch III · Final harmonic awakening',
            pos: new T.Vector3(-190, 82, -590),
            lookAt: new T.Vector3(0, 42, -320),
            awakened: false,
            thermalCooldown: 0
        }
    ]

    const resFrameParts = []
    for (const side of [-1, 1]) {
        const pier = new T.BoxGeometry(5.4, 52, 7.2)
        pier.translate(side * 22, 0, 0)
        resFrameParts.push(pier)
        const fin = new T.BoxGeometry(1.8, 44, 11)
        fin.translate(side * 25.5, 2, 0)
        resFrameParts.push(fin)
    }
    const resCrown = new T.TorusGeometry(22, 2.3, 10, 40, Math.PI)
    resCrown.translate(0, 14, 0)
    resFrameParts.push(resCrown)
    const resSill = new T.BoxGeometry(50, 3.6, 8.2)
    resSill.translate(0, -25, 0)
    resFrameParts.push(resSill)
    const resFrameGeo = mergeGeometries(T, resFrameParts)

    const resBrassParts = []
    for (const side of [-1, 1]) {
        const rodB = new T.BoxGeometry(0.6, 44, 8.4)
        rodB.translate(side * 18.6, 0, 0)
        resBrassParts.push(rodB)
    }
    const apexRing = new T.TorusGeometry(5.6, 0.35, 8, 32)
    apexRing.translate(0, 42, 0)
    resBrassParts.push(apexRing)
    const resBrassGeo = mergeGeometries(T, resBrassParts)

    const resFrameMesh = new T.InstancedMesh(resFrameGeo, ceramicMat, ARCH_DEFS.length)
    const resBrassMesh = new T.InstancedMesh(resBrassGeo, champagneBrassMat, ARCH_DEFS.length)
    const resHaloMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        side: T.DoubleSide,
        depthWrite: false
    })
    const resHaloMesh = new T.InstancedMesh(new T.TorusGeometry(17.2, 0.45, 8, 48), resHaloMat, ARCH_DEFS.length)

    const haloDormantCol = new T.Color(0xb8ae96)
    const haloAwakeCol = new T.Color(0xc7da58)
    ARCH_DEFS.forEach((a, i) => {
        dummy.position.copy(a.pos)
        dummy.lookAt(a.lookAt)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        resFrameMesh.setMatrixAt(i, dummy.matrix)
        resBrassMesh.setMatrixAt(i, dummy.matrix)
        resHaloMesh.setMatrixAt(i, dummy.matrix)
        resHaloMesh.setColorAt(i, haloDormantCol)
    })
    resFrameMesh.instanceMatrix.needsUpdate = true
    resBrassMesh.instanceMatrix.needsUpdate = true
    resHaloMesh.instanceMatrix.needsUpdate = true
    if (resHaloMesh.instanceColor) resHaloMesh.instanceColor.needsUpdate = true
    parent.add(resFrameMesh, resBrassMesh, resHaloMesh)

    // -----------------------------------------------------------------------
    // 7. Meridian Return Aperture (2 draw calls: Obsidian frame + TSL dark-cosmos portal)
    // -----------------------------------------------------------------------
    const RETURN_POS = new T.Vector3(0, 14, 128)
    const returnGroup = new T.Group()
    returnGroup.position.copy(RETURN_POS)
    returnGroup.lookAt(0, 14, 0)
    parent.add(returnGroup)

    const retParts = []
    retParts.push(new T.TorusGeometry(16.5, 1.35, 10, 44))
    for (const side of [-1, 1]) {
        const pillar = new T.BoxGeometry(2.8, 36, 4.2)
        pillar.translate(side * 18.2, 0, 0)
        retParts.push(pillar)
    }
    returnGroup.add(new T.Mesh(mergeGeometries(T, retParts), inkObsidianMat))

    const retPortalMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false
    })
    const retPortalNode = Fn(() => {
        const r = positionLocal.xy.length()
        const nr = clamp(r.div(15.2), float(0.0), float(1.0))
        const swirl = sin(r.mul(1.25).sub(tslTime.mul(2.8))).mul(0.5).add(0.5)
        const deepVoid = vec3(0.02, 0.03, 0.065)
        const goldRim = vec3(0.86, 0.64, 0.36)
        const cyanCore = vec3(0.28, 0.68, 0.85)
        const rim = smoothstep(float(0.68), float(0.96), nr)
        const col = mix(mix(deepVoid, cyanCore, swirl.mul(0.28)), goldRim, rim.mul(0.85))
        const alpha = float(1.0).sub(smoothstep(float(0.92), float(1.0), nr))
        return vec4(col, alpha.mul(0.92))
    })()
    retPortalMat.colorNode = retPortalNode.rgb
    retPortalMat.opacityNode = retPortalNode.a
    returnGroup.add(new T.Mesh(new T.CircleGeometry(15.4, 44), retPortalMat))

    // -----------------------------------------------------------------------
    // 8. Sunlit Mineral Dust Motes (1 Points draw call)
    // -----------------------------------------------------------------------
    const DUST_COUNT = isMobile ? 320 : 600
    const dustPos = new Float32Array(DUST_COUNT * 3)
    const dustCol = new Float32Array(DUST_COUNT * 3)
    for (let i = 0; i < DUST_COUNT; i++) {
        dustPos[i * 3] = (rand() - 0.5) * 1400
        dustPos[i * 3 + 1] = (rand() - 0.5) * 460
        dustPos[i * 3 + 2] = -320 + (rand() - 0.5) * 1400
        const c = new T.Color(rand() < 0.4 ? 0xc7da58 : rand() < 0.7 ? 0xd9a166 : 0x96958c)
        dustCol[i * 3] = c.r; dustCol[i * 3 + 1] = c.g; dustCol[i * 3 + 2] = c.b
    }
    const dustGeo = new T.BufferGeometry()
    dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3))
    dustGeo.setAttribute('color', new T.BufferAttribute(dustCol, 3))
    const dustMesh = new T.Points(
        dustGeo,
        new T.PointsMaterial({ size: 2.6, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.52, depthWrite: false })
    )
    parent.add(dustMesh)

    // -----------------------------------------------------------------------
    // Awakening & Acoustic Thermal Physics
    // -----------------------------------------------------------------------
    function awakenArch(idx) {
        const arch = ARCH_DEFS[idx]
        if (!arch || arch.awakened) return false
        arch.awakened = true
        const awakenedCount = ARCH_DEFS.filter(a => a.awakened).length
        awakenTarget = awakenedCount / ARCH_DEFS.length

        resHaloMesh.setColorAt(idx, haloAwakeCol)
        if (resHaloMesh.instanceColor) resHaloMesh.instanceColor.needsUpdate = true

        const isFinal = awakenedCount >= ARCH_DEFS.length
        audio.porcelainBell(awakenedCount - 1, isFinal)
        haptics.slipstream()
        onSparks(arch.pos, isFinal ? 0xc7da58 : 0xe6c87a, isFinal ? 40 : 24, 14, 48, 0.9)
        if (onArchAwaken) onArchAwaken({ arch, awakenedCount, total: ARCH_DEFS.length, isFinal })

        if (isFinal && !fullyAwakened) {
            fullyAwakened = true
            haptics.overdrive()
            if (onExpanseAwakened) onExpanseAwakened()
        } else {
            onToast(`RESONANCE ARCH ${awakenedCount}/3 AWAKENED · ${arch.name.toUpperCase()}`)
        }
        return true
    }

    function update(dt, time, pilot, kinematics, { paused = false } = {}) {
        skyGroup.position.copy(pilot.position)
        dustMesh.rotation.y += dt * 0.0025

        // Smoothly animate uPorcelainAwaken filigree glow
        awakenCurrent += (awakenTarget - awakenCurrent) * Math.min(1, dt * 1.4)
        uPorcelainAwaken.value = awakenCurrent

        // Gentle imperceptible spin on colossal tilted porcelain rings
        for (let i = 0; i < RING_DEFS.length; i++) {
            const r = RING_DEFS[i]
            dummy.position.copy(r.pos)
            dummy.rotation.set(r.rot[0], r.rot[1] + time * r.spin, r.rot[2])
            dummy.scale.setScalar(r.sc)
            dummy.updateMatrix()
            giantRingMesh.setMatrixAt(i, dummy.matrix)
        }
        giantRingMesh.instanceMatrix.needsUpdate = true

        // Jointed giant plumb pendulums (Rapier JointData.spherical when ready, sine fallback otherwise)
        const useRapier = Boolean(physics && physics.isRapier())
        for (let i = 0; i < PENDULUM_DEFS.length; i++) {
            const p = PENDULUM_DEFS[i]
            if (p.chimeCooldown > 0) p.chimeCooldown = Math.max(0, p.chimeCooldown - dt)

            if (useRapier && p.rb) {
                const tr = p.rb.translation()
                p.bobPos.set(tr.x, tr.y, tr.z)
                tmpPendDir.copy(p.bobPos).sub(p.pivot)
                const len = tmpPendDir.length()
                if (len > 1) tmpPendDir.divideScalar(len)
                else tmpPendDir.copy(downAxis)
                p.swingRad = Math.acos(T.MathUtils.clamp(-tmpPendDir.y, -1, 1))
                dummy.position.copy(p.pivot)
                dummy.quaternion.setFromUnitVectors(downAxis, tmpPendDir)
                dummy.scale.setScalar(1)
                dummy.updateMatrix()
                pendObsMesh.setMatrixAt(i, dummy.matrix)
                pendBrassMesh.setMatrixAt(i, dummy.matrix)
            } else {
                const swing = Math.sin(time * p.freq + p.phase) * p.amp
                p.swingRad = Math.abs(swing)
                dummy.position.copy(p.pivot)
                dummy.rotation.set(p.axis === 'x' ? swing : 0, 0, p.axis === 'z' ? swing : 0)
                dummy.scale.setScalar(1)
                dummy.updateMatrix()
                pendObsMesh.setMatrixAt(i, dummy.matrix)
                pendBrassMesh.setMatrixAt(i, dummy.matrix)
                p.bobPos.set(
                    p.pivot.x + (p.axis === 'z' ? Math.sin(swing) * PENDULUM_LEN : 0),
                    p.pivot.y - Math.cos(swing) * PENDULUM_LEN,
                    p.pivot.z + (p.axis === 'x' ? -Math.sin(swing) * PENDULUM_LEN : 0)
                )
            }
        }
        pendObsMesh.instanceMatrix.needsUpdate = true
        pendBrassMesh.instanceMatrix.needsUpdate = true

        // Breathe Resonance Arch halos & test gentle arch pass / ascending harmonic thermal draft
        for (let i = 0; i < ARCH_DEFS.length; i++) {
            const a = ARCH_DEFS[i]
            a.thermalCooldown = Math.max(0, a.thermalCooldown - dt)
            dummy.position.copy(a.pos)
            dummy.lookAt(a.lookAt)
            const pulse = a.awakened ? (1.03 + Math.sin(time * 2.8 + i) * 0.045) : (0.98 + Math.sin(time * 1.4 + i) * 0.02)
            dummy.scale.setScalar(pulse)
            dummy.updateMatrix()
            resHaloMesh.setMatrixAt(i, dummy.matrix)

            if (!paused) {
                const dist = pilot.position.distanceTo(a.pos)
                if (dist < 24) {
                    if (!a.awakened) awakenArch(i)
                    if (a.thermalCooldown <= 0) {
                        a.thermalCooldown = 3.2
                        // Ascending harmonic thermal draft: buoyant upward lift + smooth glide impulse
                        kinematics.velocity.y += 22
                        kinematics.addExternalBoost(36, 108)
                        audio.porcelainThermal()
                        onSparks(pilot.position, 0xf1eee7, 14, 8, 28, 0.7)
                    }
                }
            }
        }
        resHaloMesh.instanceMatrix.needsUpdate = true

        // Subtle thermal lift inside cantilevered gallery vaults too
        if (!paused) {
            for (let i = 0; i < VAULT_DEFS.length; i++) {
                const v = VAULT_DEFS[i]
                if (pilot.position.distanceTo(v.pos) < 52 * v.sc && Math.abs(pilot.position.y - v.pos.y) < 38) {
                    kinematics.velocity.y += 9.5 * dt
                }
            }
        }

        return {
            awakenValue: awakenCurrent,
            awakenedCount: ARCH_DEFS.filter(a => a.awakened).length,
            totalArches: ARCH_DEFS.length,
            fullyAwakened,
            returnDist: pilot.position.distanceTo(RETURN_POS)
        }
    }

    function getPendulumState(idx = 0) {
        const p = PENDULUM_DEFS[idx]
        if (!p) return null
        const lv = p.rb ? p.rb.linvel() : { x: 0, y: 0, z: 0 }
        return {
            idx: p.idx,
            bobPos: p.bobPos.toArray().map(v => +v.toFixed(2)),
            swingRad: +p.swingRad.toFixed(4),
            swingDeg: +(p.swingRad * 180 / Math.PI).toFixed(2),
            bobSpeed: +Math.sqrt(lv.x * lv.x + lv.y * lv.y + lv.z * lv.z).toFixed(2),
            hasRapierJoint: Boolean(p.rb)
        }
    }

    function getWaypoints() {
        return [
            ...ARCH_DEFS.map(a => ({
                id: a.id,
                edition: a.edition,
                name: a.name,
                subtitle: a.awakened ? 'Awakened · Harmonic Thermal Draft' : a.subtitle,
                p: a.pos,
                accent: a.awakened ? '#c7da58' : '#96958c',
                awakened: a.awakened
            })),
            {
                id: 'return-meridian',
                edition: 'PORTAL · RETURN',
                name: 'Meridian Return Aperture',
                subtitle: 'Cross back into dark-space Meridian Frontier',
                p: RETURN_POS,
                accent: '#d9a166',
                awakened: false
            }
        ]
    }

    function setDustVisible(visible) {
        dustMesh.visible = Boolean(visible)
    }

    function getNearestPendulumMotion(pilotPos, outPos, outVel) {
        let best = null
        let bestScore = Infinity
        for (let i = 0; i < PENDULUM_DEFS.length; i++) {
            const p = PENDULUM_DEFS[i]
            const dSq = p.bobPos.distanceToSquared(pilotPos)
            if (dSq < bestScore) {
                bestScore = dSq
                best = p
            }
        }
        if (!best) return false
        outPos.copy(best.bobPos)
        if (best.rb) {
            const lv = best.rb.linvel()
            outVel.set(lv.x, lv.y, lv.z)
        } else {
            outVel.set(0, 0, 0)
        }
        return true
    }

    return {
        uPorcelainAwaken,
        ARCH_DEFS,
        PENDULUM_DEFS,
        PENDULUM_LEN,
        RETURN_POS,
        SPAWN_POS: new T.Vector3(0, 14, -40),
        awakenArch,
        update,
        setDustVisible,
        getNearestPendulumMotion,
        getPendulumState,
        getWaypoints,
        getState: () => ({
            awakenedCount: ARCH_DEFS.filter(a => a.awakened).length,
            totalArches: ARCH_DEFS.length,
            fullyAwakened,
            awakenValue: +awakenCurrent.toFixed(2),
            maxPendulumSwingDeg: +Math.max(...PENDULUM_DEFS.map(p => p.swingRad * 180 / Math.PI)).toFixed(2)
        })
    }
}
