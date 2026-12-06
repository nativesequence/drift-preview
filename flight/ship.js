// Shared Things Unimagined "DRIFT" architectural vessel & wingtip ribbon contrails.
// Used in both Orbital Atlas (flight/main.js) and DRIFT MONOLITH (flight/meridian.js).
export function createShip(T, options = {}) {
    const spectral = Boolean(options.spectral)
    const accentHex = options.accentHex ?? 0x8be8ff
    const ship = new T.Group()

    const spectralHullCol = new T.Color(accentHex)
    const spectralTintCol = new T.Color(accentHex).lerp(new T.Color(0xffffff), 0.42)
    const spectralWarmCol = new T.Color(accentHex).lerp(new T.Color(0xf4c892), 0.45)

    const hull = spectral
        ? new T.MeshBasicMaterial({ color: spectralHullCol, transparent: true, opacity: 0.34, wireframe: false, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x161b26, metalness: 0.72, roughness: 0.28, flatShading: true })
    const titanium = spectral
        ? new T.MeshBasicMaterial({ color: spectralTintCol, transparent: true, opacity: 0.48, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x3b4558, metalness: 0.82, roughness: 0.26 })
    const trim = spectral
        ? new T.MeshBasicMaterial({ color: spectralWarmCol, transparent: true, opacity: 0.72, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0xd9a166, metalness: 0.75, roughness: 0.25 })
    const canopyMat = spectral
        ? new T.MeshBasicMaterial({ color: spectralTintCol, transparent: true, opacity: 0.55, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x10293e, emissive: 0x174566, emissiveIntensity: 0.55, metalness: 0.9, roughness: 0.1 })

    function addMesh(geometry, material, x = 0, y = 0, z = 0) {
        const part = new T.Mesh(geometry, material)
        part.position.set(x, y, z)
        ship.add(part)
        return part
    }

    function panel(vertices, indices, material) {
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.Float32BufferAttribute(vertices.flat(), 3))
        geo.setIndex(indices)
        const flat = geo.toNonIndexed()
        flat.computeVertexNormals()
        material.side = T.DoubleSide
        return addMesh(flat, material)
    }

    // Faceted obsidian lifting-body fuselage with razor nose and sculpted dorsal spine
    panel(
        [
            [0, -0.02, -3.75],
            [-0.92, -0.18, 0.78],
            [0, 0.56, 0.52],
            [0.92, -0.18, 0.78],
            [0, -0.32, 1.72],
            [0, 0.18, 1.78]
        ],
        [
            0, 1, 2, 0, 2, 3,
            1, 4, 5, 1, 5, 2,
            2, 5, 3, 3, 5, 4,
            0, 4, 1, 0, 3, 4
        ],
        hull
    )

    // Dorsal champagne-brass meridian rib along the spine
    addMesh(new T.BoxGeometry(0.08, 0.08, 2.35), trim, 0, 0.44, -0.62).rotation.x = 0.17

    // Recessed smoked-glass panoramic canopy
    const canopy = addMesh(new T.SphereGeometry(1, 16, 12), canopyMat, 0, 0.36, -0.68)
    canopy.scale.set(0.42, 0.25, 1.24)

    // Canopy brass collar
    const collar = addMesh(new T.TorusGeometry(0.45, 0.032, 8, 24), trim, 0, 0.25, -0.68)
    collar.rotation.x = Math.PI / 2
    collar.scale.set(1, 2.55, 1)

    ship.userData.trim = trim

    const coreFlames = []
    const haloFlames = []
    const nozzleCores = []
    const strobes = []

    for (const side of [-1, 1]) {
        const x = v => v * side

        // Swept forward-canted obsidian delta wing
        panel(
            [
                [x(0.48), -0.02, -1.95],
                [x(3.05), -0.14, 1.48],
                [x(2.86), -0.17, 1.98],
                [x(0.48), -0.14, 1.05],
                [x(1.08), 0.14, 0.08]
            ],
            [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 0, 3, 2, 2, 1, 0],
            hull
        )

        // Brass leading-edge inlay strip
        panel(
            [
                [x(0.95), 0.15, -0.34],
                [x(2.94), -0.09, 1.45],
                [x(2.58), -0.06, 1.42]
            ],
            [0, 1, 2],
            trim
        )

        // Angled architectural stabilizer fin
        panel(
            [
                [x(0.84), 0.12, 0.35],
                [x(1.42), 0.96, 1.56],
                [x(1.26), 0.16, 1.72]
            ],
            [0, 1, 2],
            trim
        )

        // Recessed titanium engine nacelle
        const pod = addMesh(new T.CylinderGeometry(0.28, 0.38, 1.92, 12), titanium, x(0.92), -0.03, 0.84)
        pod.rotation.x = -Math.PI / 2

        // Concentric brass + titanium exhaust ring
        addMesh(new T.TorusGeometry(0.3, 0.075, 10, 20), titanium, x(0.92), -0.03, 1.8)
        addMesh(new T.TorusGeometry(0.24, 0.025, 8, 20), trim, x(0.92), -0.03, 1.85)

        // Ion core disc
        const coreMat = new T.MeshBasicMaterial({ color: spectral ? 0xd8fbff : 0xcbfaff })
        const core = addMesh(new T.CircleGeometry(0.24, 20), coreMat, x(0.92), -0.03, 1.84)
        nozzleCores.push(core)

        // Inner intense plasma plume
        const innerFlame = addMesh(
            new T.ConeGeometry(0.16, 1, 16, 1, true),
            new T.MeshBasicMaterial({
                color: 0xbaf6ff,
                transparent: true,
                opacity: spectral ? 0.55 : 0.85,
                depthWrite: false,
                blending: T.AdditiveBlending
            }),
            x(0.92),
            -0.03,
            2.2
        )
        innerFlame.rotation.x = Math.PI / 2
        coreFlames.push(innerFlame)

        // Outer translucent ion halo plume
        const outerFlame = addMesh(
            new T.ConeGeometry(0.28, 1.35, 16, 1, true),
            new T.MeshBasicMaterial({
                color: 0x45bfff,
                transparent: true,
                opacity: spectral ? 0.25 : 0.42,
                depthWrite: false,
                blending: T.AdditiveBlending
            }),
            x(0.92),
            -0.03,
            2.35
        )
        outerFlame.rotation.x = Math.PI / 2
        haloFlames.push(outerFlame)

        // Wingtip navigation strobe
        if (!spectral) {
            const strobe = addMesh(
                new T.SphereGeometry(0.055, 8, 8),
                new T.MeshBasicMaterial({ color: side < 0 ? 0xff7a5c : 0x7af0ff }),
                x(2.96),
                -0.13,
                1.62
            )
            strobes.push(strobe)
        }
    }

    const basePlasma = new T.Color(0x45bfff)
    const innerTint = new T.Color(0xbaf6ff)
    const whiteColor = new T.Color(0xffffff)

    ship.userData.applyTrim = skin => {
        if (!skin || spectral) return
        hull.color.setHex(skin.hullHex ?? 0x161b26)
        hull.metalness = skin.hullMetalness ?? 0.72
        hull.roughness = skin.hullRoughness ?? 0.28
        titanium.color.setHex(skin.detailHex ?? 0x3b4558)
        trim.color.setHex(skin.hex ?? 0xd9a166)
        const plasmaHex = skin.plasma ?? 0x45bfff
        basePlasma.setHex(plasmaHex)
        innerTint.copy(basePlasma).lerp(whiteColor, 0.58)
        for (const f of haloFlames) f.material.color.copy(basePlasma)
        for (const f of coreFlames) f.material.color.copy(innerTint)
        for (const c of nozzleCores) c.material.color.copy(innerTint)
        if (strobes.length === 2 && skin.trailL && skin.trailR) {
            strobes[0].material.color.setHex(skin.trailL)
            strobes[1].material.color.setHex(skin.trailR)
        }
    }

    ship.userData.setSpectralTint = hex => {
        if (!spectral || hex == null) return
        const c = new T.Color(hex)
        hull.color.copy(c)
        titanium.color.copy(c).lerp(whiteColor, 0.42)
        trim.color.copy(c).lerp(new T.Color(0xf4c892), 0.45)
        canopyMat.color.copy(c).lerp(whiteColor, 0.42)
        basePlasma.copy(c)
        innerTint.copy(c).lerp(whiteColor, 0.55)
        for (const f of haloFlames) f.material.color.copy(basePlasma)
        for (const f of coreFlames) f.material.color.copy(innerTint)
        for (const cNode of nozzleCores) cNode.material.color.copy(innerTint)
    }

    ship.userData.thrust = (power, time, flare = 0) => {
        const p = Math.max(0, Math.min(1.8, power + flare * 0.65))
        const flicker = 0.08 * Math.sin(time * 31) + 0.04 * Math.cos(time * 53)
        const innerLen = 0.42 + p * 1.95 + flicker
        const outerLen = 0.65 + p * 2.85 + flicker * 1.4
        const widthScale = 1 + flare * 0.32
        for (const f of coreFlames) {
            f.scale.set(widthScale, innerLen, widthScale)
            f.position.z = 1.84 + innerLen * 0.5
        }
        for (const f of haloFlames) {
            f.scale.set(widthScale * (1 + flare * 0.16), outerLen, widthScale * (1 + flare * 0.16))
            f.position.z = 1.84 + outerLen * 0.55
        }
        for (const c of nozzleCores) {
            c.scale.setScalar(0.88 + p * 0.24)
        }
        const pulse = 0.65 + 0.35 * Math.sin(time * (4.5 + flare * 6))
        for (const s of strobes) {
            s.scale.setScalar(pulse + flare * 0.35)
        }
    }

    return ship
}

// Shared zero-allocation wingtip ribbon contrails synced to vessel trim, drift state & Flow Resonance.
export function createContrails(T, scene, { maxPts = 32, leftColor = 0xffb86b, rightColor = 0x7beeff } = {}) {
    const wingPos = new T.Vector3()
    const trails = [-1, 1].map(side => {
        const arr = new Float32Array(maxPts * 3)
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.BufferAttribute(arr, 3))
        const mat = new T.LineBasicMaterial({
            color: side < 0 ? leftColor : rightColor,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            blending: T.AdditiveBlending
        })
        const line = new T.Line(geo, mat)
        line.frustumCulled = false
        scene.add(line)
        return { side, arr, filled: 0, line, mat }
    })

    return {
        setColors(leftHex, rightHex) {
            if (leftHex != null) trails[0].mat.color.setHex(leftHex)
            if (rightHex != null) trails[1].mat.color.setHex(rightHex)
        },
        reset(pilot) {
            for (const tr of trails) {
                tr.filled = 0
                if (pilot) {
                    wingPos.set(tr.side * 2.9, -0.1, 1.65).applyQuaternion(pilot.quaternion).add(pilot.position)
                    for (let i = 0; i < maxPts; i++) {
                        tr.arr[i * 3] = wingPos.x
                        tr.arr[i * 3 + 1] = wingPos.y
                        tr.arr[i * 3 + 2] = wingPos.z
                    }
                    tr.line.geometry.getAttribute('position').needsUpdate = true
                }
            }
        },
        update(pilot, craft, { speed = 0, refSpeed = 90, flowLevel = 1, driftActive = false, snapFlash = 0, visible = true } = {}) {
            const speedNorm = Math.min(1, speed / Math.max(1, refSpeed))
            const flowBoost = Math.min(0.36, (Math.max(1, flowLevel) - 1) * 0.055)
            const targetOpacity = visible
                ? Math.min(0.95, Math.max(0.0, speedNorm * 0.56 + flowBoost + (driftActive ? 0.22 : 0) + snapFlash * 0.28))
                : 0

            for (const tr of trails) {
                tr.line.visible = targetOpacity > 0.02
                tr.mat.opacity = targetOpacity
                wingPos.set(tr.side * 2.9, -0.1, 1.65).applyEuler(craft.rotation).applyQuaternion(pilot.quaternion).add(pilot.position)
                const arr = tr.arr
                if (tr.filled === 0) {
                    for (let i = 0; i < maxPts; i++) {
                        arr[i * 3] = wingPos.x
                        arr[i * 3 + 1] = wingPos.y
                        arr[i * 3 + 2] = wingPos.z
                    }
                    tr.filled = 1
                } else {
                    arr.copyWithin(0, 3)
                    const last = (maxPts - 1) * 3
                    arr[last] = wingPos.x
                    arr[last + 1] = wingPos.y
                    arr[last + 2] = wingPos.z
                }
                tr.line.geometry.getAttribute('position').needsUpdate = true
            }
        }
    }
}
