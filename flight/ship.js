import { abs, dot, float, max, normalView, positionViewDirection, pow, uv, vec3 } from 'three/tsl'

// Shared Things Unimagined "DRIFT" sculptural spacecraft family & wingtip ribbon contrails.
// 3 distinct unlockable architectural silhouettes:
//   0: 'interceptor' - Meridian Interceptor (faceted obsidian-and-brass lifting-body delta)
//   1: 'glider'      - Porcelain Glider (sweeping crescent acoustic manta wings & twin ceramic stabilizers)
//   2: 'dart'        - Calligrapher Dart (razor-thin architectural needle fuselage & tilted gyroscopic brass ring)
// Used across Orbital Atlas, Meridian Frontier, The Porcelain Expanse, The Ink Sea, Ghost Racing & Shared Sky peers.

export function disposeShip(ship) {
    if (!ship) return
    const geos = new Set()
    const mats = new Set()
    ship.traverse(obj => {
        if (obj.geometry) geos.add(obj.geometry)
        if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach(m => mats.add(m))
            else mats.add(obj.material)
        }
    })
    for (const g of geos) {
        try { g.dispose() } catch {}
    }
    for (const m of mats) {
        try { m.dispose() } catch {}
    }
}

// All rigid panels using the same finish can be drawn together. Keep animated
// mechanisms, strobes, nozzles and their materials independently addressable.
function batchPanels(T, parent, materials) {
    for (const material of materials) {
        const parts = parent.children.filter(m => m.material === material)
        if (parts.length < 2) continue
        const positions = [], normals = []
        for (const part of parts) {
            part.updateMatrix()
            const geo = part.geometry
            geo.applyMatrix4(part.matrix)
            const flat = geo.index ? geo.toNonIndexed() : geo
            positions.push(...flat.attributes.position.array)
            normals.push(...flat.attributes.normal.array)
            parent.remove(part)
            if (flat !== geo) flat.dispose()
            geo.dispose()
        }
        const merged = new T.BufferGeometry()
        merged.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
        merged.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
        parent.add(new T.Mesh(merged, material))
    }
}

export function createShip(T, options = {}) {
    const spectral = Boolean(options.spectral)
    const accentHex = options.accentHex ?? 0x8be8ff
    const hullId = (options.hullId === 'glider' || options.hullId === 'dart') ? options.hullId : 'interceptor'
    const ship = new T.Group()

    const spectralHullCol = new T.Color(accentHex)
    const spectralTintCol = new T.Color(accentHex).lerp(new T.Color(0xffffff), 0.42)
    const spectralWarmCol = new T.Color(accentHex).lerp(new T.Color(0xf4c892), 0.45)

    const hull = spectral
        ? new T.MeshBasicMaterial({ color: spectralHullCol, transparent: true, opacity: 0.34, wireframe: false, depthWrite: false })
        : new T.MeshStandardNodeMaterial({ color: 0x161b26, metalness: 0.72, roughness: 0.28, flatShading: true })
    const titanium = spectral
        ? new T.MeshBasicMaterial({ color: spectralTintCol, transparent: true, opacity: 0.48, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x3b4558, metalness: 0.82, roughness: 0.26 })
    const trim = spectral
        ? new T.MeshBasicMaterial({ color: spectralWarmCol, transparent: true, opacity: 0.72, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0xd9a166, metalness: 0.75, roughness: 0.25 })
    const canopyMat = spectral
        ? new T.MeshBasicMaterial({ color: spectralTintCol, transparent: true, opacity: 0.55, depthWrite: false })
        : new T.MeshStandardNodeMaterial({ color: 0x10293e, emissive: 0x174566, emissiveIntensity: 0.55, metalness: 0.9, roughness: 0.1 })

    if (!spectral) {
        const grazing = pow(max(float(0.0001), float(1).sub(abs(dot(normalView, positionViewDirection)))), 3)
        const edge = abs(normalView.x).mul(0.14).add(grazing.mul(0.24))
        hull.emissiveNode = vec3(0.15, 0.36, 0.55).mul(edge.add(0.035))
        canopyMat.emissiveNode = vec3(0.005, 0.024, 0.055)
            .add(vec3(0.3, 0.74, 1).mul(grazing))
            .add(vec3(0.86, 0.58, 0.35).mul(pow(max(normalView.y, 0.001), 8)))
        titanium.emissive.setHex(0x202c3d)
        trim.emissive.copy(trim.color).multiplyScalar(0.18)
    }

    function addMesh(geometry, material, x = 0, y = 0, z = 0, parentObj = ship) {
        const part = new T.Mesh(geometry, material)
        part.position.set(x, y, z)
        parentObj.add(part)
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

    const glows = []
    const coreFlames = []
    const haloFlames = []
    const nozzleCores = []
    const strobes = []
    const flameBases = []
    let gyroOuter = null
    let gyroInner = null
    let wingtips = [[-2.92, -0.13, 1.62], [2.92, -0.13, 1.62]]

    function addThrusterRig(xPos, yPos, zNozzle, { podLen = 1.92, podRFront = 0.28, podRBack = 0.38, coreR = 0.24, flameScale = 1.0 } = {}) {
        const pod = addMesh(new T.CylinderGeometry(podRFront, podRBack, podLen, 12), titanium, xPos, yPos, zNozzle - podLen * 0.5)
        pod.rotation.x = -Math.PI / 2

        addMesh(new T.TorusGeometry(coreR * 1.25, coreR * 0.3, 10, 20), titanium, xPos, yPos, zNozzle)
        addMesh(new T.TorusGeometry(coreR, coreR * 0.11, 8, 20), trim, xPos, yPos, zNozzle + 0.05)

        const coreMat = new T.MeshBasicMaterial({ color: spectral ? 0xd8fbff : 0xcbfaff })
        const core = addMesh(new T.CircleGeometry(coreR, 20), coreMat, xPos, yPos, zNozzle + 0.04)
        nozzleCores.push(core)
        if (!spectral) {
            // Staggered engine vanes, recessed bell and a soft, local ion glow.
            for (let j = 0; j < 12; j++) {
                const a = Math.PI * j / 6
                const fin = addMesh(new T.BoxGeometry(0.048, 0.064, 0.4), j % 3 ? hull : trim,
                    xPos + Math.sin(a) * podRBack, yPos + Math.cos(a) * podRBack, zNozzle - 0.12)
                fin.rotation.z = -a
            }
            const light = new T.SpriteNodeMaterial({
                transparent: true, blending: T.AdditiveBlending, depthWrite: false, color: 0x45bfff
            })
            const radius = uv().sub(0.5).length()
            light.opacityNode = pow(max(float(0.0001), float(1).sub(radius.mul(2))), 3.2).mul(0.86)
            const glow = new T.Sprite(light)
            glow.position.set(xPos, yPos, zNozzle + 0.17)
            ship.add(glow)
            glows.push(glow)
        }

        const innerFlame = addMesh(
            new T.ConeGeometry(coreR * 0.68, 1, 14, 1, true),
            new T.MeshBasicMaterial({
                color: 0xbaf6ff,
                transparent: true,
                opacity: spectral ? 0.55 : 0.85,
                depthWrite: false,
                blending: T.AdditiveBlending
            }),
            xPos,
            yPos,
            zNozzle + 0.4
        )
        innerFlame.rotation.x = Math.PI / 2
        coreFlames.push(innerFlame)

        const outerFlame = addMesh(
            new T.ConeGeometry(coreR * 1.16, 1.35, 14, 1, true),
            new T.MeshBasicMaterial({
                color: 0x45bfff,
                transparent: true,
                opacity: spectral ? 0.25 : 0.42,
                depthWrite: false,
                blending: T.AdditiveBlending
            }),
            xPos,
            yPos,
            zNozzle + 0.55
        )
        outerFlame.rotation.x = Math.PI / 2
        haloFlames.push(outerFlame)
        flameBases.push({ zNozzle: zNozzle + 0.04, flameScale })
    }

    function addStrobe(xPos, yPos, zPos, side) {
        if (spectral) return
        const strobe = addMesh(
            new T.SphereGeometry(0.058, 8, 8),
            new T.MeshBasicMaterial({ color: side < 0 ? 0xff7a5c : 0x7af0ff }),
            xPos,
            yPos,
            zPos
        )
        strobes.push(strobe)
    }

    if (hullId === 'glider') {
        // ===================================================================
        // HULL 1: PORCELAIN GLIDER
        // Sweeping crescent acoustic manta wings, elongated sculpted spine,
        // twin angled ceramic stabilizers, and wide graceful contrail anchors.
        // ===================================================================
        wingtips = [[-4.12, -0.02, 1.18], [4.12, -0.02, 1.18]]

        // Elongated sculpted acoustic spine fuselage
        panel(
            [
                [0, -0.02, -4.25],  // 0: graceful elongated nose
                [-0.78, -0.14, 0.35], // 1: left mid
                [0, 0.48, -0.25],   // 2: dorsal crest
                [0.78, -0.14, 0.35], // 3: right mid
                [0, -0.24, 2.08],   // 4: ventral tail tip
                [0, 0.14, 2.18]     // 5: dorsal tail tip
            ],
            [
                0, 1, 2, 0, 2, 3,
                1, 4, 5, 1, 5, 2,
                2, 5, 3, 3, 5, 4,
                0, 4, 1, 0, 3, 4
            ],
            hull
        )

        // Slender champagne-brass acoustic crest running the full spine
        const spine = addMesh(new T.BoxGeometry(0.065, 0.065, 3.15), trim, 0, 0.36, -0.68)
        spine.rotation.x = 0.12

        // Elongated panoramic teardrop canopy + brass rim collar
        const canopy = addMesh(new T.SphereGeometry(1, 16, 12), canopyMat, 0, 0.32, -1.02)
        canopy.scale.set(0.38, 0.22, 1.48)
        const collar = addMesh(new T.TorusGeometry(0.41, 0.028, 8, 24), trim, 0, 0.21, -1.02)
        collar.rotation.x = Math.PI / 2
        collar.scale.set(1, 3.2, 1)

        // Ventral resonance keel fin
        panel(
            [
                [0, -0.12, -1.6],
                [0, -0.44, 0.65],
                [0, -0.22, 1.85]
            ],
            [0, 1, 2],
            titanium
        )

        for (const side of [-1, 1]) {
            const x = v => v * side

            // Sweeping crescent inner wing root (forward-arched acoustic manta)
            panel(
                [
                    [x(0.42), -0.02, -2.55],
                    [x(2.35), 0.05, -0.95],
                    [x(2.25), -0.08, 0.85],
                    [x(0.46), -0.1, 1.28],
                    [x(1.32), 0.16, -0.35]
                ],
                [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 0, 3, 2, 2, 1, 0],
                hull
            )

            // Outer curved crescent manta wingtip sweeping gracefully aft
            panel(
                [
                    [x(2.28), 0.04, -0.95],
                    [x(3.62), 0.02, -0.15],
                    [x(4.15), -0.03, 1.2],
                    [x(3.38), -0.06, 1.05],
                    [x(2.18), -0.07, 0.85],
                    [x(2.98), 0.11, 0.28]
                ],
                [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5, 0, 4, 3, 3, 2, 1, 1, 0, 3],
                hull
            )

            // Inlaid brass crescent leading-edge ribbon
            panel(
                [
                    [x(1.15), 0.12, -1.52],
                    [x(3.55), 0.04, -0.14],
                    [x(3.98), -0.01, 1.04],
                    [x(3.42), 0.02, 0.16]
                ],
                [0, 1, 3, 1, 2, 3],
                trim
            )

            // Twin outward-canted ceramic acoustic dorsal stabilizers
            panel(
                [
                    [x(1.18), 0.12, 0.15],
                    [x(1.92), 1.08, 1.52],
                    [x(1.62), 0.1, 1.72]
                ],
                [0, 1, 2],
                hull
            )
            panel(
                [
                    [x(1.24), 0.16, 0.3],
                    [x(1.92), 1.08, 1.52],
                    [x(1.75), 0.94, 1.54]
                ],
                [0, 1, 2],
                trim
            )

            // Sleek twin recessed acoustic thruster nacelles
            addThrusterRig(x(0.82), -0.04, 1.72, { podLen: 1.78, podRFront: 0.22, podRBack: 0.3, coreR: 0.21, flameScale: 0.95 })
            addStrobe(x(4.08), -0.02, 1.16, side)
        }
    } else if (hullId === 'dart') {
        // ===================================================================
        // HULL 2: CALLIGRAPHER DART
        // Razor-thin architectural needle fuselage encircled by a tilted
        // gyroscopic brass stabilizer ring and focused twin tail ion plumes.
        // ===================================================================
        wingtips = [[-2.18, 0.0, 0.56], [2.18, 0.0, 0.56]]

        // Razor-thin elongated architectural needle fuselage
        panel(
            [
                [0, 0.0, -4.75],    // 0: needle spire tip
                [-0.52, -0.06, 0.35], // 1: slim left waist
                [0, 0.36, 0.15],    // 2: narrow dorsal crest
                [0.52, -0.06, 0.35], // 3: slim right waist
                [0, -0.22, 2.38],   // 4: ventral tail spire
                [0, 0.16, 2.42]     // 5: dorsal tail spire
            ],
            [
                0, 1, 2, 0, 2, 3,
                1, 4, 5, 1, 5, 2,
                2, 5, 3, 3, 5, 4,
                0, 4, 1, 0, 3, 4
            ],
            hull
        )

        // Calligraphic dorsal & ventral razor fins
        panel(
            [
                [0, 0.24, -1.95],
                [0, 0.96, 1.15],
                [0, 0.22, 1.98]
            ],
            [0, 1, 2],
            hull
        )
        panel(
            [
                [0, -0.14, -1.2],
                [0, -0.78, 1.1],
                [0, -0.18, 1.88]
            ],
            [0, 1, 2],
            titanium
        )

        // Brass meridian lance nose spine
        const lance = addMesh(new T.BoxGeometry(0.055, 0.055, 3.6), trim, 0, 0.26, -1.42)
        lance.rotation.x = 0.085

        // Flush slit panoramic canopy
        const canopy = addMesh(new T.SphereGeometry(1, 14, 10), canopyMat, 0, 0.23, -1.18)
        canopy.scale.set(0.27, 0.17, 1.38)
        const collar = addMesh(new T.TorusGeometry(0.29, 0.024, 8, 22), trim, 0, 0.16, -1.18)
        collar.rotation.x = Math.PI / 2
        collar.scale.set(1, 4.1, 1)

        // Signature Tilted Gyroscopic Brass Stabilizer Ring encircling the mid-aft needle
        gyroOuter = new T.Group()
        gyroOuter.position.set(0, 0.02, 0.56)
        gyroOuter.rotation.set(0.22, 0, 0.12)
        ship.add(gyroOuter)
        addMesh(new T.TorusGeometry(2.14, 0.085, 10, 44), trim, 0, 0, 0, gyroOuter)
        // Four crisp architectural cardinal mount nodes on the gyro ring
        for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2 + Math.PI / 4
            const node = addMesh(new T.BoxGeometry(0.16, 0.26, 0.28), hull, Math.cos(ang) * 2.14, Math.sin(ang) * 2.14, 0, gyroOuter)
            node.rotation.z = ang
        }

        // Inner counter-rotating titanium balance ring
        gyroInner = new T.Group()
        gyroInner.position.set(0, 0.02, 0.56)
        gyroInner.rotation.set(-0.18, 0, -0.08)
        ship.add(gyroInner)
        addMesh(new T.TorusGeometry(1.74, 0.042, 8, 38), titanium, 0, 0, 0, gyroInner)

        for (const side of [-1, 1]) {
            const x = v => v * side

            // Stubby razor side needle-fins bridging fuselage toward gyro plane
            panel(
                [
                    [x(0.38), 0.0, -0.85],
                    [x(1.68), -0.02, 0.42],
                    [x(1.56), -0.03, 0.92],
                    [x(0.38), -0.04, 1.25]
                ],
                [0, 1, 2, 0, 2, 3],
                hull
            )
            // Brass wingtip caliper rail
            addMesh(new T.BoxGeometry(0.06, 0.08, 0.72), trim, x(1.62), -0.02, 0.66)

            // Focused tight twin tail ion plumes
            addThrusterRig(x(0.46), -0.02, 2.02, { podLen: 1.65, podRFront: 0.19, podRBack: 0.24, coreR: 0.19, flameScale: 1.18 })
            addStrobe(x(2.16), 0.0, 0.56, side)
        }
    } else {
        // ===================================================================
        // HULL 0: MERIDIAN INTERCEPTOR (Canonical Default)
        // Faceted obsidian-and-brass lifting-body delta
        // ===================================================================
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

        addMesh(new T.BoxGeometry(0.08, 0.08, 2.35), trim, 0, 0.44, -0.62).rotation.x = 0.17

        const canopy = addMesh(new T.SphereGeometry(1, 16, 12), canopyMat, 0, 0.36, -0.68)
        canopy.scale.set(0.42, 0.25, 1.24)

        const collar = addMesh(new T.TorusGeometry(0.45, 0.032, 8, 24), trim, 0, 0.25, -0.68)
        collar.rotation.x = Math.PI / 2
        collar.scale.set(1, 2.55, 1)

        for (const side of [-1, 1]) {
            const x = v => v * side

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

            panel(
                [
                    [x(0.95), 0.15, -0.34],
                    [x(2.94), -0.09, 1.45],
                    [x(2.58), -0.06, 1.42]
                ],
                [0, 1, 2],
                trim
            )

            panel(
                [
                    [x(0.84), 0.12, 0.35],
                    [x(1.42), 0.96, 1.56],
                    [x(1.26), 0.16, 1.72]
                ],
                [0, 1, 2],
                trim
            )

            if (!spectral) {
                // Split ceramic elevons and an inlaid return stripe follow the
                // trailing edge of the delta without intersecting the engines.
                panel([[x(1.36), 0.14, 0.39], [x(2.91), -0.08, 1.54],
                    [x(2.73), -0.11, 1.85], [x(1.39), 0.02, 1.25]], [0,1,2,0,2,3], titanium)
                for (let i = 0; i < 5; i++) {
                    const u = i / 5
                    const vent = addMesh(new T.BoxGeometry(0.12, 0.036, 0.42 - u * 0.18),
                        i === 0 ? trim : hull, x(1.57 + u * 0.98), 0.1 - u * 0.109, 1.03 + u * 0.56)
                    vent.rotation.y = side * 0.5
                }
                const bar = addMesh(new T.BoxGeometry(1.4, 0.038, 0.044), trim, x(2.06), -0.064, 1.6)
                bar.rotation.y = -side * 0.43
                bar.rotation.z = -side * 0.12
                for (let i = 0; i < 4; i++) {
                    const brace = addMesh(new T.BoxGeometry(0.37 - 0.038*i, 0.07, 0.115),
                        i === 3 ? trim : titanium, x(0.22 - i * 0.024), 0.43 - i * 0.066, 0.67 + i * 0.21)
                    brace.rotation.z = -side * 0.47
                }
            }

            addThrusterRig(x(0.92), -0.03, 1.8, { podLen: 1.92, podRFront: 0.28, podRBack: 0.38, coreR: 0.24, flameScale: 1.0 })
            addStrobe(x(2.96), -0.13, 1.62, side)
        }
    }

    batchPanels(T, ship, [hull, trim, titanium])

    ship.userData.hullId = hullId
    ship.userData.trim = trim
    ship.userData.wingtips = wingtips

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
        trim.emissive.copy(trim.color).multiplyScalar(0.18)
        const plasmaHex = skin.plasma ?? 0x45bfff
        basePlasma.setHex(plasmaHex)
        for (const g of glows) g.material.color.copy(basePlasma)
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

    ship.userData.thrust = (power, time, flare = 0, { reducedMotion = false } = {}) => {
        const p = Math.max(0, Math.min(1.8, power + flare * 0.65))
        const flicker = reducedMotion ? 0 : (0.08 * Math.sin(time * 31) + 0.04 * Math.cos(time * 53))
        const widthScale = 1 + flare * (reducedMotion ? 0.14 : 0.32)
        for (let i = 0; i < coreFlames.length; i++) {
            const cfg = flameBases[i]
            const innerLen = (0.42 + p * 1.95 + flicker) * cfg.flameScale
            const outerLen = (0.65 + p * 2.85 + flicker * 1.4) * cfg.flameScale
            coreFlames[i].scale.set(widthScale, innerLen, widthScale)
            coreFlames[i].position.z = cfg.zNozzle + innerLen * 0.5
            haloFlames[i].scale.set(widthScale * (1 + flare * 0.16), outerLen, widthScale * (1 + flare * 0.16))
            haloFlames[i].position.z = cfg.zNozzle + outerLen * 0.55
            if (glows[i]) glows[i].scale.setScalar(2.25 + p * 0.85 + flicker)
            nozzleCores[i].scale.setScalar(0.88 + p * 0.24)
        }
        const pulse = reducedMotion ? 0.86 : (0.65 + 0.35 * Math.sin(time * (4.5 + flare * 6)) + flare * 0.35)
        for (const s of strobes) {
            s.scale.setScalar(pulse)
        }
        // Subtle living gyroscopic stabilization on Calligrapher Dart
        if (gyroOuter && gyroInner) {
            const spinRate = reducedMotion ? 0.18 : (0.65 + p * 1.15)
            gyroOuter.rotation.z = 0.12 + time * spinRate * 0.55
            gyroInner.rotation.z = -0.08 - time * spinRate * 0.9
            gyroOuter.rotation.x = 0.22 + Math.sin(time * (reducedMotion ? 0.3 : 1.1)) * (reducedMotion ? 0.02 : 0.07)
        }
    }

    return ship
}

// Shared zero-allocation wingtip ribbon contrails synced to vessel hull anchors, trim, drift state & Flow Resonance.
export function createContrails(T, scene, { maxPts = 32, leftColor = 0xffb86b, rightColor = 0x7beeff } = {}) {
    const wingPos = new T.Vector3()
    let anchors = [[-2.9, -0.1, 1.65], [2.9, -0.1, 1.65]]
    const trails = [0, 1].map(idx => {
        const arr = new Float32Array(maxPts * 3)
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.BufferAttribute(arr, 3))
        const mat = new T.LineBasicMaterial({
            color: idx === 0 ? leftColor : rightColor,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            blending: T.AdditiveBlending
        })
        const line = new T.Line(geo, mat)
        line.frustumCulled = false
        scene.add(line)
        return { idx, arr, filled: 0, line, mat }
    })

    return {
        setAnchors(wingtips) {
            if (Array.isArray(wingtips) && wingtips.length === 2) {
                anchors = wingtips
            }
        },
        setColors(leftHex, rightHex) {
            if (leftHex != null) trails[0].mat.color.setHex(leftHex)
            if (rightHex != null) trails[1].mat.color.setHex(rightHex)
        },
        setBlending(additive = true) {
            const mode = additive ? T.AdditiveBlending : T.NormalBlending
            for (const tr of trails) {
                if (tr.mat.blending !== mode) {
                    tr.mat.blending = mode
                    tr.mat.needsUpdate = true
                }
            }
        },
        reset(pilot) {
            for (const tr of trails) {
                tr.filled = 0
                if (pilot) {
                    const a = anchors[tr.idx]
                    wingPos.set(a[0], a[1], a[2]).applyQuaternion(pilot.quaternion).add(pilot.position)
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
                const a = anchors[tr.idx]
                wingPos.set(a[0], a[1], a[2]).applyEuler(craft.rotation).applyQuaternion(pilot.quaternion).add(pilot.position)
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
