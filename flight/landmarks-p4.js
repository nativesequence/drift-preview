// Phase 4 Showpiece Landmarks for DRIFT MONOLITH (Meridian Frontier):
// 5. SIGNAL FORGE CITADEL (Southeast): Obsidian, champagne-brass & matte Bone-porcelain orbital kiln,
//    TSL luminous hearth ripples, Generative Signature Composer (Form / Chord / Palette),
//    48-instance 12s rising generative light sculpture, and Shared Sky sig sync (honest Local vs Global).
// 6. SENTINEL KINETIC ARENA (Southwest): Sculptural kinetic precision stadium with 6 pooled Kinetic
//    Precision Ring Gates, 3-draw-call instanced evasive Kinetic Drones + Wave 3+ Golden-Halo Sovereign
//    Resonator, pure-flight Drift/Ring disarm alongside cannons/missiles, and chain-core Gold Overdrive.
import {
    Fn,
    abs,
    clamp,
    cos,
    float,
    max,
    mix,
    positionLocal,
    pow,
    sin,
    smoothstep,
    time as tslTime,
    uniform,
    uv,
    vec3,
    vec4
} from 'three/tsl'

export const FORGE_FORMS = [
    { id: 'helix', label: 'Helix', desc: 'Double-stranded golden spiral rising along the kiln spire' },
    { id: 'crown', label: 'Crown', desc: 'Expanding multi-tiered cathedral halos of light' },
    { id: 'lattice', label: 'Lattice', desc: 'Rotating sacred geodesic diamond matrix' }
]

export const FORGE_CHORDS = [
    { id: 'lydian', label: 'C Lydian', desc: 'Luminous floating harmonic bloom' },
    { id: 'dorian', label: 'D Dorian', desc: 'Warm architectural resonance' },
    { id: 'aeolian', label: 'A Aeolian', desc: 'Deep contemplative celestial chord' }
]

export const FORGE_PALETTES = [
    { id: 'gold', label: 'Solar Gold', hexA: 0xffd56b, hexB: 0xe69848, cssA: '#ffd56b', cssB: '#e69848' },
    { id: 'cyan', label: 'Porcelain Cyan', hexA: 0x8be8ff, hexB: 0xf1eee7, cssA: '#8be8ff', cssB: '#f1eee7' },
    { id: 'signal', label: 'Signal Lime', hexA: 0xc7da58, hexB: 0x8be8ff, cssA: '#c7da58', cssB: '#8be8ff' }
]

export const DEFAULT_FORGE_SIG = { form: 'helix', chord: 'lydian', palette: 'gold' }

export function sanitizeForgeSig(raw) {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_FORGE_SIG }
    const form = FORGE_FORMS.some(f => f.id === raw.form) ? raw.form : 'helix'
    const chord = FORGE_CHORDS.some(c => c.id === raw.chord) ? raw.chord : 'lydian'
    const palette = FORGE_PALETTES.some(p => p.id === raw.palette) ? raw.palette : 'gold'
    return { form, chord, palette }
}

export function getForgeSigMeta(sig) {
    const clean = sanitizeForgeSig(sig)
    const form = FORGE_FORMS.find(f => f.id === clean.form) || FORGE_FORMS[0]
    const chord = FORGE_CHORDS.find(c => c.id === clean.chord) || FORGE_CHORDS[0]
    const palette = FORGE_PALETTES.find(p => p.id === clean.palette) || FORGE_PALETTES[0]
    return {
        ...clean,
        formLabel: form.label,
        chordLabel: chord.label,
        paletteLabel: palette.label,
        paletteObj: palette,
        summary: `${form.label} · ${chord.label} · ${palette.label}`
    }
}

// Lightweight non-indexed BufferGeometry merger to keep multi-part monuments draw-call lean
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
// LANDMARK 5 (SOUTHEAST): SIGNAL FORGE CITADEL - Generative Sculpture Hearth
// Merged static masonry, two instanced moving parts and one pooled bloom
// ===========================================================================
const LOCAL_FORGE_KEY = 'tu-drift-local-echoes-v2'
const EQUIPPED_SIG_KEY = 'tu-drift-forge-sig-v1'
const SCULPTURE_COUNT = 48
const SCULPTURE_DURATION = 12.0

export function createForgeSystem(T, parent, {
    FORGE_POS,
    overdriveU,
    obsidianMat,
    brassMat,
    audio,
    haptics,
    onFlow,
    onUnlock,
    onExplosion,
    onSparks,
    onToast,
    onRecordSignal,
    onConfirmSignal
}) {
    let localEchoes = 0
    let globalForgeCount = null
    let globalForgeLive = false
    let pendingSignal = null
    let nextSendMs = 0
    let equippedSig = { ...DEFAULT_FORGE_SIG }

    try {
        const saved = parseInt(localStorage.getItem(LOCAL_FORGE_KEY) || '', 10)
        if (!Number.isNaN(saved) && saved >= 0) localEchoes = saved
        const savedSig = JSON.parse(localStorage.getItem(EQUIPPED_SIG_KEY) || 'null')
        if (savedSig) equippedSig = sanitizeForgeSig(savedSig)
    } catch {}

    const group = new T.Group()
    group.position.copy(FORGE_POS)
    parent.add(group)

    // 1. Merged Obsidian Orbital Kiln Chassis (1 draw call)
    const obsParts = []
    const basePlinth = new T.CylinderGeometry(11.5, 15.2, 5.4, 8)
    basePlinth.translate(0, -1.2, 0)
    obsParts.push(basePlinth)

    const hearthBowl = new T.CylinderGeometry(10.6, 8.8, 3.2, 8)
    hearthBowl.translate(0, 2.8, 0)
    obsParts.push(hearthBowl)

    const upperRing = new T.TorusGeometry(13.8, 0.72, 8, 8)
    upperRing.rotateX(Math.PI / 2)
    upperRing.translate(0, 14.2, 0)
    obsParts.push(upperRing)

    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        const pillar = new T.BoxGeometry(2.2, 22.5, 3.1)
        pillar.rotateX(0.18)
        pillar.translate(0, 10.2, -13.2)
        pillar.rotateY(a)
        obsParts.push(pillar)

        const foot = new T.BoxGeometry(3.4, 3.4, 7.6)
        foot.translate(0, -1.2, -14.8)
        foot.rotateY(a)
        obsParts.push(foot)
    }
    for (let i = 0; i < 7; i++) {
        const r = 21 - 2.2 * i
        obsParts.push(new T.CylinderGeometry(r, r - 1.8, 3, 24).translate(0, -5.5 - i * 3.5, 0))
    }
    const obsMesh = new T.Mesh(mergeGeometries(T, obsParts), obsidianMat)
    group.add(obsMesh)

    // 2. Merged Matte Bone-Porcelain Acoustic Kiln Baffles (1 draw call)
    const boneMat = new T.MeshStandardMaterial({
        color: 0xf1eee7,
        emissive: 0x1b1812,
        emissiveIntensity: 0.18,
        metalness: 0.1,
        roughness: 0.36
    })
    const boneParts = []
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2
        const baffle = new T.BoxGeometry(1.15, 16.5, 4.6)
        baffle.rotateZ(0.12)
        baffle.translate(10.4, 9.2, 0)
        baffle.rotateY(a)
        boneParts.push(baffle)

        const crownFin = new T.BoxGeometry(4.2, 1.05, 1.35)
        crownFin.translate(10.2, 18.0, 0)
        crownFin.rotateY(a)
        boneParts.push(crownFin)
    }
    const innerStep = new T.CylinderGeometry(7.2, 8.6, 1.2, 16)
    innerStep.translate(0, 4.4, 0)
    boneParts.push(innerStep)
    const boneMesh = new T.Mesh(mergeGeometries(T, boneParts), boneMat)
    group.add(boneMesh)

    // The outer kiln is a hinged corona. A bloom tilts its twelve ceramic
    // leaves outward in sequence, exposing each luminous palette inlay.
    const leafCount = 12
    const leafParts = [new T.CylinderGeometry(0.65, 2.1, 26, 5).scale(1.42, 1, 0.8).translate(0, 13, 0)]
    for (let i = 0; i < 3; i++) {
        leafParts.push(new T.CylinderGeometry(2.2, 2.2, 0.38, 6).translate(0, 1 + i * 1.8, 0))
    }
    const leaves = new T.InstancedMesh(mergeGeometries(T, leafParts), boneMat, leafCount)
    const seams = new T.InstancedMesh(mergeGeometries(T, [
        new T.ConeGeometry(0.64, 18, 5).rotateX(-0.039).translate(0, 17, 1.09),
        new T.OctahedronGeometry(1.12).scale(1, 2.7, 1).translate(0, 28, 0)
    ]), new T.MeshBasicMaterial({ color: 0xffffff }), leafCount)
    for (const mesh of [leaves, seams]) {
        mesh.boundingSphere = new T.Sphere(new T.Vector3(), 62)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    }
    group.add(leaves, seams)
    const leafPivot = new T.Object3D()
    let leavesDirty = true

    // 3. Merged Champagne-Brass Sculptural Loom (1 draw call, rotates smoothly)
    const loomParts = []
    const outerHoop = new T.TorusGeometry(11.2, 0.24, 8, 48)
    outerHoop.rotateX(Math.PI / 2.2)
    loomParts.push(outerHoop)
    const crossHoop = new T.TorusGeometry(8.4, 0.18, 8, 44)
    crossHoop.rotateY(Math.PI / 3)
    loomParts.push(crossHoop)
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2
        const needle = new T.CylinderGeometry(0.08, 0.22, 11.5, 6)
        needle.rotateZ(Math.PI / 2)
        needle.translate(7.4, 0, 0)
        needle.rotateY(a)
        loomParts.push(needle)
    }
    const loomMesh = new T.Mesh(mergeGeometries(T, loomParts), brassMat)
    loomMesh.position.y = 11.2
    group.add(loomMesh)

    // Palette & flare uniforms driving TSL hearth ripples & spire shaft
    const palInit = getForgeSigMeta(equippedSig).paletteObj
    const uColA = uniform(new T.Color(palInit.hexA))
    const uColB = uniform(new T.Color(palInit.hexB))
    const uFlare = uniform(0.0)

    // 4. TSL Luminous Hearth Ripples Crucible Disc (1 draw call)
    const hearthMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const hearthNode = Fn(() => {
        const r = positionLocal.xy.length()
        const nr = clamp(r.div(11.4), float(0.0), float(1.0))
        const wave1 = sin(r.mul(2.1).sub(tslTime.mul(3.4))).mul(0.5).add(0.5)
        const wave2 = cos(r.mul(3.9).sub(tslTime.mul(5.2))).mul(0.5).add(0.5)
        const rings = pow(max(float(0.0001), wave1.mul(0.65).add(wave2.mul(0.35))), float(2.2))
        const core = float(1.0).sub(smoothstep(float(0.0), float(0.42), nr))
        const edgeFade = float(1.0).sub(smoothstep(float(0.76), float(1.0), nr))
        const col = mix(uColB, uColA, rings.mul(0.65).add(core.mul(0.35)))
        const boost = float(1.0).add(uFlare.mul(1.6)).add(overdriveU.mul(0.5))
        const alpha = edgeFade.mul(rings.mul(0.52).add(core.mul(0.58))).mul(float(0.65).add(uFlare.mul(0.35)))
        return vec4(col.mul(boost), clamp(alpha, float(0.0), float(0.95)))
    })()
    hearthMat.colorNode = hearthNode.rgb
    hearthMat.opacityNode = hearthNode.a
    const hearthDisc = new T.Mesh(new T.CircleGeometry(11.4, 48), hearthMat)
    hearthDisc.rotation.x = -Math.PI / 2
    hearthDisc.position.y = 5.25
    group.add(hearthDisc)

    // 5. Hovering Crucible Gem (1 draw call)
    const coreMat = new T.MeshBasicMaterial({ color: palInit.hexA, wireframe: true })
    const forgeCore = new T.Mesh(new T.OctahedronGeometry(3.4, 1), coreMat)
    forgeCore.position.y = 11.2
    group.add(forgeCore)

    // 6. TSL Resonance Spire Shaft (1 draw call)
    const beamMat = new T.MeshBasicNodeMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const beamNode = Fn(() => {
        const u = uv()
        const hFade = smoothstep(float(0.0), float(0.1), u.y).mul(float(1.0).sub(smoothstep(float(0.45), float(1.0), u.y)))
        const ripple = sin(u.y.mul(26.0).sub(tslTime.mul(6.5))).mul(0.5).add(0.5)
        const col = mix(uColA, uColB, u.y.mul(0.7).add(ripple.mul(0.3)))
        const filament = sin(u.x.mul(Math.PI * 8).add(u.y.mul(42)).sub(tslTime.mul(2))).mul(0.5).add(0.5)
        const alpha = hFade.mul(float(0.055).add(uFlare.mul(0.21)).add(overdriveU.mul(0.12)))
            .mul(float(0.08).add(ripple.mul(0.32)).add(filament.mul(0.6)))
        return vec4(col.mul(float(1.0).add(uFlare.mul(1.2))), alpha)
    })()
    beamMat.colorNode = beamNode.rgb
    beamMat.opacityNode = beamNode.a
    const forgeBeam = new T.Mesh(new T.CylinderGeometry(0.7, 2, 300, 14, 1, true), beamMat)
    forgeBeam.position.y = 156
    group.add(forgeBeam)

    // 7. Honest Local vs Verified Global Status Plaque (1 draw call)
    const forgeCanvas = document.createElement('canvas')
    forgeCanvas.width = 512
    forgeCanvas.height = 196
    const forgeCtx = forgeCanvas.getContext('2d')
    const forgeTex = new T.CanvasTexture(forgeCanvas)
    forgeTex.colorSpace = T.SRGBColorSpace

    let lastForgedMeta = getForgeSigMeta(equippedSig)

    function redrawSign() {
        const isLive = globalForgeLive && typeof globalForgeCount === 'number'
        const shownCount = isLive ? globalForgeCount : localEchoes
        forgeCtx.clearRect(0, 0, 512, 196)
        forgeCtx.fillStyle = 'rgba(11, 13, 18, 0.92)'
        forgeCtx.strokeStyle = isLive ? 'rgba(199, 218, 88, 0.88)' : 'rgba(217, 161, 102, 0.82)'
        forgeCtx.lineWidth = 4
        forgeCtx.beginPath()
        forgeCtx.roundRect(10, 10, 492, 176, 22)
        forgeCtx.fill()
        forgeCtx.stroke()
        forgeCtx.fillStyle = isLive ? '#c7da58' : '#e6a868'
        forgeCtx.font = '600 18px ui-monospace, monospace'
        forgeCtx.textAlign = 'center'
        forgeCtx.fillText(isLive ? 'SIGNAL FORGE · GLOBAL ECHOES' : 'SIGNAL FORGE · LOCAL ECHOES', 256, 44)
        forgeCtx.fillStyle = '#f1eee7'
        forgeCtx.font = '700 54px ui-monospace, monospace'
        forgeCtx.fillText(shownCount.toLocaleString(), 256, 106)
        forgeCtx.fillStyle = lastForgedMeta.paletteObj.cssA
        forgeCtx.font = '600 14px ui-monospace, monospace'
        forgeCtx.fillText(lastForgedMeta.summary.toUpperCase(), 256, 138)
        forgeCtx.fillStyle = 'rgba(241, 238, 231, 0.62)'
        forgeCtx.font = '500 13px ui-monospace, monospace'
        forgeCtx.fillText(isLive ? 'SHARED SKY · VERIFIED RELAY' : 'PERSONAL HEARTH · LOCAL STORAGE', 256, 166)
        forgeTex.needsUpdate = true
    }
    redrawSign()

    const forgeSign = new T.Mesh(
        new T.PlaneGeometry(23, 8.8),
        new T.MeshBasicMaterial({ map: forgeTex, transparent: true, side: T.DoubleSide })
    )
    forgeSign.position.y = 33
    forgeSign.renderOrder = 3 // Keep the shaft behind the translucent counter.
    group.add(forgeSign)

    // 8. Rising Generative Light Sculpture Pool (1 InstancedMesh draw call; visible=false when idle!)
    const sculptGeo = new T.OctahedronGeometry(1.55, 0)
    sculptGeo.scale(0.62, 2.55, 0.62)
    const sculptMat = new T.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const sculptMesh = new T.InstancedMesh(sculptGeo, sculptMat, SCULPTURE_COUNT)
    sculptMesh.frustumCulled = false
    sculptMesh.visible = false
    const dummy = new T.Object3D()
    const colA = new T.Color(palInit.hexA)
    const colB = new T.Color(palInit.hexB)
    const tmpCol = new T.Color()
    for (let i = 0; i < SCULPTURE_COUNT; i++) {
        dummy.scale.setScalar(0)
        dummy.updateMatrix()
        sculptMesh.setMatrixAt(i, dummy.matrix)
        sculptMesh.setColorAt(i, colA)
    }
    sculptMesh.instanceMatrix.needsUpdate = true
    if (sculptMesh.instanceColor) sculptMesh.instanceColor.needsUpdate = true
    group.add(sculptMesh)

    // Active rising sculpture state (12s bloom)
    let bloomActive = false
    let bloomAge = 0
    let bloomSig = { ...equippedSig }
    let flareLevel = 0

    function syncVisualPalette(sig) {
        const meta = getForgeSigMeta(sig)
        uColA.value.setHex(meta.paletteObj.hexA)
        uColB.value.setHex(meta.paletteObj.hexB)
        leavesDirty = true
        coreMat.color.setHex(meta.paletteObj.hexA)
        colA.setHex(meta.paletteObj.hexA)
        colB.setHex(meta.paletteObj.hexB)
    }

    function setSignature(partial) {
        equippedSig = sanitizeForgeSig({ ...equippedSig, ...partial })
        try { localStorage.setItem(EQUIPPED_SIG_KEY, JSON.stringify(equippedSig)) } catch {}
        lastForgedMeta = getForgeSigMeta(equippedSig)
        syncVisualPalette(equippedSig)
        redrawSign()
        return lastForgedMeta
    }

    function cycleSignaturePart(part) {
        const list = part === 'form' ? FORGE_FORMS : part === 'chord' ? FORGE_CHORDS : FORGE_PALETTES
        const idx = list.findIndex(x => x.id === equippedSig[part])
        const next = list[(idx + 1) % list.length]
        return setSignature({ [part]: next.id })
    }

    function launchSculpture(sig, { fromRemote = false } = {}) {
        const meta = getForgeSigMeta(sig || equippedSig)
        bloomSig = { form: meta.form, chord: meta.chord, palette: meta.palette }
        bloomActive = true
        bloomAge = 0
        flareLevel = 1.0
        lastForgedMeta = meta
        syncVisualPalette(bloomSig)
        redrawSign()

        // Tint sculpture instances smoothly along the chosen palette
        for (let i = 0; i < SCULPTURE_COUNT; i++) {
            const frac = i / Math.max(1, SCULPTURE_COUNT - 1)
            tmpCol.copy(colA).lerp(colB, (i % 2 === 0 ? frac * 0.6 : 0.4 + frac * 0.6))
            sculptMesh.setColorAt(i, tmpCol)
        }
        if (sculptMesh.instanceColor) sculptMesh.instanceColor.needsUpdate = true
        sculptMesh.visible = true

        const origin = FORGE_POS.clone().add(new T.Vector3(0, 12, 0))
        onExplosion(origin, {
            color: meta.paletteObj.hexA,
            radius: fromRemote ? 16 : 13,
            count: fromRemote ? 36 : 30,
            impulse: 20,
            intensity: fromRemote ? 0.68 : 0.56
        })
        onSparks(origin, meta.paletteObj.hexB, 28, 16, 58, 0.92)
        audio.forgeSculptureBloom(meta.chord, fromRemote ? 0.82 : 1.0)
    }

    function ignite(sharedSky) {
        const meta = getForgeSigMeta(equippedSig)
        localEchoes++
        try { localStorage.setItem(LOCAL_FORGE_KEY, String(localEchoes)) } catch {}
        onFlow(1, 90)
        onUnlock('forge_ignite')
        haptics.slipstream()

        launchSculpture(equippedSig, { fromRemote: false })
        // A successful socket write is not an acknowledgement. Save every
        // creation locally first. Only a matching echo can promote the entry.
        const entry = onRecordSignal?.({
            form: meta.form, chord: meta.chord, palette: meta.palette,
            mode: 'local', count: localEchoes
        })
        const now = performance.now()
        if (pendingSignal && now - pendingSignal.sentAt > 8000) pendingSignal = null
        const sentLive = !pendingSignal && now >= nextSendMs && sharedSky?.sendForgeEcho(equippedSig)
        if (sentLive) {
            nextSendMs = now + 2500 // Matches the Worker and local relay.
            pendingSignal = { id: entry?.id, sig: { ...equippedSig }, sentAt: now }
        }
        redrawSign()
        if (sentLive) {
            onToast(`SIGNAL FORGED · ${meta.formLabel.toUpperCase()} (${meta.chordLabel.toUpperCase()}) · SENDING`)
        } else {
            onToast(`SCULPTURE FORGED · ${meta.formLabel.toUpperCase()} · LOCAL #${localEchoes.toLocaleString()}`)
        }
        return meta
    }

    function syncRemoteStatus({ count, live, verified }) {
        globalForgeLive = Boolean(live && verified && Number.isSafeInteger(count) && count >= 0)
        if (globalForgeLive) globalForgeCount = count
        if (!live) pendingSignal = null
        redrawSign()
    }

    function handleRemoteEcho({ count, isSelf, sig, verified }) {
        if (!verified || !Number.isSafeInteger(count) || count < 1) return
        globalForgeLive = true
        globalForgeCount = count
        if (sig) {
            lastForgedMeta = getForgeSigMeta(sig)
        }
        redrawSign()
        if (isSelf) {
            const pending = pendingSignal
            if (pending && sig && sig.form === pending.sig.form && sig.chord === pending.sig.chord && sig.palette === pending.sig.palette) {
                if (pending.id) onConfirmSignal?.(pending.id, count)
                pendingSignal = null
            }
            onToast(`GLOBAL ECHO VERIFIED · #${count.toLocaleString()} · ${lastForgedMeta.formLabel.toUpperCase()}`)
        } else {
            launchSculpture(sig || equippedSig, { fromRemote: true })
            onToast(`SHARED SKY · ${lastForgedMeta.formLabel.toUpperCase()} BLOOM · ECHO #${count.toLocaleString()}`)
        }
    }

    function update(dt, rawDt, time, camera) {
        loomMesh.rotation.y += dt * 0.52
        loomMesh.rotation.x = Math.sin(time * 0.7) * 0.22
        forgeCore.rotation.y += dt * (1.2 + flareLevel * 2.5)
        forgeCore.rotation.z = Math.cos(time * 0.9) * 0.28
        const coreScale = 1.0 + Math.sin(time * 2.4) * 0.08 + flareLevel * 0.35
        forgeCore.scale.setScalar(coreScale)

        if (flareLevel > 0) {
            flareLevel = Math.max(0, flareLevel - rawDt * 0.42)
        }
        uFlare.value = flareLevel
        if (bloomActive || leavesDirty) {
            leavesDirty = false
            for (let i = 0; i < leafCount; i++) {
                const a = i * Math.PI * 2 / leafCount
                const t = Math.max(0, bloomAge - (i % 4) * 0.12)
                const reveal = bloomActive ? Math.min(1, t * 1.7, Math.max(0, SCULPTURE_DURATION - bloomAge)) : 0
                const opening = 0.22 + reveal * (haptics.reducedMotion ? 0.52 : 1.1 + Math.sin(t * 2 + a) * 0.12)
                leafPivot.position.set(Math.sin(a) * 17, -4.5, Math.cos(a) * 17)
                leafPivot.rotation.set(opening, a, 0.13, 'YXZ')
                leafPivot.scale.y = i % 2 ? 0.82 : 1
                leafPivot.updateMatrix()
                leaves.setMatrixAt(i, leafPivot.matrix)
                seams.setMatrixAt(i, leafPivot.matrix)
                seams.setColorAt(i, tmpCol.copy(i % 2 ? colA : colB).multiplyScalar(0.8 + reveal))
            }
            leaves.instanceMatrix.needsUpdate = true
            seams.instanceMatrix.needsUpdate = true
            seams.instanceColor.needsUpdate = true
        }
        forgeSign.lookAt(camera.position)

        // Update 12-second rising generative light sculpture
        if (bloomActive) {
            bloomAge += dt
            const p = bloomAge / SCULPTURE_DURATION
            if (p >= 1) {
                bloomActive = false
                sculptMesh.visible = false
                syncVisualPalette(equippedSig)
                lastForgedMeta = getForgeSigMeta(equippedSig)
                redrawSign()
                return
            }
            const env = Math.sin(Math.min(1, p / 0.12) * Math.PI * 0.5) * (1 - Math.max(0, (p - 0.76) / 0.24))
            const rise = p * 142
            const spin = bloomAge * 1.15
            const form = bloomSig.form

            for (let i = 0; i < SCULPTURE_COUNT; i++) {
                const f = i / SCULPTURE_COUNT
                let x = 0, y = 12, z = 0
                let sx = 1, sy = 1, sz = 1

                if (form === 'helix') {
                    // Counter-winding twin DNA ribbon spiral ascending the kiln spire
                    const strand = i % 2 === 0 ? 1 : -1
                    const idxInStrand = Math.floor(i / 2)
                    const sf = idxInStrand / (SCULPTURE_COUNT / 2)
                    const ang = sf * Math.PI * 5.0 + spin * strand + (strand < 0 ? Math.PI : 0)
                    const rad = 8.5 + Math.sin(sf * Math.PI) * 14.5 + p * 8.0
                    x = Math.cos(ang) * rad
                    z = Math.sin(ang) * rad
                    y = 10 + sf * 58 + rise * 0.78
                    const sc = (0.75 + Math.sin(bloomAge * 4 + i) * 0.22) * env
                    sx = sc * 1.1
                    sy = sc * 1.45
                    sz = sc * 1.1
                    dummy.rotation.set(0.35 * strand, -ang, 0.52 * strand)
                } else if (form === 'crown') {
                    // Expanding 3-tier royal cathedral halos climbing upward
                    const tier = i % 3
                    const idxInTier = Math.floor(i / 3)
                    const perTier = SCULPTURE_COUNT / 3
                    const ang = (idxInTier / perTier) * Math.PI * 2 + spin * (tier === 1 ? -0.7 : 0.7)
                    const rad = (10 + tier * 9.5) * (0.65 + p * 1.35)
                    x = Math.cos(ang) * rad
                    z = Math.sin(ang) * rad
                    y = 14 + tier * 16 + rise * (0.7 + tier * 0.14) + Math.sin(ang * 4 + bloomAge * 3) * 3.2
                    const sc = (0.85 + tier * 0.18) * env
                    sx = sc * 0.9
                    sy = sc * (1.85 - tier * 0.2)
                    sz = sc * 0.9
                    dummy.rotation.set(0.18 * (tier - 1), -ang, 0)
                } else {
                    // Lattice: rotating geodesic crystalline matrix blooming radially
                    const layer = Math.floor(i / 12) // 0..3
                    const slot = i % 12
                    const phi = Math.acos(1 - 2 * ((slot + 0.5) / 12))
                    const theta = Math.PI * (1 + Math.sqrt(5)) * slot + spin * (layer % 2 === 0 ? 0.65 : -0.65)
                    const rad = (11 + layer * 6.8) * (0.72 + Math.sin(p * Math.PI) * 0.95)
                    x = Math.sin(phi) * Math.cos(theta) * rad
                    y = 22 + Math.cos(phi) * rad * 0.85 + rise * 0.65
                    z = Math.sin(phi) * Math.sin(theta) * rad
                    const sc = (0.9 + Math.cos(bloomAge * 3.5 + layer) * 0.2) * env
                    sx = sc * 1.25
                    sy = sc * 1.25
                    sz = sc * 1.25
                    dummy.rotation.set(phi + bloomAge * 0.8, theta, layer * 0.5)
                }

                dummy.position.set(x, y, z)
                dummy.scale.set(sx, sy, sz)
                dummy.updateMatrix()
                sculptMesh.setMatrixAt(i, dummy.matrix)
            }
            sculptMesh.instanceMatrix.needsUpdate = true
            sculptMat.opacity = Math.max(0.05, Math.min(0.95, env * 0.95))
        }
    }

    return {
        group,
        getSignature: () => getForgeSigMeta(equippedSig),
        setSignature,
        cycleSignaturePart,
        ignite,
        launchSculpture,
        syncRemoteStatus,
        handleRemoteEcho,
        update,
        getState: () => ({
            localEchoes,
            globalForgeCount,
            globalForgeLive,
            beamFlare: +flareLevel.toFixed(2),
            signature: { ...equippedSig },
            bloomActive,
            bloomAge: +bloomAge.toFixed(2),
            bloomForm: bloomSig.form
        })
    }
}

// ===========================================================================
// LANDMARK 6 (SOUTHWEST): SENTINEL KINETIC ARENA - Precision Flight Stadium
// The arena, gate lights, ships and core shells are instanced per set
// ===========================================================================
const MAX_DRONES = 8
const KINETIC_RING_COUNT = 6
const CORE_COUNT = 6

export function createArenaSystem(T, parent, {
    ARENA_POS,
    obsidianMat,
    physics = null,
    audio,
    haptics,
    onFlow,
    onUnlock,
    onDiscovery,
    onExplosion,
    onSparks,
    onToast,
    onBoost,
    onShake
}) {
    const group = new T.Group()
    parent.add(group)

    const dummy = new T.Object3D()
    const zeroDummy = new T.Object3D()
    zeroDummy.scale.set(0, 0, 0)
    zeroDummy.updateMatrix()

    // -----------------------------------------------------------------------
    // 1. Six Kinetic Precision Ring Gates (2 InstancedMesh draw calls)
    // -----------------------------------------------------------------------
    const ringDefs = []
    for (let i = 0; i < KINETIC_RING_COUNT; i++) {
        const a = (i / KINETIC_RING_COUNT) * Math.PI * 2
        const nextA = ((i + 1) / KINETIC_RING_COUNT) * Math.PI * 2
        const rad = i % 2 === 0 ? 54 : 42
        const nextRad = (i + 1) % 2 === 0 ? 54 : 42
        const yOff = Math.sin(a * 2) * 16
        const nextY = Math.sin(nextA * 2) * 16
        const pos = new T.Vector3(ARENA_POS.x + Math.cos(a) * rad, ARENA_POS.y + yOff, ARENA_POS.z + Math.sin(a) * rad)
        const lookAt = new T.Vector3(ARENA_POS.x + Math.cos(nextA) * nextRad, ARENA_POS.y + nextY, ARENA_POS.z + Math.sin(nextA) * nextRad)
        ringDefs.push({
            id: `aring-${i}`,
            label: `KINETIC GATE 0${i + 1}`,
            pos,
            lookAt,
            cooldown: 0,
            pulse: 0,
            lit: false,
            overdriveTimer: 0
        })
    }

    const ringChassis = [new T.TorusGeometry(10.8, 0.58, 6, 12)]
    const ringLamps = [new T.TorusGeometry(9.9, 0.22, 6, 36)]
    for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3
        ringChassis.push(new T.BoxGeometry(2.6, 1.3, 4.1).translate(11.6, 0, 0).rotateZ(a))
        ringLamps.push(new T.BoxGeometry(1.6, 0.75, 4.25).translate(11.2, 0, 0).rotateZ(a))
    }
    const ringOuterMesh = new T.InstancedMesh(mergeGeometries(T, ringChassis), obsidianMat, KINETIC_RING_COUNT)
    const ringInnerMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
    const ringInnerMesh = new T.InstancedMesh(mergeGeometries(T, ringLamps), ringInnerMat, KINETIC_RING_COUNT)
    const ringColCyan = new T.Color(0x69e2ff)
    const ringColGold = new T.Color(0xffd56b)
    const ringColPulse = new T.Color(0xc7da58)
    const tmpCol = new T.Color()

    ringDefs.forEach((r, i) => {
        dummy.position.copy(r.pos)
        dummy.lookAt(r.lookAt)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        ringOuterMesh.setMatrixAt(i, dummy.matrix)
        ringInnerMesh.setMatrixAt(i, dummy.matrix)
        ringInnerMesh.setColorAt(i, ringColCyan)
    })
    ringOuterMesh.instanceMatrix.needsUpdate = true
    ringInnerMesh.instanceMatrix.needsUpdate = true
    if (ringInnerMesh.instanceColor) ringInnerMesh.instanceColor.needsUpdate = true
    group.add(ringOuterMesh, ringInnerMesh)

    // Stepped, open-sided amphitheatre. Each sector corresponds to the
    // gate directly above. Flying all six illuminates the entire stadium.
    const tiers = []
    const rails = []
    const arc = Math.PI / 3
    for (let tier = 0; tier < 4; tier++) {
        const radius = 61 + tier * 6
        const height = -42 + tier * 4
        const sweep = arc * 0.82
        tiers.push(new T.CylinderGeometry(radius + 2, radius + 2, 3.3, 22, 1, true,
            Math.PI / 2 - sweep / 2, sweep).translate(0, height, 0))
        tiers.push(new T.RingGeometry(radius - 2.3, radius + 2, 22, 1, -sweep / 2, sweep)
            .rotateX(-Math.PI / 2).translate(0, height + 1.65, 0))
        rails.push(new T.TorusGeometry(radius + 2, 0.29, 5, 22, sweep)
            .rotateZ(-sweep / 2).rotateX(-Math.PI / 2).translate(0, height + 1.7, 0))
    }
    for (let side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
            const h = 22 - j * 4
            const z = side * (32 - j * 3.4)
            tiers.push(new T.BoxGeometry(4.8, h, 2.5).translate(72, -30 + h * 0.5, z))
            rails.push(new T.BoxGeometry(5, 1.5, 2.7).translate(72, -30 + h, z))
        }
    }
    const stands = new T.InstancedMesh(mergeGeometries(T, tiers),
        new T.MeshStandardMaterial({ color: 0x625873, metalness: 0.52, roughness: 0.34, side: T.DoubleSide }),
        KINETIC_RING_COUNT)
    const edgeLights = new T.InstancedMesh(mergeGeometries(T, rails),
        new T.MeshBasicMaterial({ color: 0xffffff }), KINETIC_RING_COUNT)
    for (let i = 0; i < KINETIC_RING_COUNT; i++) {
        dummy.position.copy(ARENA_POS)
        dummy.rotation.set(0, -i * arc, 0)
        dummy.updateMatrix()
        stands.setMatrixAt(i, dummy.matrix)
        edgeLights.setMatrixAt(i, dummy.matrix)
    }
    group.add(stands, edgeLights)
    let litGates = 0
    let circuits = 0
    let celebration = 0
    const idleLamps = new T.Color(0x386790)

    function lightGate(ring) {
        if (ring.lit) return false
        ring.lit = true
        litGates++
        if (litGates < KINETIC_RING_COUNT) return false
        litGates = 0
        circuits++
        celebration = 2
        for (const gate of ringDefs) {
            gate.lit = false
            gate.overdriveTimer = 10
            gate.pulse = 1
            onSparks(gate.pos, 0xffd56b, 8, 14, 48, 0.62)
        }
        onFlow(2, 360, false)
        return true
    }

    // -----------------------------------------------------------------------
    // 2. Reactive Kinetic Drones + Wave 3+ Sovereign Resonator (3 InstancedMesh draws)
    // -----------------------------------------------------------------------
    const hullParts = []
    hullParts.push(new T.OctahedronGeometry(2.5, 0))
    const wingL = new T.BoxGeometry(4.8, 0.42, 1.5)
    wingL.rotateZ(0.28)
    wingL.translate(-2.4, 0.15, 0.2)
    hullParts.push(wingL)
    const wingR = new T.BoxGeometry(4.8, 0.42, 1.5)
    wingR.rotateZ(-0.28)
    wingR.translate(2.4, 0.15, 0.2)
    hullParts.push(wingR)
    const droneHullGeo = mergeGeometries(T, hullParts)

    const droneHullMesh = new T.InstancedMesh(
        droneHullGeo,
        new T.MeshStandardMaterial({ color: 0x1a2232, metalness: 0.85, roughness: 0.22 }),
        MAX_DRONES
    )
    const droneEyeMesh = new T.InstancedMesh(
        new T.SphereGeometry(1.15, 12, 10).translate(0, 0, 2.1),
        new T.MeshBasicMaterial({ color: 0xffffff }),
        MAX_DRONES
    )
    const droneHaloMesh = new T.InstancedMesh(
        new T.TorusGeometry(4.25, 0.22, 8, 32),
        new T.MeshBasicMaterial({ color: 0xffffff }),
        MAX_DRONES
    )
    droneHullMesh.frustumCulled = false
    droneEyeMesh.frustumCulled = false
    droneHaloMesh.frustumCulled = false
    group.add(droneHullMesh, droneEyeMesh, droneHaloMesh)

    const colCoral = new T.Color(0xff4c65)
    const colCyan = new T.Color(0x69e2ff)
    const colSovereignGold = new T.Color(0xffd56b)
    const colSovereignCore = new T.Color(0xfff1b8)

    const drones = []
    let wave = 1
    let waveTotal = 5
    let waveCleared = 0
    let pendingRespawnAt = 0
    let ringDisarms = 0

    function syncDroneColors() {
        for (let i = 0; i < MAX_DRONES; i++) {
            const d = drones[i]
            if (!d) {
                droneEyeMesh.setColorAt(i, colCoral)
                droneHaloMesh.setColorAt(i, colCyan)
                continue
            }
            if (d.isSovereign) {
                droneEyeMesh.setColorAt(i, d.hp > 1 ? colSovereignCore : colCoral)
                droneHaloMesh.setColorAt(i, d.hp > 1 ? colSovereignGold : colCoral)
            } else {
                droneEyeMesh.setColorAt(i, colCoral)
                droneHaloMesh.setColorAt(i, colCyan)
            }
        }
        if (droneEyeMesh.instanceColor) droneEyeMesh.instanceColor.needsUpdate = true
        if (droneHaloMesh.instanceColor) droneHaloMesh.instanceColor.needsUpdate = true
    }

    function spawnWave(waveNum = wave) {
        wave = Math.max(1, waveNum | 0)
        waveCleared = 0
        pendingRespawnAt = 0
        drones.length = 0

        const hasSovereign = wave >= 3
        const count = wave === 1 ? 5 : 6
        waveTotal = count

        for (let i = 0; i < count; i++) {
            const isSovereign = hasSovereign && i === 0
            const angle = (i / count) * Math.PI * 2
            const radius = isSovereign ? 28 : 34 + (i % 3) * 14
            const height = isSovereign ? 16 : ((i % 2) * 2 - 1) * (9 + (i % 3) * 7)
            const pos = new T.Vector3(
                ARENA_POS.x + Math.cos(angle) * radius,
                ARENA_POS.y + height,
                ARENA_POS.z + Math.sin(angle) * radius
            )
            drones.push({
                slot: i,
                id: `drone-${wave}-${i}`,
                isSovereign,
                hp: isSovereign ? 2 : 1,
                alive: true,
                angle,
                radius,
                height,
                speed: (isSovereign ? 0.56 : 0.44 + Math.min(0.45, wave * 0.08)) * (i % 2 === 0 ? 1 : -1),
                pos,
                evadeOffset: new T.Vector3(),
                evadeVel: new T.Vector3(),
                evadeCooldown: 0,
                disarmCooldown: 0,
                spin: Math.random() * Math.PI * 2
            })
        }
        for (let i = count; i < MAX_DRONES; i++) {
            droneHullMesh.setMatrixAt(i, zeroDummy.matrix)
            droneEyeMesh.setMatrixAt(i, zeroDummy.matrix)
            droneHaloMesh.setMatrixAt(i, zeroDummy.matrix)
        }
        syncDroneColors()
        droneHullMesh.instanceMatrix.needsUpdate = true
        droneEyeMesh.instanceMatrix.needsUpdate = true
        droneHaloMesh.instanceMatrix.needsUpdate = true
    }
    spawnWave(1)

    // -----------------------------------------------------------------------
    // 3. Six Volatile Plasma Cores (2 InstancedMesh draws) + Pooled Chain Ring (1 draw when active)
    // -----------------------------------------------------------------------
    const coreCageMesh = new T.InstancedMesh(
        mergeGeometries(T, [new T.TorusGeometry(2.55, 0.45, 5, 6),
            new T.TorusGeometry(2.55, 0.45, 5, 6).rotateY(Math.PI / 2)]),
        new T.MeshStandardMaterial({ color: 0x2a1d22, emissive: 0x4a1610, emissiveIntensity: 0.65, metalness: 0.78, roughness: 0.28 }),
        CORE_COUNT
    )
    const coreGlowMesh = new T.InstancedMesh(
        new T.OctahedronGeometry(1.9, 0),
        new T.MeshBasicMaterial({ color: 0xff7048 }),
        CORE_COUNT
    )
    group.add(coreCageMesh, coreGlowMesh)

    const cores = []
    for (let i = 0; i < CORE_COUNT; i++) {
        const a = (i / CORE_COUNT) * Math.PI * 2
        const home = ARENA_POS.clone().add(new T.Vector3(Math.cos(a) * 22, i % 2 === 0 ? 5.5 : -5.5, Math.sin(a) * 22))
        cores.push({
            slot: i,
            id: `core-${i}`,
            pos: home.clone(),
            home,
            alive: true,
            respawnAt: 0,
            batted: false,
            battedUntil: 0,
            igniteAt: 0,
            byMissile: false,
            batCooldown: 0,
            rb: null
        })
    }
    let billiardDetonations = 0
    let lastSimTime = 0

    function batCore(core, velVec, time = lastSimTime, { announce = false } = {}) {
        if (!core || !core.alive || !core.rb || !physics?.isRapier()) return false
        core.rb.setEnabled(true)
        core.rb.wakeUp()
        core.rb.setLinvel({ x: velVec.x, y: velVec.y, z: velVec.z }, true)
        core.rb.setAngvel({
            x: (Math.random() - 0.5) * 6,
            y: (Math.random() - 0.5) * 6,
            z: (Math.random() - 0.5) * 6
        }, true)
        core.batted = true
        core.battedUntil = time + 5.2
        core.batCooldown = 0.5
        onSparks(core.pos, 0xff9b4a, 16, 16, 54, 0.42)
        audio.kineticPulse(false)
        haptics.nearMiss()
        if (announce) onToast('PLASMA CORE BATTED · PINBALL LIVE')
        return true
    }

    function onShipHitCore(core, shipVel, point, relSpeed, pan, allowAudio, time = lastSimTime) {
        if (!core || !core.alive || core.batCooldown > 0) return
        const spd = Math.sqrt(shipVel.x * shipVel.x + shipVel.y * shipVel.y + shipVel.z * shipVel.z)
        const boostSpd = Math.min(185, Math.max(58, spd * 1.45 + 48))
        if (spd > 2) {
            batCore(core, {
                x: (shipVel.x / spd) * boostSpd,
                y: (shipVel.y / spd) * boostSpd,
                z: (shipVel.z / spd) * boostSpd
            }, time)
        } else {
            const dx = core.pos.x - point.x
            const dy = core.pos.y - point.y
            const dz = core.pos.z - point.z
            const len = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.001
            batCore(core, { x: (dx / len) * 65, y: (dy / len) * 65, z: (dz / len) * 65 }, time)
        }
    }

    function applyExplosionWave(origin, radius, impulse, time = lastSimTime) {
        if (!physics?.isRapier()) return
        for (let i = 0; i < cores.length; i++) {
            const c = cores[i]
            if (!c.alive || !c.rb || !c.rb.isEnabled()) continue
            const dist = c.pos.distanceTo(origin)
            if (dist >= 34 && dist < radius * 4.5) {
                const factor = (1 - dist / (radius * 4.5)) * Math.max(48, impulse * 1.25)
                tmpTo.copy(c.pos).sub(origin).normalize().multiplyScalar(factor)
                batCore(c, tmpTo, time)
            }
        }
    }

    // Pooled Chain-Reaction Shockwave Torus Ring (0 idle draws!)
    const shockMat = new T.MeshBasicMaterial({
        color: 0xffd56b,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: T.AdditiveBlending
    })
    const shockRing = new T.Mesh(new T.TorusGeometry(1, 0.08, 8, 48), shockMat)
    shockRing.rotation.x = Math.PI / 2
    shockRing.visible = false
    group.add(shockRing)
    let shockAge = 0
    let shockActive = false
    let shockMaxScale = 62

    // Pooled Kinetic Pulse beam line (visual arc from ring/ship to disarmed target; 0 idle draws)
    const pulsePts = new Float32Array(6)
    const pulseGeo = new T.BufferGeometry()
    pulseGeo.setAttribute('position', new T.BufferAttribute(pulsePts, 3))
    const pulseMat = new T.LineBasicMaterial({ color: 0xc7da58, transparent: true, opacity: 0.9, depthWrite: false })
    const pulseLine = new T.Line(pulseGeo, pulseMat)
    pulseLine.visible = false
    pulseLine.frustumCulled = false
    group.add(pulseLine)
    let pulseAge = 0

    function fireVisualPulse(fromPos, toPos, colorHex = 0xc7da58) {
        pulsePts[0] = fromPos.x; pulsePts[1] = fromPos.y; pulsePts[2] = fromPos.z
        pulsePts[3] = toPos.x; pulsePts[4] = toPos.y; pulsePts[5] = toPos.z
        pulseGeo.getAttribute('position').needsUpdate = true
        pulseMat.color.setHex(colorHex)
        pulseMat.opacity = 0.95
        pulseLine.visible = true
        pulseAge = 0.28
    }

    function damageDrone(drone, { byMissile = false, byKinetic = false, time = 0 } = {}) {
        if (!drone || !drone.alive) return false
        drone.hp--
        if (drone.hp > 0) {
            // Sovereign Resonator gold phase shield shattered!
            syncDroneColors()
            onFlow(1, 140)
            onSparks(drone.pos, 0xffd56b, 30, 20, 74, 0.55)
            audio.kineticPulse(true)
            haptics.nearMiss()
            onShake(0.45, 1.5)
            onToast('SOVEREIGN SHIELD SHATTERED · ONE MORE HIT')
            return true
        }

        drone.alive = false
        droneHullMesh.setMatrixAt(drone.slot, zeroDummy.matrix)
        droneEyeMesh.setMatrixAt(drone.slot, zeroDummy.matrix)
        droneHaloMesh.setMatrixAt(drone.slot, zeroDummy.matrix)
        droneHullMesh.instanceMatrix.needsUpdate = true
        droneEyeMesh.instanceMatrix.needsUpdate = true
        droneHaloMesh.instanceMatrix.needsUpdate = true

        waveCleared++
        const pts = drone.isSovereign ? 400 : (byMissile ? 250 : byKinetic ? 220 : 150)
        onFlow(drone.isSovereign ? 2 : 1, pts)
        haptics.nearMiss()
        onExplosion(drone.pos.clone(), {
            color: drone.isSovereign ? 0xffd56b : byKinetic ? 0xc7da58 : 0x69e2ff,
            radius: drone.isSovereign ? 26 : 18,
            count: drone.isSovereign ? 38 : 26,
            impulse: 44,
            intensity: drone.isSovereign ? 1.2 : 0.95
        })
        if (byMissile) onUnlock('missile_hit')
        if (byKinetic) {
            ringDisarms++
            onDiscovery('spec_kinetic_ring')
        }
        if (drone.isSovereign) {
            onToast(`SOVEREIGN RESONATOR NEUTRALIZED · +${pts}`)
        }
        if (waveCleared >= waveTotal) {
            onUnlock('wave_clear')
            const nextWave = wave + 1
            pendingRespawnAt = time + 2.4
            onToast(nextWave >= 3
                ? `WAVE ${wave} CLEARED · WAVE ${nextWave} SOVEREIGN INBOUND`
                : `ARENA CLEARED · WAVE ${nextWave} INCOMING`)
        }
        return true
    }

    function detonateCore(core, { isChain = false, byMissile = false, byBilliard = false, time = 0 } = {}) {
        if (!core || !core.alive) return false
        core.alive = false
        core.igniteAt = 0
        core.batted = false
        core.respawnAt = time + 14
        if (core.rb) {
            core.rb.setEnabled(false)
            core.rb.setLinvel({ x: 0, y: 0, z: 0 }, false)
            core.rb.setAngvel({ x: 0, y: 0, z: 0 }, false)
        }
        coreCageMesh.setMatrixAt(core.slot, zeroDummy.matrix)
        coreGlowMesh.setMatrixAt(core.slot, zeroDummy.matrix)
        coreCageMesh.instanceMatrix.needsUpdate = true
        coreGlowMesh.instanceMatrix.needsUpdate = true

        if (byBilliard) {
            billiardDetonations++
            onFlow(2, 280)
            onDiscovery('spec_kinetic_ring')
            onToast('BILLIARD DETONATION · FLOW +2')
        } else {
            onFlow(1, isChain ? 160 : 110)
        }
        onUnlock('first_boom')
        if (isChain) onUnlock('chain_boom')
        if (byMissile) onUnlock('missile_hit')
        haptics.monolithShatter()

        const origin = core.pos.clone()
        onExplosion(origin, { color: byBilliard ? 0xffd56b : 0xff6b3d, radius: 26, count: 32, impulse: 64, intensity: 1.18 })

        // Pooled Arena chain shockwave torus ring
        shockRing.position.copy(origin)
        shockRing.scale.setScalar(2)
        shockRing.visible = true
        shockAge = 0
        shockActive = true
        shockMaxScale = 64

        // Flip nearby Kinetic Precision Rings into 10s Gold Overdrive!
        let flipped = 0
        for (let i = 0; i < ringDefs.length; i++) {
            const r = ringDefs[i]
            if (r.pos.distanceTo(origin) < 82) {
                r.overdriveTimer = 10.0
                flipped++
            }
        }
        if (flipped > 0 && !isChain && !byBilliard) {
            onToast(`CHAIN OVERDRIVE · ${flipped} KINETIC RINGS CHARGED GOLD`)
        }

        // Splash damage nearby drones within 28m
        for (const d of drones) {
            if (d.alive && d.pos.distanceTo(origin) < 28) {
                damageDrone(d, { byMissile, byKinetic: true, time })
            }
        }

        // Chain neighboring Volatile Cores within 34m
        for (const other of cores) {
            if (other.alive && !other.igniteAt && other.pos.distanceTo(origin) < 34) {
                other.igniteAt = time + 0.14
                other.byMissile = byMissile
            }
        }
        return true
    }

    const tmpTo = new T.Vector3()
    const tmpSide = new T.Vector3()
    const tmpUp = new T.Vector3(0, 1, 0)

    function update(dt, time, pilotPos, pilotForward, liveSpeed, { driftActive = false, paused = false, pilotVel = null } = {}) {
        lastSimTime = time
        if (pendingRespawnAt > 0 && time >= pendingRespawnAt) {
            spawnWave(wave + 1)
        }

        // Resolve each chain once in simulation time, including slow motion.
        if (!paused) {
            for (const core of cores) {
                if (core.igniteAt && time >= core.igniteAt) {
                    detonateCore(core, { isChain: true, byMissile: core.byMissile, time })
                }
            }
        }
        celebration = Math.max(0, celebration - dt)

        // Update pooled shockwave torus ring
        if (shockActive) {
            shockAge += dt
            const p = shockAge / 0.78
            if (p >= 1) {
                shockActive = false
                shockRing.visible = false
            } else {
                const eased = 1 - Math.pow(1 - p, 3)
                shockRing.scale.setScalar(2 + shockMaxScale * eased)
                shockMat.opacity = (1 - p) * 0.82
            }
        }

        if (pulseAge > 0) {
            pulseAge -= dt
            pulseMat.opacity = Math.max(0, pulseAge / 0.28)
            if (pulseAge <= 0) pulseLine.visible = false
        }

        // 1. Update Kinetic Precision Ring Gates
        let ringsMatrixDirty = false
        let ringsColorDirty = false
        for (let i = 0; i < ringDefs.length; i++) {
            const r = ringDefs[i]
            const wasOverdrive = r.overdriveTimer > 0
            r.cooldown = Math.max(0, r.cooldown - dt)
            r.overdriveTimer = Math.max(0, r.overdriveTimer - dt)
            if (r.pulse > 0 || r.overdriveTimer > 0 || wasOverdrive) {
                r.pulse = Math.max(0, r.pulse - dt * 2.2)
                dummy.position.copy(r.pos)
                dummy.lookAt(r.lookAt)
                const odBreath = r.overdriveTimer > 0 ? Math.sin(time * 5.2 + i) * 0.08 : 0
                dummy.scale.setScalar(1 + r.pulse * 0.28 + odBreath)
                dummy.updateMatrix()
                ringInnerMesh.setMatrixAt(i, dummy.matrix)
                ringsMatrixDirty = true

                if (r.pulse > 0.15) tmpCol.copy(ringColPulse)
                else if (r.overdriveTimer > 0) tmpCol.copy(ringColGold)
                else tmpCol.copy(r.lit ? ringColPulse : ringColCyan)
                ringInnerMesh.setColorAt(i, tmpCol)
                ringsColorDirty = true
            }

            if (!paused && r.cooldown <= 0 && pilotPos.distanceTo(r.pos) < 13.5) {
                const isGold = r.overdriveTimer > 0
                const complete = lightGate(r)
                r.cooldown = 2.6
                r.pulse = 1.0
                onBoost(isGold ? 96 : 68, isGold ? 235 : 195)
                onFlow(isGold ? 2 : 1, isGold ? 180 : 120, false)
                audio.kineticPulse(isGold)
                haptics.slipstream()
                onShake(0.38, 1.4)
                onSparks(r.pos, isGold ? 0xffd56b : 0xc7da58, 22, 18, 66, 0.45)
                onDiscovery('spec_kinetic_ring')

                // Discharge Kinetic Resonance Pulse toward nearest active drone (2 drones if Gold Overdrive) or volatile core!
                const maxTargets = isGold ? 2 : 1
                let hits = 0
                const sortedDrones = drones
                    .filter(d => d.alive)
                    .map(d => ({ d, dist: d.pos.distanceTo(r.pos) }))
                    .filter(x => x.dist < 110)
                    .sort((a, b) => a.dist - b.dist)

                for (const cand of sortedDrones) {
                    if (hits >= maxTargets) break
                    fireVisualPulse(r.pos, cand.d.pos, isGold ? 0xffd56b : 0xc7da58)
                    damageDrone(cand.d, { byKinetic: true, time })
                    hits++
                }
                if (hits === 0) {
                    const nearCore = cores
                        .filter(c => c.alive)
                        .map(c => ({ c, dist: c.pos.distanceTo(r.pos) }))
                        .filter(x => x.dist < 90)
                        .sort((a, b) => a.dist - b.dist)[0]
                    if (nearCore) {
                        fireVisualPulse(r.pos, nearCore.c.pos, 0xffd56b)
                        detonateCore(nearCore.c, { isChain: false, byMissile: false, time })
                        hits++
                    }
                }
                const effect = hits > 0 ? (isGold ? 'GOLD DISARM' : 'DISARM') : 'FLOW SURGE'
                onToast(complete ? 'SIX GATES LIT · GOLD OVERDRIVE 10S'
                    : `${r.label} · ${effect} · ${litGates}/6 LIT`)
            }
        }
        for (let i = 0; i < ringDefs.length; i++) {
            const gate = ringDefs[i]
            const light = celebration > 0 ? ringColGold : gate.lit ? ringColPulse : idleLamps
            edgeLights.setColorAt(i, tmpCol.copy(light).multiplyScalar(1 + gate.pulse + celebration * 0.33))
        }
        edgeLights.instanceColor.needsUpdate = true
        if (ringsMatrixDirty) ringInnerMesh.instanceMatrix.needsUpdate = true
        if (ringsColorDirty && ringInnerMesh.instanceColor) ringInnerMesh.instanceColor.needsUpdate = true

        // 2. Update Evasive Kinetic Drones & Pure-Flight Drift/Near-Miss Disarm
        for (let i = 0; i < drones.length; i++) {
            const d = drones[i]
            if (!d.alive) continue
            d.angle += dt * d.speed
            d.spin += dt * (d.isSovereign ? 2.4 : 1.8)
            d.evadeCooldown = Math.max(0, d.evadeCooldown - dt)
            d.disarmCooldown = Math.max(0, d.disarmCooldown - dt)

            const bx = ARENA_POS.x + Math.cos(d.angle) * d.radius
            const by = ARENA_POS.y + d.height + Math.sin(time * 2.1 + d.angle) * 6.5
            const bz = ARENA_POS.z + Math.sin(d.angle) * d.radius

            // Dynamic evasion when player approaches or aims downrange within 96m
            tmpTo.set(bx - pilotPos.x, by - pilotPos.y, bz - pilotPos.z)
            const distToPilot = tmpTo.length()
            if (!paused && distToPilot < 96 && distToPilot > 6 && d.evadeCooldown <= 0) {
                tmpTo.divideScalar(distToPilot)
                const aimed = tmpTo.dot(pilotForward)
                if (aimed > 0.72 || distToPilot < 44) {
                    tmpSide.crossVectors(tmpTo, tmpUp).normalize()
                    const dirSign = (i % 2 === 0 ? 1 : -1) * (Math.sin(time * 3 + i) >= 0 ? 1 : -1)
                    const impulse = d.isSovereign ? 28 : 22 + Math.min(12, wave * 2)
                    d.evadeVel.addScaledVector(tmpSide, dirSign * impulse)
                    d.evadeVel.y += ((i % 2 === 0 ? 1 : -1) * 9)
                    d.evadeCooldown = d.isSovereign ? 0.95 : 1.25
                }
            }

            d.evadeOffset.addScaledVector(d.evadeVel, dt)
            d.evadeVel.multiplyScalar(Math.exp(-3.2 * dt))
            d.evadeOffset.multiplyScalar(Math.exp(-1.5 * dt))
            if (d.evadeOffset.length() > 26) d.evadeOffset.setLength(26)

            d.pos.set(bx + d.evadeOffset.x, by + d.evadeOffset.y, bz + d.evadeOffset.z)

            // Pure-Flight Precision Disarm: high-speed or drifting fly-by within 17.5m emits a kinetic shock-pulse!
            if (!paused && d.disarmCooldown <= 0 && (driftActive || liveSpeed >= 88) && d.pos.distanceTo(pilotPos) < 17.5) {
                d.disarmCooldown = 0.85
                fireVisualPulse(pilotPos, d.pos, 0xc7da58)
                audio.kineticPulse(driftActive)
                onBoost(32, 130)
                damageDrone(d, { byKinetic: true, time })
                if (!d.alive) continue
            }

            const sc = d.isSovereign ? 1.62 : 1.0
            dummy.position.copy(d.pos)
            dummy.rotation.set(Math.sin(time * 2.2 + i) * 0.2, d.spin, Math.cos(time * 1.9 + i) * 0.25)
            dummy.scale.setScalar(sc)
            dummy.updateMatrix()
            droneHullMesh.setMatrixAt(d.slot, dummy.matrix)
            droneEyeMesh.setMatrixAt(d.slot, dummy.matrix)

            dummy.rotation.set(Math.PI / 2 + Math.sin(time * 2.8 + i) * 0.3, d.spin * 1.4, 0)
            dummy.scale.setScalar(sc * (d.isSovereign ? 1.12 + Math.sin(time * 6) * 0.06 : 1.0))
            dummy.updateMatrix()
            droneHaloMesh.setMatrixAt(d.slot, dummy.matrix)
        }
        droneHullMesh.instanceMatrix.needsUpdate = true
        droneEyeMesh.instanceMatrix.needsUpdate = true
        droneHaloMesh.instanceMatrix.needsUpdate = true

        // 3. Update Volatile Plasma Cores (Physical Pinball in Rapier, classic fallback otherwise)
        const useRapier = Boolean(physics && physics.isRapier())
        for (let i = 0; i < cores.length; i++) {
            const c = cores[i]
            if (c.batCooldown > 0) c.batCooldown = Math.max(0, c.batCooldown - dt)
            if (!c.alive) {
                if (time >= c.respawnAt) {
                    c.alive = true
                    c.batted = false
                    c.pos.copy(c.home)
                    if (useRapier && c.rb) {
                        c.rb.setTranslation({ x: c.home.x, y: c.home.y, z: c.home.z }, false)
                        c.rb.setLinvel({ x: 0, y: 0, z: 0 }, false)
                        c.rb.setAngvel({ x: 0, y: 0, z: 0 }, false)
                        c.rb.setEnabled(true)
                        c.rb.sleep()
                    }
                } else {
                    continue
                }
            }

            if (c.batted && time > c.battedUntil) c.batted = false

            if (useRapier && c.rb && c.rb.isEnabled()) {
                const tr = c.rb.translation()
                const qr = c.rb.rotation()
                const lv = c.rb.linvel()
                c.pos.set(tr.x, tr.y, tr.z)
                const coreSpeed = Math.sqrt(lv.x * lv.x + lv.y * lv.y + lv.z * lv.z)

                // Glancing Drift or high-speed tap bats the core like zero-G pinball
                if (!paused && c.batCooldown <= 0 && c.pos.distanceTo(pilotPos) < (driftActive ? 11.2 : 8.8)) {
                    const velSrc = pilotVel && pilotVel.lengthSq() > 4 ? pilotVel : pilotForward
                    tmpTo.copy(velSrc).normalize().multiplyScalar(Math.min(185, Math.max(60, liveSpeed * 1.45 + 48)))
                    batCore(c, tmpTo, time)
                }

                // Automatic contact detonation when a batted/moving Volatile Core strikes a Sentinel drone or Sovereign!
                if (c.batted || coreSpeed > 14) {
                    let hitDrone = null
                    for (const d of drones) {
                        if (!d.alive) continue
                        const hitDist = d.isSovereign ? 10.2 : 8.2
                        if (c.pos.distanceTo(d.pos) < hitDist) {
                            hitDrone = d
                            break
                        }
                    }
                    if (hitDrone) {
                        fireVisualPulse(c.pos, hitDrone.pos, 0xffd56b)
                        detonateCore(c, { isChain: false, byMissile: false, byBilliard: true, time })
                        if (hitDrone.alive) damageDrone(hitDrone, { byKinetic: true, time })
                        continue
                    }
                }

                dummy.position.copy(c.pos)
                dummy.quaternion.set(qr.x, qr.y, qr.z, qr.w)
                dummy.scale.setScalar(1)
                dummy.updateMatrix()
                coreCageMesh.setMatrixAt(c.slot, dummy.matrix)
                dummy.scale.setScalar(1 + Math.sin(time * 5 + i) * 0.08 + (c.batted ? 0.14 : 0))
                dummy.updateMatrix()
                coreGlowMesh.setMatrixAt(c.slot, dummy.matrix)
            } else {
                dummy.position.copy(c.pos)
                dummy.rotation.set(time * 0.65 + i, time * 1.1 + i, 0)
                dummy.scale.setScalar(1)
                dummy.updateMatrix()
                coreCageMesh.setMatrixAt(c.slot, dummy.matrix)
                dummy.scale.setScalar(1 + Math.sin(time * 5 + i) * 0.08)
                dummy.updateMatrix()
                coreGlowMesh.setMatrixAt(c.slot, dummy.matrix)

                if (!paused && c.pos.distanceTo(pilotPos) < 7.2) {
                    detonateCore(c, { isChain: false, byMissile: false, time })
                }
            }
        }
        coreCageMesh.instanceMatrix.needsUpdate = true
        coreGlowMesh.instanceMatrix.needsUpdate = true
    }

    function testBoltHit(boltPos, time) {
        for (const c of cores) {
            if (c.alive && c.pos.distanceTo(boltPos) < 5.4) {
                detonateCore(c, { isChain: false, byMissile: false, time })
                return true
            }
        }
        for (const d of drones) {
            const hitR = d.isSovereign ? 7.2 : 5.4
            if (d.alive && d.pos.distanceTo(boltPos) < hitR) {
                damageDrone(d, { byMissile: false, byKinetic: false, time })
                return true
            }
        }
        return false
    }

    function testMissileHit(missilePos, time) {
        for (const c of cores) {
            if (c.alive && c.pos.distanceTo(missilePos) < 6.6) {
                detonateCore(c, { isChain: false, byMissile: true, time })
                return true
            }
        }
        for (const d of drones) {
            const hitR = d.isSovereign ? 8.2 : 6.6
            if (d.alive && d.pos.distanceTo(missilePos) < hitR) {
                damageDrone(d, { byMissile: true, byKinetic: false, time })
                return true
            }
        }
        return false
    }

    function getLockCandidates(pushCandidate) {
        for (const d of drones) {
            if (d.alive) pushCandidate(d.isSovereign ? 'sovereign' : 'drone', d.id, d, d.pos)
        }
        for (const c of cores) {
            if (c.alive) pushCandidate('core', c.id, c, c.pos)
        }
    }

    function getCoreState(idx = 0) {
        const c = cores[idx]
        if (!c) return null
        const lv = c.rb ? c.rb.linvel() : { x: 0, y: 0, z: 0 }
        return {
            id: c.id,
            alive: c.alive,
            batted: c.batted,
            pos: c.pos.toArray().map(v => +v.toFixed(2)),
            speed: +Math.sqrt(lv.x * lv.x + lv.y * lv.y + lv.z * lv.z).toFixed(2),
            hasRapierBody: Boolean(c.rb)
        }
    }

    return {
        group,
        drones,
        cores,
        ringDefs,
        onShipHitCore,
        batCore,
        applyExplosionWave,
        update,
        testBoltHit,
        testMissileHit,
        getLockCandidates,
        getCoreState,
        spawnWave,
        detonateCore: (idx, time = 0) => detonateCore(cores[idx], { isChain: false, byMissile: false, time }),
        getState: () => ({
            wave,
            waveCleared,
            waveTotal,
            aliveDrones: drones.filter(d => d.alive).length,
            hasSovereign: drones.some(d => d.alive && d.isSovereign),
            goldRings: ringDefs.filter(r => r.overdriveTimer > 0).length,
            ringDisarms,
            litGates,
            circuits,
            billiardDetonations
        })
    }
}
