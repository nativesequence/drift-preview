// Shared Things Unimagined "DRIFT" architectural vessel.
// Used in both orbital flight (flight/main.js) and planetary surface (SpaceShip.js).
export function createShip(T, options = {}) {
    const spectral = Boolean(options.spectral)
    const ship = new T.Group()

    const hull = spectral
        ? new T.MeshBasicMaterial({ color: 0x8be8ff, transparent: true, opacity: 0.32, wireframe: false, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x161b26, metalness: 0.72, roughness: 0.28, flatShading: true })
    const titanium = spectral
        ? new T.MeshBasicMaterial({ color: 0xbff5ff, transparent: true, opacity: 0.45, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0x3b4558, metalness: 0.82, roughness: 0.26 })
    const trim = spectral
        ? new T.MeshBasicMaterial({ color: 0xf4c892, transparent: true, opacity: 0.65, depthWrite: false })
        : new T.MeshStandardMaterial({ color: 0xd9a166, metalness: 0.75, roughness: 0.25 })
    const canopyMat = spectral
        ? new T.MeshBasicMaterial({ color: 0xdcfbff, transparent: true, opacity: 0.5, depthWrite: false })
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

    ship.userData.thrust = (power, time) => {
        const p = Math.max(0, Math.min(1.5, power))
        const flicker = 0.08 * Math.sin(time * 31) + 0.04 * Math.cos(time * 53)
        const innerLen = 0.42 + p * 1.95 + flicker
        const outerLen = 0.65 + p * 2.85 + flicker * 1.4
        for (const f of coreFlames) {
            f.scale.y = innerLen
            f.position.z = 1.84 + innerLen * 0.5
        }
        for (const f of haloFlames) {
            f.scale.y = outerLen
            f.position.z = 1.84 + outerLen * 0.55
        }
        for (const c of nozzleCores) {
            c.scale.setScalar(0.88 + p * 0.24)
        }
        const pulse = 0.65 + 0.35 * Math.sin(time * 4.5)
        for (const s of strobes) {
            s.scale.setScalar(pulse)
        }
    }

    return ship
}
