// Second Radical Tier-2 Visual Region Commission: THE INK SEA
// Completes Things Unimagined's Cosmos (Meridian) / Bone (Porcelain) / Ink (The Ink Sea) triptych.
// High-contrast sumi-e calligraphic monochrome expanse: TSL living liquid-ink ocean with vertex swells
// and live ship-proximity wake, rice-paper & charcoal ink-wash sky dome, instanced brushed-obsidian
// stelae & curved torii arches, sea-skimming spray plumes & Brushstroke Surge, and 3 Calligraphic Seals.
// Instanced details and a single wake ribbon keep the complete view under 55 draws.
// and zero idle draw calls when outside The Ink Sea (inkWorldGroup.visible = false).
import {
    Fn,
    abs,
    cameraPosition,
    clamp,
    cos,
    dot,
    exp,
    float,
    length,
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
    vec2,
    vec3,
    vec4
} from 'three/tsl'
import { mineralWash, resonanceWave } from './realm-materials.js'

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
// MERIDIAN FRONTIER INK THRESHOLD TORII (3 draw calls inside meridianWorldGroup)
// Stark matte-obsidian calligraphic gateway opening into The Ink Sea
// ===========================================================================
export function createInkThresholdArch(T, parent, { pos, lookAt, brassMat }) {
    const group = new T.Group()
    group.position.copy(pos)
    if (lookAt) group.lookAt(lookAt)
    parent.add(group)

    // 1. Merged Stark Matte-Obsidian Brushed-Ink Torii Gateway (1 draw call)
    const inkLacquerMat = new T.MeshStandardMaterial({
        color: 0x11110f,
        emissive: 0x121417,
        emissiveIntensity: 0.35,
        roughness: 0.24,
        metalness: 0.42
    })
    const archParts = []
    for (const side of [-1, 1]) {
        const pillar = new T.CylinderGeometry(1.75, 2.55, 44, 10)
        pillar.translate(side * 16.5, 0, 0)
        archParts.push(pillar)

        const plinth = new T.BoxGeometry(6.2, 4.2, 6.2)
        plinth.translate(side * 16.5, -21.2, 0)
        archParts.push(plinth)

        // Upturned sumi kasagi wingtips
        const wing = new T.BoxGeometry(10.5, 2.2, 4.8)
        wing.rotateZ(side * 0.24)
        wing.translate(side * 22.8, 22.6, 0)
        archParts.push(wing)
    }
    const kasagi = new T.BoxGeometry(40, 3.4, 5.4)
    kasagi.translate(0, 21.4, 0)
    archParts.push(kasagi)
    const nuki = new T.BoxGeometry(36, 2.0, 3.8)
    nuki.translate(0, 15.8, 0)
    archParts.push(nuki)
    group.add(new T.Mesh(mergeGeometries(T, archParts), inkLacquerMat))

    // 2. Merged Chalk-Silver & Brass Calligraphic Seal Trim (1 draw call)
    const chalkTrimMat = new T.MeshStandardMaterial({
        color: 0xe6e4dc,
        emissive: 0x5c5b55,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.28
    })
    const trimParts = []
    for (const side of [-1, 1]) {
        const edge = new T.BoxGeometry(0.42, 34, 5.6)
        edge.translate(side * 13.8, -1.5, 0)
        trimParts.push(edge)
    }
    const sealRing = new T.TorusGeometry(4.4, 0.28, 8, 36)
    sealRing.translate(0, 27.2, 0)
    trimParts.push(sealRing)
    const sealDrop = new T.OctahedronGeometry(1.45, 0)
    sealDrop.scale(0.62, 2.1, 0.62)
    sealDrop.translate(0, 18.6, 0)
    trimParts.push(sealDrop)
    const trimMesh = new T.Mesh(mergeGeometries(T, trimParts), chalkTrimMat)
    group.add(trimMesh)

    // 3. TSL Calligraphic Ink-Wash Portal Membrane (1 draw call)
    const veilMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false
    })
    const veilNode = Fn(() => {
        const p = positionLocal.xy
        const nx = p.x.div(13.2)
        const ny = p.y.div(18.5)
        const r = max(float(0.0001), nx.mul(nx).add(ny.mul(ny))).sqrt()
        const brushA = sin(p.y.mul(0.45).add(sin(p.x.mul(0.28).add(tslTime.mul(1.1))).mul(2.4)).sub(tslTime.mul(1.7))).mul(0.5).add(0.5)
        const ripple = sin(r.mul(9.5).sub(tslTime.mul(2.2))).mul(0.5).add(0.5)
        const inkCore = vec3(0.055, 0.058, 0.064)
        const ricePaper = vec3(0.86, 0.85, 0.82)
        const sig = vec3(0.78, 0.855, 0.345)
        const inkMix = mix(inkCore, ricePaper, smoothstep(float(0.58), float(0.95), brushA.mul(0.65).add(ripple.mul(0.35))))
        const rimGlow = smoothstep(float(0.58), float(0.92), r).mul(float(1.0).sub(smoothstep(float(0.92), float(1.06), r)))
        const col = mix(inkMix, mix(ricePaper, sig, ripple.mul(0.45)), rimGlow.mul(0.85))
        const edge = float(1.0).sub(smoothstep(float(0.68), float(1.02), r))
        const alpha = clamp(edge.mul(0.76).add(rimGlow.mul(0.72)), float(0.0), float(0.94))
        return vec4(col, alpha)
    })()
    veilMat.colorNode = veilNode.rgb
    veilMat.opacityNode = veilNode.a
    const veil = new T.Mesh(new T.PlaneGeometry(26.5, 37.5, 1, 1), veilMat)
    veil.position.y = -1.2
    group.add(veil)

    // Keep brassMat referenced cleanly on a subtle crest collar if needed without extra draw calls
    void brassMat

    return {
        group,
        pos: pos.clone(),
        update(dt, time) {
            veil.position.z = Math.sin(time * 1.25) * 0.22
        }
    }
}

// ===========================================================================
// THE INK SEA - Second Radical Tier-2 Visual Region Commission
// ===========================================================================
export function createInkSea(T, parent, {
    isMobile = false,
    physics = null,
    audio,
    haptics,
    onSparks,
    onToast,
    onSealAwaken,
    onInkSeaAwakened
}) {
    const wash = mineralWash(T)
    const wave = resonanceWave(T)
    const uInkAwaken = uniform(0.0)
    const uShipPos = uniform(new T.Vector3(0, 17, -40))
    const uShipDir = uniform(new T.Vector3(0, 0, -1))
    const uShipSpeed = uniform(40.0)
    const uShipHeight = uniform(17.0)

    let awakenTarget = 0.0
    let awakenCurrent = 0.0
    let fullyAwakened = false
    let skimCharge = 0.0
    let lastSkimAudioMs = 0
    let lastSkimToastMs = 0

    let seed = 88317
    function rand() {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
    }

    // -----------------------------------------------------------------------
    // 1. TSL Rice-Paper & Sumi-Wash Sky Dome (1 draw call; follows pilot)
    // -----------------------------------------------------------------------
    const skyGroup = new T.Group()
    parent.add(skyGroup)

    const skyMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false })
    skyMat.colorNode = Fn(() => {
        const d = positionLocal.normalize()
        const t = tslTime.mul(0.016)
        const h = clamp(d.y, float(-0.15), float(1.0))

        // Wet wash at the horizon, dry charcoal above. Sampling a folded
        // direction field avoids a hard seam through the back of the dome.
        const uv = vec2(d.x.add(d.z.mul(0.41)), d.y.sub(d.z.mul(0.12)))
        const brush = wash(uv.mul(vec2(0.8, 2.6)).add(t))
        const wisps = wash(uv.mul(vec2(2.2, 11.5)).sub(t.mul(0.65)).add(brush.mul(0.19)))
        const pigment = brush.mul(0.72).add(wisps.mul(0.28))
        const rice = vec3(0.96, 0.86, 0.72)
        const storm = mix(vec3(0.052, 0.075, 0.104), vec3(0.36, 0.412, 0.426), pigment)
        const sky = mix(rice, storm, smoothstep(float(0.025), float(0.56), h.add(pigment.sub(0.52).mul(0.45))))
        const paper = sky.mul(wisps.mul(0.32).add(0.86))

        // A copper sun and the missing bite of its eclipse rejoin with each seal.
        const sun = vec3(-0.116, 0.342, -1.0).normalize()
        const delta = length(d.sub(sun))
        const disc = float(1).sub(smoothstep(float(0.085), float(0.087), delta))
        const halo = exp(abs(delta.sub(0.086)).mul(-22))
        const moon = vec3(uInkAwaken.mul(0.145).sub(0.035), 0.378, -1.0).normalize()
        const crescent = smoothstep(float(0.074), float(0.077), length(d.sub(moon)))
        const copper = mix(vec3(1.62, 0.205, 0.047), vec3(2.75, 1.59, 0.48), uInkAwaken)
        const glow = paper.add(copper.mul(halo).mul(0.19))
        return mix(glow, copper.mul(wisps.add(0.64)), disc.mul(crescent))
    })()
    skyGroup.add(new T.Mesh(new T.SphereGeometry(14000, 40, 28), skyMat))

    // -----------------------------------------------------------------------
    // 2. TSL Living Liquid-Ink Ocean Plane (1 draw call)
    // Vertex-displaced slow swells + analytical specular wet obsidian sheen +
    // chalk-white sumi foam crest ridges + live ship-proximity calligraphy wake!
    // -----------------------------------------------------------------------
    const oceanGeo = new T.PlaneGeometry(3600, 3600, isMobile ? 76 : 116, isMobile ? 76 : 116)
    oceanGeo.rotateX(-Math.PI / 2)

    const oceanMat = new T.MeshBasicNodeMaterial({ depthWrite: true, fog: false })
    oceanMat.positionNode = Fn(() => {
        const p = positionLocal
        const wx = p.x
        const wz = p.z.sub(340.0)
        const t = tslTime

        // Slow monumental liquid-ink swells
        const wA = sin(wx.mul(0.014).add(t.mul(0.72))).mul(1.75)
        const wB = cos(wz.mul(0.019).sub(t.mul(0.58))).mul(1.45)
        const wC = sin(wx.mul(0.011).sub(wz.mul(0.015)).add(t.mul(0.44))).mul(0.95)
        const swell = wA.add(wB).add(wC)

        // Live ship-proximity ripple & depressed wake ring when skimming low
        const dx = wx.sub(uShipPos.x)
        const dz = wz.sub(uShipPos.z)
        const dist = max(float(0.001), length(vec2(dx, dz)))
        const lowMask = float(1.0).sub(smoothstep(float(5.0), float(36.0), uShipHeight))
        const spdMask = clamp(uShipSpeed.div(90.0), float(0.25), float(1.5))
        const bowTrough = exp(dist.mul(-0.085)).mul(-1.55)
        const wakeRipple = sin(dist.mul(0.42).sub(t.mul(8.5))).mul(exp(dist.mul(-0.022))).mul(1.15)
        const shipDisplace = bowTrough.add(wakeRipple).mul(lowMask).mul(spdMask)

        return vec3(p.x, p.y.add(swell).add(shipDisplace), p.z)
    })()

    oceanMat.colorNode = Fn(() => {
        const wp = positionWorld
        const wx = wp.x
        const wz = wp.z
        const t = tslTime

        // Analytical wave height & partial derivatives for crisp wet obsidian specular & foam crests
        const pA = wx.mul(0.014).add(t.mul(0.72))
        const pB = wz.mul(0.019).sub(t.mul(0.58))
        const pC = wx.mul(0.011).sub(wz.mul(0.015)).add(t.mul(0.44))
        const swellH = sin(pA).mul(1.75).add(cos(pB).mul(1.45)).add(sin(pC).mul(0.95))

        // Fine calligraphic surface ripples
        const curl = wash(vec2(wx, wz).mul(vec2(0.006, 0.017)).add(t.mul(0.025))).sub(0.48)
        const grain = wash(vec2(wx, wz).mul(vec2(0.024, 0.16)).sub(t.mul(0.052)).add(curl.mul(0.21))).sub(0.48)
        const fineX = cos(wx.mul(0.075).add(wz.mul(0.045)).add(t.mul(1.3))).mul(0.029).add(curl.mul(0.26))
        const fineZ = sin(wz.mul(0.082).sub(wx.mul(0.038)).sub(t.mul(1.1))).mul(0.035).add(grain.mul(0.55))

        const dhdx = cos(pA).mul(0.0245).add(cos(pC).mul(0.0105)).add(fineX)
        const dhdz = sin(pB).mul(-0.0275).sub(cos(pC).mul(0.0142)).add(fineZ)

        // Ship proximity calligraphy wake & trailing brushstroke ribbon
        const dx = wx.sub(uShipPos.x)
        const dz = wz.sub(uShipPos.z)
        const dist = max(float(0.001), length(vec2(dx, dz)))
        const lowMask = float(1.0).sub(smoothstep(float(5.0), float(34.0), uShipHeight))
        const spdMask = clamp(uShipSpeed.div(85.0), float(0.25), float(1.45))

        // Surface velocity drives the wake even when the pilot turns in a drift.
        const fwdXZ = vec2(uShipDir.x, uShipDir.z)
        const fwdLen = max(float(0.001), length(fwdXZ))
        const fDir = fwdXZ.div(fwdLen)
        const relXZ = vec2(dx, dz)
        const along = dot(relXZ, fDir) // negative = behind ship
        const perp = abs(relXZ.x.mul(fDir.y).sub(relXZ.y.mul(fDir.x)))

        const behind = max(float(0), along.negate())
        const retreat = exp(behind.mul(-0.033)).mul(float(1).sub(smoothstep(float(-8), float(1), along)))
        const edge = perp.sub(behind.mul(0.39)).sub(2.5).add(grain.mul(2)).add(curl.mul(3.2))
        const trailStroke = exp(abs(edge).mul(-0.78)).mul(retreat)
        const wakeRings = exp(abs(edge.sub(2.8)).mul(-2.5)).mul(retreat)
        const wakeMask = clamp(trailStroke.add(wakeRings).mul(lowMask).mul(spdMask), float(0), float(1))

        // Analytical surface normal perturbed by ripples
        const wakePerturb = sin(dist.mul(0.45).sub(t.mul(8.8))).mul(exp(dist.mul(-0.03))).mul(0.24).mul(lowMask)
        const nrm = vec3(dhdx.negate().sub(dx.div(dist).mul(wakePerturb)), float(1.0), dhdz.negate().sub(dz.div(dist).mul(wakePerturb))).normalize()
        const viewDir = cameraPosition.sub(wp).normalize()
        const ndotv = max(float(0.0001), dot(nrm, viewDir))
        const fresnel = pow(max(float(0.0001), float(1.0).sub(ndotv)), float(5.4))

        // Mirror the copper sun's direction across the wet facets.
        const lightDir = vec3(-0.116, 0.342, -1.0).normalize()
        const halfVec = lightDir.add(viewDir).normalize()
        const spec = pow(max(float(0.0001), dot(nrm, halfVec)), float(82.0))
        const slopeHighlight = smoothstep(float(0.06), float(0.19), abs(dhdx).add(abs(dhdz)))

        // Deep glossy obsidian liquid-ink base (#08090C) with restrained silver wet-sheen reflections
        const lacquerInk = vec3(0.004, 0.009, 0.018)
        const inkTrough = vec3(0.055, 0.058, 0.068)
        const wetReflect = vec3(0.46, 0.57, 0.64)
        let col = mix(lacquerInk, inkTrough, slopeHighlight.mul(0.72))
        col = mix(col, wetReflect, fresnel.mul(0.5))
        const glint = mix(vec3(1.8, 0.55, 0.16), vec3(2.6, 2.14, 1.4), spec)
        col = col.add(glint.mul(spec.mul(1.45)))
        // Break the reflected sky into dark flecks where the surface tilts.
        const mirrored = nrm.mul(ndotv.mul(2)).sub(viewDir)
        const silhouettes = wash(mirrored.xz.mul(3.1).add(curl.mul(0.25)))
        const bank = smoothstep(float(0.02), float(0.22), silhouettes.sub(mirrored.y))
        col = col.mul(float(1).sub(bank.mul(fresnel).mul(0.68)))

        // Sharp chalk-white sumi foam crest ridges along swell peaks
        const crestWave = smoothstep(float(2.45), float(3.8), swellH)
        const brushGrain = sin(wx.mul(0.18).add(wz.mul(0.14)).add(t.mul(0.9))).mul(0.5).add(0.5)
        const foam = crestWave.mul(smoothstep(float(0.68), float(1.15), brushGrain.mul(0.4).add(grain).add(curl).add(0.33)))
        col = mix(col, vec3(0.92, 0.91, 0.88), foam.mul(0.78))

        // Live calligraphic ship wake in crisp chalk-white + Signal (#C7DA58) inner edge spark
        const sigCol = vec3(0.78, 0.855, 0.345)
        const wakeCol = mix(vec3(0.95, 0.94, 0.91), sigCol, smoothstep(float(0.42), float(0.88), wakeRings).mul(0.58).add(uInkAwaken.mul(0.24)))
        col = mix(col, wakeCol, wakeMask.mul(0.92))

        // Awakened sumi-e silver & Signal brushwork currents flowing across the dark sea
        const veinWave = abs(sin(wx.mul(0.028).add(sin(wz.mul(0.022).add(t.mul(0.45))).mul(2.1)).sub(t.mul(0.65))))
        const veinLine = pow(max(float(0.0001), float(1.0).sub(veinWave)), float(13.0))
        const veinCol = mix(vec3(0.94, 0.93, 0.9), sigCol, brushGrain.mul(0.75))
        const breaking = smoothstep(float(-0.16), float(0.33), grain.add(curl))
        col = col.add(veinCol.mul(veinLine).mul(uInkAwaken).mul(breaking).mul(0.52))
        col = col.add(vec3(1.9, 0.85, 0.33).mul(wave.sample(wp)).mul(breaking.add(0.26)))

        // Seamless distance mist fade into misty rice-paper horizon (#D7D5CE) beyond mid-range
        const camDist = length(cameraPosition.sub(wp))
        const fogFac = smoothstep(float(145.0), float(820.0), camDist)
        return mix(col, vec3(0.83, 0.76, 0.67), fogFac)
    })()

    const oceanMesh = new T.Mesh(oceanGeo, oceanMat)
    oceanMesh.position.set(0, 0, -340)
    parent.add(oceanMesh)
    addCliffs(T, parent, isMobile, wash)
    const stroke = createWake(T, parent, isMobile, oceanMat.positionNode, wash)

    // -----------------------------------------------------------------------
    // Shared TSL Brushed-Obsidian Stelae Material (dry-brush grain + silver rim + uInkAwaken veins)
    // -----------------------------------------------------------------------
    const inkStoneMat = new T.MeshStandardNodeMaterial({
        roughness: 0.28,
        metalness: 0.36
    })
    inkStoneMat.colorNode = Fn(() => {
        const wp = positionWorld
        const vd = cameraPosition.sub(wp).normalize()
        const ndotv = max(float(0.0001), dot(normalWorld.normalize(), vd))
        const fresnel = pow(max(float(0.0001), float(1.0).sub(ndotv)), float(2.8))

        // Vertical sumi-e dry-brush striations along monolithic faces
        const stroke = wash(vec2(wp.x.add(wp.z).mul(0.12), wp.y.mul(0.007)))
        const deepInk = vec3(0.007, 0.012, 0.02)
        const charcoal = vec3(0.105, 0.146, 0.19)
        const base = mix(deepInk, charcoal, stroke.mul(0.52))
        // Crisp silver-chalk silhouette rim so obsidian architecture cuts dramatically against dark & pale sky
        return mix(base, vec3(0.82, 0.815, 0.785), fresnel.mul(0.52))
    })()
    inkStoneMat.emissiveNode = Fn(() => {
        const wp = positionWorld
        const flow = sin(wp.y.mul(0.09).sub(tslTime.mul(1.2)).add(wp.x.mul(0.025))).mul(0.5).add(0.5)
        const brushVein = pow(max(float(0.0001), float(1.0).sub(abs(sin(wp.y.mul(0.13).add(wp.z.mul(0.022)))))), float(10.0))
        const chalk = vec3(0.95, 0.94, 0.91)
        const sig = vec3(0.78, 0.855, 0.345)
        const note = vec3(2.1, 0.65, 0.2).mul(wave.sample(wp))
        const mist = smoothstep(float(95), float(700), length(cameraPosition.sub(wp)))
        const low = float(1).sub(smoothstep(float(0), float(55), wp.y))
        const fog = vec3(0.54, 0.53, 0.49).mul(mist).mul(low.mul(0.35).add(0.49))
        return mix(chalk, sig, flow).mul(brushVein).mul(uInkAwaken).add(note).add(fog)
    })()

    const chalkTrimMat = new T.MeshStandardMaterial({
        color: 0xe8e6de,
        emissive: 0x45443f,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.22
    })

    const dummy = new T.Object3D()

    // -----------------------------------------------------------------------
    // 3. Colossal Brushed-Obsidian Stelae (1 InstancedMesh draw call)
    // -----------------------------------------------------------------------
    const stelaParts = []
    const slab = new T.BoxGeometry(10, 150, 4.2)
    slab.translate(0, 68, 0)
    stelaParts.push(slab)
    const cap = new T.BoxGeometry(13.5, 4.5, 6.2)
    cap.translate(0, 144, 0)
    stelaParts.push(cap)
    const finL = new T.BoxGeometry(2.2, 118, 7.6)
    finL.translate(-5.8, 54, 0)
    stelaParts.push(finL)
    const finR = new T.BoxGeometry(2.2, 92, 7.6)
    finR.translate(5.8, 42, 0)
    stelaParts.push(finR)
    const stelaGeo = mergeGeometries(T, stelaParts)

    const STELA_COUNT = isMobile ? 22 : 30
    const stelaMesh = new T.InstancedMesh(stelaGeo, inkStoneMat, STELA_COUNT)
    const stelaCoords = [
        // Dramatic framing stelae flanking the sea-skimming approach corridor
        [-94, -12, -135, 1.15, 1.25], [96, -10, -145, 1.18, 1.3],
        [-138, -8, -320, 1.4, 1.55], [142, -14, -335, 1.35, 1.5],
        [-112, -16, -530, 1.55, 1.75], [168, -12, -580, 1.5, 1.65],
        [45, -18, -760, 1.85, 2.05], [-260, -14, -760, 1.75, 1.95],
        [295, -15, -690, 1.7, 1.9], [-340, -10, -280, 1.9, 2.1],
        [350, -12, -260, 1.9, 2.1], [-430, -16, -540, 2.1, 2.3],
        [425, -16, -520, 2.1, 2.25], [-240, -12, 165, 1.35, 1.4],
        [245, -12, 170, 1.35, 1.4], [0, -18, -940, 2.35, 2.6],
        [-490, -14, -60, 1.85, 2.0], [480, -14, -80, 1.85, 2.0],
        [-170, -18, -880, 2.0, 2.2], [190, -18, -860, 2.0, 2.2],
        [-310, -12, -415, 1.45, 1.55], [320, -12, -395, 1.45, 1.55]
    ]
    for (let i = 0; i < STELA_COUNT; i++) {
        const preset = stelaCoords[i]
        if (preset) {
            dummy.position.set(preset[0], preset[1], preset[2])
            dummy.rotation.set(0, (i * 0.52) % Math.PI, (i % 4 === 0 ? 0.035 : -0.025))
            dummy.scale.set(preset[3], preset[4] * (0.48 + 0.32 * Math.sin(i * 2.1)), preset[3])
        } else {
            const ang = rand() * Math.PI * 2
            const r = 460 + rand() * 520
            let px = Math.cos(ang) * r
            const pz = -360 + Math.sin(ang) * r
            if (Math.abs(px) < 160 && pz > -300 && pz < 180) {
                px = (px >= 0 ? 1 : -1) * (240 + rand() * 140)
            }
            dummy.position.set(px, -16, pz)
            dummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.06)
            const s = 1.6 + rand() * 1.15
            dummy.scale.set(s, s * (1.1 + rand() * 0.5), s)
        }
        dummy.updateMatrix()
        stelaMesh.setMatrixAt(i, dummy.matrix)
    }
    stelaMesh.instanceMatrix.needsUpdate = true
    parent.add(stelaMesh)

    // -----------------------------------------------------------------------
    // 4. Sweeping Curved Ink-Stroke Torii Arches (2 draws)
    // -----------------------------------------------------------------------
    const toriiParts = []
    for (const side of [-1, 1]) {
        const col = new T.CylinderGeometry(3.2, 4.4, 96, 10)
        col.translate(side * 46, 42, 0)
        toriiParts.push(col)
    }
    const topArc = new T.BoxGeometry(132, 5.7, 10, 32)
    const rim = new T.BoxGeometry(140, 1.05, 12, 32)
    // Swept lintel with rising tips.
    for (const beam of [topArc, rim]) {
        const attr = beam.attributes.position
        for (let i = 0; i < attr.count; i++) {
            const t = attr.getX(i) / 68
            attr.setY(i, attr.getY(i) + 86 + 10.5 * t ** 4 + (beam === rim ? 3.4 : 0))
        }
        beam.computeVertexNormals()
    }
    toriiParts.push(topArc)
    const tieBeam = new T.BoxGeometry(96, 3.8, 6.4)
    tieBeam.translate(0, 72, 0)
    toriiParts.push(tieBeam)
    const toriiGeo = mergeGeometries(T, toriiParts)

    const TORII_DEFS = [
        { pos: new T.Vector3(0, -4, -125), rotY: 0, sc: 1.12 },
        { pos: new T.Vector3(105, -6, -345), rotY: -0.45, sc: 1.32 },
        { pos: new T.Vector3(-95, -6, -425), rotY: 0.42, sc: 1.4 },
        { pos: new T.Vector3(240, -6, -345), rotY: -0.92, sc: 1.24 },
        { pos: new T.Vector3(-255, -6, -545), rotY: 0.85, sc: 1.36 },
        { pos: new T.Vector3(10, -8, -760), rotY: 0.08, sc: 1.85 },
        { pos: new T.Vector3(-360, -6, -180), rotY: 0.65, sc: 1.48 },
        { pos: new T.Vector3(365, -6, -170), rotY: -0.62, sc: 1.48 },
        { pos: new T.Vector3(0, -4, 210), rotY: Math.PI, sc: 1.15 }
    ]
    const toriiMesh = new T.InstancedMesh(toriiGeo, inkStoneMat, TORII_DEFS.length)
    const inlays = [rim]
    for (const side of [-1, 1]) {
        for (const h of [8, 11, 68, 76, 82]) {
            const collar = new T.CylinderGeometry(4.7, 4.7, h === 8 || h === 76 ? 2.1 : 0.7, 16)
            inlays.push(collar.translate(side * 46, h, 0))
        }
        for (let i = 0; i < 7; i++) {
            const x = side * (25 + 2.6 * i)
            const drop = 12 + i * i * 0.59
            inlays.push(new T.CylinderGeometry(0.10, 0.10, drop, 4).translate(x, 71 - drop / 2, 0))
            inlays.push(new T.OctahedronGeometry(1.05).scale(1, 3, 1).translate(x, 71 - drop, 0))
        }
    }
    const gold = new T.MeshStandardMaterial({
        color: 0xe8bb72, metalness: 0.72, roughness: 0.3,
        emissive: 0x995226, emissiveIntensity: 0.48
    })
    const toriiGold = new T.InstancedMesh(mergeGeometries(T, inlays), gold, TORII_DEFS.length)
    TORII_DEFS.forEach((tr, i) => {
        dummy.position.copy(tr.pos)
        dummy.rotation.set(0, tr.rotY, 0)
        dummy.scale.setScalar(tr.sc)
        dummy.updateMatrix()
        toriiMesh.setMatrixAt(i, dummy.matrix)
        toriiGold.setMatrixAt(i, dummy.matrix)
    })
    toriiMesh.instanceMatrix.needsUpdate = true
    parent.add(toriiMesh, toriiGold)

    // -----------------------------------------------------------------------
    // 5. Floating Ink-Drop Monoliths & Silver-Chalk Rings (2 InstancedMesh draws)
    // -----------------------------------------------------------------------
    const dropParts = []
    const dropUpper = new T.ConeGeometry(6.8, 28, 12)
    dropUpper.translate(0, 14, 0)
    dropParts.push(dropUpper)
    const dropLower = new T.SphereGeometry(6.8, 14, 12)
    dropLower.scale(1, 1.35, 1)
    dropLower.translate(0, -1.5, 0)
    dropParts.push(dropLower)
    const dropGeo = mergeGeometries(T, dropParts)

    const DROP_DEFS = [
        { idx: 0, pos: new T.Vector3(-56, 38, -180), sc: 1.0, phase: 0.2, freq: 0.65 },
        { idx: 1, pos: new T.Vector3(64, 44, -205), sc: 1.15, phase: 1.7, freq: 0.58 },
        { idx: 2, pos: new T.Vector3(170, 52, -390), sc: 1.35, phase: 2.8, freq: 0.52 },
        { idx: 3, pos: new T.Vector3(-155, 56, -460), sc: 1.25, phase: 3.9, freq: 0.61 },
        { idx: 4, pos: new T.Vector3(285, 64, -560), sc: 1.5, phase: 0.9, freq: 0.48 },
        { idx: 5, pos: new T.Vector3(-245, 68, -685), sc: 1.45, phase: 4.5, freq: 0.55 },
        { idx: 6, pos: new T.Vector3(24, 78, -620), sc: 1.65, phase: 2.1, freq: 0.46 },
        { idx: 7, pos: new T.Vector3(-290, 48, -260), sc: 1.3, phase: 5.1, freq: 0.57 },
        { idx: 8, pos: new T.Vector3(305, 50, -250), sc: 1.25, phase: 1.3, freq: 0.54 },
        { idx: 9, pos: new T.Vector3(-68, 46, 56), sc: 1.05, phase: 3.3, freq: 0.64 },
        { idx: 10, pos: new T.Vector3(74, 44, 62), sc: 1.0, phase: 4.8, freq: 0.62 }
    ].map(d => ({
        ...d,
        livePos: d.pos.clone(),
        tiltRad: 0,
        bobOffset: 0,
        wakeCooldown: 0,
        rb: null
    }))
    const dropBodyMesh = new T.InstancedMesh(dropGeo, inkStoneMat, DROP_DEFS.length)
    const dropRingGeo = new T.TorusGeometry(10.2, 0.32, 8, 36)
    dropRingGeo.rotateX(Math.PI / 2)
    const dropRingMesh = new T.InstancedMesh(dropRingGeo, chalkTrimMat, DROP_DEFS.length)
    parent.add(dropBodyMesh, dropRingMesh)

    const worldUp = new T.Vector3(0, 1, 0)
    const tmpDropUp = new T.Vector3()
    const tmpDropQuat = new T.Quaternion()
    const tmpDropSpin = new T.Quaternion()
    let inkSimTime = 0

    // -----------------------------------------------------------------------
    // 6. The Three Calligraphic Seals (Signature Discovery, 3 InstancedMesh draws)
    // Positioned low over the sea-skimming lane so threading them splashes the ink ocean!
    // -----------------------------------------------------------------------
    const SEAL_DEFS = [
        {
            id: 'seal-1',
            edition: 'SEAL I · INK SEA',
            name: 'First Stroke',
            subtitle: 'Calligraphic Seal I · Skim low to awaken brushwork',
            pos: new T.Vector3(0, 16, -240),
            lookAt: new T.Vector3(140, 16, -390),
            awakened: false,
            surgeCooldown: 0
        },
        {
            id: 'seal-2',
            edition: 'SEAL II · INK SEA',
            name: 'Tidal Calligraphy',
            subtitle: 'Calligraphic Seal II · Brushstroke Surge corridor',
            pos: new T.Vector3(230, 16, -485),
            lookAt: new T.Vector3(0, 16, -595),
            awakened: false,
            surgeCooldown: 0
        },
        {
            id: 'seal-3',
            edition: 'SEAL III · INK SEA',
            name: 'Sovereign Seal',
            subtitle: 'Calligraphic Seal III · Final sumi awakening',
            pos: new T.Vector3(-190, 16.5, -645),
            lookAt: new T.Vector3(0, 16, -340),
            awakened: false,
            surgeCooldown: 0
        }
    ]

    const sealFrameParts = []
    for (const side of [-1, 1]) {
        const pier = new T.BoxGeometry(5.2, 54, 6.8)
        pier.translate(side * 22.5, 4, 0)
        sealFrameParts.push(pier)
        const ear = new T.BoxGeometry(11.5, 2.8, 6.2)
        ear.rotateZ(side * 0.26)
        ear.translate(side * 29.5, 32.5, 0)
        sealFrameParts.push(ear)
    }
    const sealLint = new T.BoxGeometry(54, 4.4, 7.6)
    sealLint.translate(0, 30.5, 0)
    sealFrameParts.push(sealLint)
    const sealTie = new T.BoxGeometry(48, 2.4, 5.4)
    sealTie.translate(0, 22.5, 0)
    sealFrameParts.push(sealTie)
    const sealFrameGeo = mergeGeometries(T, sealFrameParts)

    const sealTrimParts = []
    for (const side of [-1, 1]) {
        const bar = new T.BoxGeometry(0.65, 40, 7.6)
        bar.translate(side * 19.2, 2, 0)
        sealTrimParts.push(bar)
    }
    const crest = new T.TorusGeometry(5.5, 0.36, 8, 36)
    crest.translate(0, 38.5, 0)
    sealTrimParts.push(crest)
    const sealTrimGeo = mergeGeometries(T, sealTrimParts)

    const sealFrameMesh = new T.InstancedMesh(sealFrameGeo, inkStoneMat, SEAL_DEFS.length)
    const sealTrimMesh = new T.InstancedMesh(sealTrimGeo, chalkTrimMat, SEAL_DEFS.length)
    const sealHaloMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.86,
        side: T.DoubleSide,
        depthWrite: false
    })
    const sealHaloMesh = new T.InstancedMesh(new T.TorusGeometry(17.5, 0.5, 8, 48), sealHaloMat, SEAL_DEFS.length)

    const sealDormantCol = new T.Color(0xff9e51)
    const sealAwakeCol = new T.Color(0xc7da58)
    SEAL_DEFS.forEach((s, i) => {
        dummy.position.copy(s.pos)
        dummy.lookAt(s.lookAt)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        sealFrameMesh.setMatrixAt(i, dummy.matrix)
        sealTrimMesh.setMatrixAt(i, dummy.matrix)
        sealHaloMesh.setMatrixAt(i, dummy.matrix)
        sealHaloMesh.setColorAt(i, sealDormantCol)
    })
    sealFrameMesh.instanceMatrix.needsUpdate = true
    sealTrimMesh.instanceMatrix.needsUpdate = true
    sealHaloMesh.instanceMatrix.needsUpdate = true
    if (sealHaloMesh.instanceColor) sealHaloMesh.instanceColor.needsUpdate = true
    parent.add(sealFrameMesh, sealTrimMesh, sealHaloMesh)

    // -----------------------------------------------------------------------
    // 7. Pooled Sea-Skimming Liquid-Ink & Chalk-Foam Spray Plumes (1 InstancedMesh draw)
    // -----------------------------------------------------------------------
    const SPRAY_POOL = isMobile ? 64 : 96
    const sprayGeo = new T.OctahedronGeometry(0.32, 0)
    sprayGeo.scale(0.52, 2.25, 0.52)
    const sprayMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false })
    const sprayMesh = new T.InstancedMesh(sprayGeo, sprayMat, SPRAY_POOL)
    sprayMesh.frustumCulled = false
    const zeroMat = new T.Matrix4().makeScale(0, 0, 0)
    const inkDropCol = new T.Color(0x0d0e11)
    const foamDropCol = new T.Color(0xf1eee7)
    const sigDropCol = new T.Color(0xc7da58)
    const spraySlots = Array.from({ length: SPRAY_POOL }, (_, idx) => {
        sprayMesh.setMatrixAt(idx, zeroMat)
        sprayMesh.setColorAt(idx, idx % 3 === 0 ? inkDropCol : foamDropCol)
        return {
            active: false,
            pos: new T.Vector3(),
            vel: new T.Vector3(),
            age: 0,
            maxAge: 0.62,
            scale: 1
        }
    })
    sprayMesh.instanceMatrix.needsUpdate = true
    if (sprayMesh.instanceColor) sprayMesh.instanceColor.needsUpdate = true
    parent.add(sprayMesh)
    let sprayCursor = 0
    let sprayAccum = 0

    function emitSprayDroplet(originPos, rightVec, fwdVec, side, speedNorm) {
        const idx = sprayCursor
        sprayCursor = (sprayCursor + 1) % SPRAY_POOL
        const slot = spraySlots[idx]
        slot.active = true
        slot.age = 0
        slot.maxAge = 0.45 + Math.random() * 0.36
        slot.scale = 0.62 + Math.random() * 0.85
        slot.pos.set(
            originPos.x + rightVec.x * side * (4.1 + Math.random() * 2.4) - fwdVec.x * (2.6 + Math.random() * 2.8),
            Math.max(0.8, originPos.y * 0.18 + Math.random() * 1.1),
            originPos.z + rightVec.z * side * (4.1 + Math.random() * 2.4) - fwdVec.z * (2.6 + Math.random() * 2.8)
        )
        const lat = (18 + Math.random() * 24) * side * (0.75 + speedNorm * 0.55)
        const up = (7.5 + Math.random() * 14) * (0.7 + speedNorm * 0.5)
        const back = -(22 + Math.random() * 28) * speedNorm
        slot.vel.set(
            rightVec.x * lat + fwdVec.x * back,
            up,
            rightVec.z * lat + fwdVec.z * back
        )
        const rPick = Math.random()
        sprayMesh.setColorAt(idx, rPick < 0.28 ? inkDropCol : (rPick < 0.86 ? foamDropCol : sigDropCol))
        if (sprayMesh.instanceColor) sprayMesh.instanceColor.needsUpdate = true
    }

    // -----------------------------------------------------------------------
    // 8. Shimmering Silver-White Ink Mist Particles (1 Points draw call)
    // -----------------------------------------------------------------------
    const MIST_COUNT = isMobile ? 240 : 420
    const mistPos = new Float32Array(MIST_COUNT * 3)
    const mistCol = new Float32Array(MIST_COUNT * 3)
    for (let i = 0; i < MIST_COUNT; i++) {
        mistPos[i * 3] = (rand() - 0.5) * 1450
        mistPos[i * 3 + 1] = 4 + rand() * 190
        mistPos[i * 3 + 2] = -340 + (rand() - 0.5) * 1450
        const c = new T.Color(rand() < 0.65 ? 0xf1eee7 : rand() < 0.88 ? 0x96958c : 0x11110f)
        mistCol[i * 3] = c.r; mistCol[i * 3 + 1] = c.g; mistCol[i * 3 + 2] = c.b
    }
    const mistGeo = new T.BufferGeometry()
    mistGeo.setAttribute('position', new T.BufferAttribute(mistPos, 3))
    mistGeo.setAttribute('color', new T.BufferAttribute(mistCol, 3))
    const mistMesh = new T.Points(
        mistGeo,
        new T.PointsMaterial({ size: 2.5, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.52, depthWrite: false })
    )
    parent.add(mistMesh)

    // -----------------------------------------------------------------------
    // 9. Luminous Chalk-and-Gold Meridian Return Aperture (2 draw calls)
    // -----------------------------------------------------------------------
    const RETURN_POS = new T.Vector3(0, 24, 132)
    const returnGroup = new T.Group()
    returnGroup.position.copy(RETURN_POS)
    returnGroup.lookAt(0, 20, 0)
    parent.add(returnGroup)

    const retParts = []
    retParts.push(new T.TorusGeometry(16.5, 1.4, 10, 44))
    for (const side of [-1, 1]) {
        const pillar = new T.BoxGeometry(2.8, 38, 4.2)
        pillar.translate(side * 18.2, 0, 0)
        retParts.push(pillar)
    }
    returnGroup.add(new T.Mesh(mergeGeometries(T, retParts), chalkTrimMat))

    const retPortalMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false
    })
    const retPortalNode = Fn(() => {
        const r = positionLocal.xy.length()
        const nr = clamp(r.div(15.2), float(0.0), float(1.0))
        const swirl = sin(r.mul(1.2).sub(tslTime.mul(2.6))).mul(0.5).add(0.5)
        const deepVoid = vec3(0.02, 0.03, 0.065)
        const goldRim = vec3(0.92, 0.72, 0.42)
        const chalkEdge = vec3(0.95, 0.94, 0.91)
        const rim = smoothstep(float(0.66), float(0.96), nr)
        const col = mix(mix(deepVoid, goldRim, swirl.mul(0.32)), mix(goldRim, chalkEdge, swirl.mul(0.45)), rim.mul(0.9))
        const alpha = float(1.0).sub(smoothstep(float(0.92), float(1.0), nr))
        return vec4(col, alpha.mul(0.92))
    })()
    retPortalMat.colorNode = retPortalNode.rgb
    retPortalMat.opacityNode = retPortalNode.a
    returnGroup.add(new T.Mesh(new T.CircleGeometry(15.4, 44), retPortalMat))

    // -----------------------------------------------------------------------
    // Calligraphic Seal Awakening & Sea-Skimming Physics
    // -----------------------------------------------------------------------
    function awakenSeal(idx) {
        const seal = SEAL_DEFS[idx]
        if (!seal || seal.awakened) return false
        seal.awakened = true
        wave.emit(seal.pos)
        const awakenedCount = SEAL_DEFS.filter(s => s.awakened).length
        awakenTarget = awakenedCount / SEAL_DEFS.length

        sealHaloMesh.setColorAt(idx, sealAwakeCol)
        if (sealHaloMesh.instanceColor) sealHaloMesh.instanceColor.needsUpdate = true

        const isFinal = awakenedCount >= SEAL_DEFS.length
        audio.inkGate(awakenedCount - 1, isFinal)
        haptics.slipstream()
        onSparks(seal.pos, isFinal ? 0xc7da58 : 0xf1eee7, isFinal ? 42 : 26, 16, 54, 0.9)
        if (onSealAwaken) onSealAwaken({ seal, awakenedCount, total: SEAL_DEFS.length, isFinal })

        if (isFinal && !fullyAwakened) {
            fullyAwakened = true
            haptics.overdrive()
            if (onInkSeaAwakened) onInkSeaAwakened()
        } else {
            onToast(`CALLIGRAPHIC SEAL ${awakenedCount}/3 AWAKENED · ${seal.name.toUpperCase()}`)
        }
        return true
    }

    function clearSpray() {
        stroke.clear()
        for (let i = 0; i < SPRAY_POOL; i++) {
            spraySlots[i].active = false
            sprayMesh.setMatrixAt(i, zeroMat)
        }
        sprayMesh.instanceMatrix.needsUpdate = true
        skimCharge = 0
    }

    function update(dt, time, pilot, kinematics, { paused = false, nowMs = performance.now() } = {}) {
        skyGroup.position.copy(pilot.position)
        mistMesh.rotation.y += dt * 0.002

        // Smoothly animate uInkAwaken sumi brushwork veins
        awakenCurrent += (awakenTarget - awakenCurrent) * Math.min(1, dt * 1.4)
        uInkAwaken.value = awakenCurrent

        // Soft non-punitive floor cushion above the living ink swells (y >= 4.5 m)
        if (!paused) {
            if (pilot.position.y < 7.2) {
                const cushion = (7.2 - pilot.position.y) / 2.7
                kinematics.velocity.y += cushion * 34 * dt
                if (kinematics.pitch < -0.08) {
                    kinematics.pitch += (0 - kinematics.pitch) * Math.min(1, dt * 4.5)
                }
            }
            if (pilot.position.y < 4.5) {
                pilot.position.y = 4.5
                if (kinematics.velocity.y < 0) kinematics.velocity.y = 0
            }
        }

        const liveSpeed = Math.max(kinematics.speed, kinematics.velocity.length())
        const altitude = pilot.position.y

        // Update ocean shader ship-proximity wake uniforms
        uShipPos.value.copy(pilot.position)
        uShipDir.value.copy(kinematics.velocity.lengthSq() > 0.01 ? kinematics.velocity : kinematics.forward)
        uShipSpeed.value = liveSpeed
        uShipHeight.value = altitude

        // Sea-skimming Brushstroke Surge & liquid-ink spray plumes (y < 22m at speed)
        const isSkimming = !paused && altitude < 22.0 && liveSpeed > 34
        stroke.update(dt, pilot.position, isSkimming)
        wave.advance(dt)
        if (isSkimming) {
            const prox = Math.max(0, Math.min(1, (22.0 - altitude) / 16.0))
            const spdNorm = Math.max(0.3, Math.min(1.4, liveSpeed / 110))
            skimCharge = Math.min(1, skimCharge + dt * (0.55 + prox * 0.65))
            // Smooth Brushstroke Surge speed acceleration while skimming the liquid waves
            kinematics.addExternalBoost(18 * dt * (0.6 + prox) * 6, 92 + prox * 74)

            // Emit twin pooled ink & chalk-foam spray plumes off the swells
            sprayAccum += dt * (24 + prox * 34) * spdNorm
            while (sprayAccum >= 1) {
                sprayAccum -= 1
                emitSprayDroplet(pilot.position, kinematics.right, kinematics.forward, -1, spdNorm)
                emitSprayDroplet(pilot.position, kinematics.right, kinematics.forward, 1, spdNorm)
            }

            if (nowMs - lastSkimAudioMs > 950 && prox > 0.32) {
                lastSkimAudioMs = nowMs
                audio.inkSkim(0.45 + prox * 0.55)
            }
            if (skimCharge > 0.72 && nowMs - lastSkimToastMs > 9500) {
                lastSkimToastMs = nowMs
                onToast('BRUSHSTROKE SURGE · SKIMMING THE INK SEA')
            }
        } else {
            skimCharge = Math.max(0, skimCharge - dt * 0.9)
        }

        // Animate pooled liquid-ink & chalk-foam spray droplets
        let sprayDirty = false
        for (let i = 0; i < SPRAY_POOL; i++) {
            const sp = spraySlots[i]
            if (!sp.active) continue
            sprayDirty = true
            sp.age += dt
            const p = sp.age / sp.maxAge
            if (p >= 1 || sp.pos.y < -1.5) {
                sp.active = false
                sprayMesh.setMatrixAt(i, zeroMat)
            } else {
                sp.vel.y -= 42 * dt
                sp.pos.addScaledVector(sp.vel, dt)
                dummy.position.copy(sp.pos)
                dummy.rotation.set(sp.age * 3.5, sp.age * 2.4, 0)
                dummy.scale.setScalar(sp.scale * (1 - p * 0.85))
                dummy.updateMatrix()
                sprayMesh.setMatrixAt(i, dummy.matrix)
            }
        }
        if (sprayDirty) sprayMesh.instanceMatrix.needsUpdate = true

        inkSimTime = time
        // Buoyant wake-tilting floating Ink-Drop Monoliths (Rapier when active, sine bob fallback)
        const useRapier = Boolean(physics && physics.isRapier())
        for (let i = 0; i < DROP_DEFS.length; i++) {
            const d = DROP_DEFS[i]
            if (d.wakeCooldown > 0) d.wakeCooldown = Math.max(0, d.wakeCooldown - dt)

            if (useRapier && d.rb) {
                const tr = d.rb.translation()
                const qr = d.rb.rotation()
                d.livePos.set(tr.x, tr.y, tr.z)
                d.bobOffset = tr.y - d.pos.y
                tmpDropQuat.set(qr.x, qr.y, qr.z, qr.w)
                tmpDropUp.copy(worldUp).applyQuaternion(tmpDropQuat)
                d.tiltRad = Math.acos(T.MathUtils.clamp(tmpDropUp.y, -1, 1))

                tmpDropSpin.setFromAxisAngle(worldUp, time * 0.14 * (i % 2 ? 1 : -1))
                dummy.position.copy(d.livePos)
                dummy.quaternion.copy(tmpDropQuat).multiply(tmpDropSpin)
                dummy.scale.setScalar(d.sc)
                dummy.updateMatrix()
                dropBodyMesh.setMatrixAt(i, dummy.matrix)

                dummy.quaternion.copy(tmpDropQuat)
                dummy.rotation.x += Math.sin(time * 0.4 + d.phase) * 0.22
                dummy.rotation.y += time * 0.32
                dummy.rotation.z += Math.cos(time * 0.35 + d.phase) * 0.18
                dummy.updateMatrix()
                dropRingMesh.setMatrixAt(i, dummy.matrix)
            } else {
                const bob = Math.sin(time * d.freq + d.phase) * 3.4
                d.livePos.set(d.pos.x, d.pos.y + bob, d.pos.z)
                d.bobOffset = bob
                d.tiltRad = 0
                dummy.position.copy(d.livePos)
                dummy.rotation.set(0, time * 0.14 * (i % 2 ? 1 : -1), 0)
                dummy.scale.setScalar(d.sc)
                dummy.updateMatrix()
                dropBodyMesh.setMatrixAt(i, dummy.matrix)

                dummy.rotation.set(Math.sin(time * 0.4 + d.phase) * 0.22, time * 0.32, Math.cos(time * 0.35 + d.phase) * 0.18)
                dummy.updateMatrix()
                dropRingMesh.setMatrixAt(i, dummy.matrix)
            }
        }
        dropBodyMesh.instanceMatrix.needsUpdate = true
        dropRingMesh.instanceMatrix.needsUpdate = true

        // Breathe Calligraphic Seal halos & detect pass-through
        for (let i = 0; i < SEAL_DEFS.length; i++) {
            const s = SEAL_DEFS[i]
            s.surgeCooldown = Math.max(0, s.surgeCooldown - dt)
            dummy.position.copy(s.pos)
            dummy.lookAt(s.lookAt)
            const pulse = s.awakened ? (1.04 + Math.sin(time * 2.8 + i) * 0.045) : (0.98 + Math.sin(time * 1.5 + i) * 0.025)
            dummy.scale.setScalar(pulse)
            dummy.updateMatrix()
            sealHaloMesh.setMatrixAt(i, dummy.matrix)

            if (!paused) {
                const dist = pilot.position.distanceTo(s.pos)
                if (dist < 25) {
                    if (!s.awakened) awakenSeal(i)
                    else if (s.surgeCooldown <= 0) wave.emit(s.pos)
                    if (s.surgeCooldown <= 0) {
                        s.surgeCooldown = 3.2
                        kinematics.addExternalBoost(64, 155)
                        audio.inkSkim(1.0)
                        onSparks(pilot.position, 0xf1eee7, 16, 12, 38, 0.7)
                    }
                }
            }
        }
        sealHaloMesh.instanceMatrix.needsUpdate = true

        return {
            awakenValue: awakenCurrent,
            awakenedCount: SEAL_DEFS.filter(s => s.awakened).length,
            totalSeals: SEAL_DEFS.length,
            fullyAwakened,
            skimIntensity: skimCharge,
            altitude,
            returnDist: pilot.position.distanceTo(RETURN_POS)
        }
    }

    function getInkDropState(idx = 0) {
        const d = DROP_DEFS[idx]
        if (!d) return null
        return {
            idx: d.idx,
            pos: d.livePos.toArray().map(v => +v.toFixed(2)),
            bobOffset: +d.bobOffset.toFixed(3),
            tiltRad: +d.tiltRad.toFixed(4),
            tiltDeg: +(d.tiltRad * 180 / Math.PI).toFixed(2),
            hasRapierBody: Boolean(d.rb)
        }
    }

    const waypoints = [
        ...SEAL_DEFS.map(s => ({
            id: s.id,
            edition: s.edition,
            name: s.name,
            get subtitle() { return s.awakened ? 'Awakened · Brushstroke Surge Seal' : s.subtitle },
            p: s.pos,
            get accent() { return s.awakened ? '#c7da58' : '#e8e6de' },
            get awakened() { return s.awakened }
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
    function getWaypoints() { return waypoints }

    function setMistVisible(visible) {
        mistMesh.visible = Boolean(visible)
    }

    return {
        uInkAwaken,
        SEAL_DEFS,
        DROP_DEFS,
        RETURN_POS,
        SPAWN_POS: new T.Vector3(0, 15, -40),
        getSimTime: () => inkSimTime,
        awakenSeal,
        clearSpray,
        update,
        setMistVisible,
        getInkDropState,
        getWaypoints,
        getState: () => ({
            awakenedCount: SEAL_DEFS.filter(s => s.awakened).length,
            totalSeals: SEAL_DEFS.length,
            fullyAwakened,
            awakenValue: +awakenCurrent.toFixed(2),
            skimCharge: +skimCharge.toFixed(2),
            maxDropTiltDeg: +Math.max(...DROP_DEFS.map(d => d.tiltRad * 180 / Math.PI)).toFixed(2)
        })
    }
}

// Two ridgelines share one mesh. Both tessellation budgets sample the same
// continuous profile. A second frequency adds the fractured peaks above it.
function addCliffs(T, parent, isMobile, wash) {
    const count = isMobile ? 256 : 512
    const rows = isMobile ? 6 : 10
    const ridges = [0, 1].map(layer => {
        const geo = new T.PlaneGeometry(1, 1, count, rows)
        const attr = geo.attributes.position
        for (let x = 0; x <= count; x++) {
            const a = x * Math.PI * 2 / count
            const t = a + 2.62 * layer
            const ridge = 0.48 + 0.22 * Math.cos(t * 9) + 0.14 * Math.sin(t * 21)
                + 0.09 * Math.cos(t * 38) + 0.04 * Math.sin(t * 79) + 0.025 * Math.cos(t * 115)
            for (let y = 0; y <= rows; y++) {
                const f = y / rows
                const r = 668 + layer * 435 + Math.sin(t * 13) * 38 + Math.cos(t * 36) * 22
                    + f * f * 158 + Math.sin(a * 57 + f * 18) * 6
                const height = Math.pow(Math.max(0.025, ridge), 1.55) * (layer ? 680 : 328)
                const h = height * f - 18 * (1 - f)
                attr.setXYZ(y * (count + 1) + x, r * Math.sin(a), h, r * Math.cos(a) - 340)
            }
        }
        geo.computeVertexNormals()
        return geo
    })
    const mat = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, fog: false })
    mat.colorNode = Fn(() => {
        const wp = positionWorld
        const pool = wash(wp.xz.mul(0.0034).add(wp.y.mul(0.00072)))
        const washLine = wash(vec2(wp.x.add(wp.z).mul(0.021), wp.y.mul(0.003)))
        const tint = normalWorld.x.mul(0.36).add(pool.mul(0.52)).add(washLine.mul(0.32))
        const slate = mix(vec3(0.022, 0.034, 0.042), vec3(0.265, 0.3, 0.34), tint)
        const aerial = smoothstep(float(460), float(1410), length(wp.sub(cameraPosition)))
        const bank = exp(max(wp.y.add(pool.mul(96)).sub(34), float(0)).mul(-0.016))
        return mix(slate, vec3(0.84, 0.77, 0.68), mix(bank, float(1), aerial))
    })()
    parent.add(new T.Mesh(mergeGeometries(T, ridges), mat))
}

// Twin eddies follow the actual path, including sideways drift. The strip
// borrows the ocean's displacement graph so it rides the moving swells.
function createWake(T, parent, isMobile, positionNode, wash) {
    const n = isMobile ? 48 : 80
    const geo = new T.PlaneGeometry(1, 1, 1, n - 1)
    const pos = geo.attributes.position.setUsage(T.DynamicDrawUsage)
    const tex = geo.attributes.uv.setUsage(T.DynamicDrawUsage)
    const mat = new T.MeshBasicNodeMaterial({
        transparent: true, side: T.DoubleSide, depthWrite: false, fog: false
    })
    mat.forceSinglePass = true
    mat.positionNode = positionNode
    mat.colorNode = vec3(1.1, 1.04, 0.81)
    mat.opacityNode = Fn(() => {
        const age = uv().y
        const distance = abs(uv().x.sub(0.5)).mul(2)
        const foam = wash(vec2(uv().x.mul(2.4), age.mul(1.8)))
        const line = exp(abs(distance.sub(0.5).sub(foam.mul(0.38))).mul(-11))
        return line.mul(smoothstep(float(0), float(0.05), age)).mul(float(1).sub(age)).mul(0.9)
    })()
    const strip = new T.Mesh(geo, mat)
    strip.frustumCulled = false
    strip.position.z = -340
    strip.visible = false
    parent.add(strip)
    const points = Array.from({ length: n }, () => new T.Vector3())
    const ages = new Float32Array(n)
    let count = 0
    const lifespan = 2.3
    return {
        clear() {
            strip.visible = false
            count = 0
        },
        update(dt, p, active) {
            for (let i = 0; i < count; i++) ages[i] += dt
            while (count && ages[count - 1] >= lifespan) count--
            if (active && (!count || p.distanceToSquared(points[0]) >= 9)) {
                // A new descent starts a fresh stroke, without bridging air travel.
                if (count && (ages[0] > 0.25 || points[0].distanceToSquared(p) > 900)) count = 0
                count = Math.min(n, count + 1)
                for (let i = count - 1; i > 0; i--) {
                    points[i].copy(points[i - 1])
                    ages[i] = ages[i - 1]
                }
                points[0].copy(p)
                ages[0] = 0
            }
            strip.visible = count >= 2
            if (!strip.visible) return
            for (let i = 0; i < count; i++) {
                const a = points[Math.max(0, i - 1)], b = points[Math.min(count - 1, i + 1)]
                const dx = b.x - a.x, dz = b.z - a.z
                const age = ages[i] / lifespan
                const w = (6.5 + age * 49) / Math.max(0.01, Math.hypot(dx, dz))
                const q = points[i]
                for (let j = 0; j < 2; j++) {
                    const offset = j ? w : -w
                    pos.setXYZ(2 * i + j, q.x + dz * offset, 0.32, q.z - dx * offset + 340)
                    tex.setXY(2 * i + j, j, age)
                }
            }
            geo.setDrawRange(0, 6 * (count - 1))
            pos.needsUpdate = tex.needsUpdate = true
        }
    }
}
