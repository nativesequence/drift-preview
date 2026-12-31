# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated 2026-12-31

The current vessel release follows the Phase 8 pairing of flight source `91a2fc7` with museum release `c9db422`. The museum merge includes the Journal and The Listening updates from `4c1feb6`. The owner authorized promotion of both repositories to `main`. Cloudflare Pages publishes the museum from `public/`. The Shared Sky Worker is unchanged.

Previous production release (Phase 7)
- `nativesequence/drift-preview`: `main` (Phase 7 promoted from `feat/drift-phase-7-compute`, `0235d54`; Shared Sky Worker v5 live on `drift.thingsunimagined.com`)
- `nativesequence/things-unimagined`: `main` (Phase 7 promoted from `feat/drift-phase-7-compute`, `72c7dba`, auto-deploying to `thingsunimagined.com`)

---

## 1. Current State Summary

### Three-vessel release

Matching branches `feat/drift-vessels` start at `a532093` (source) and `c9db422` (museum). The owner requested publication to both main branches. The museum serves the regenerated bundles, covers, preview film and social images. Cloudflare Pages follows museum main. The Shared Sky Worker and database are unchanged.

- Visit `/exhibitions/drift/?vessel=interceptor`, `?vessel=glider` or `?vessel=dart`. These links also work in `/orbit/`. The vessel panel offers **Inspect all three vessels**. Select Airframe, Cockpit or Engines. Drag or use arrow keys to rotate, scroll, pinch or press + and - to zoom. Press 0 to reset the lens. Escape returns to the previous flight state.
- Inspect any hull before earning it. Equipping the Glider still requires awakening the Porcelain Expanse and the Dart requires awakening the Ink Sea. The inspector displays the original finishes. In flight the existing trim and material overrides apply. Spectral pilots and ghost replays keep lightweight translucent versions. Stored unlocks and the relay protocol are unchanged.
- The local rigs have numbered sill plates, real moving surfaces, instrument panels, smoked glass, procedural alloy finishes and thrust-vectoring twin engines. Contrails now track saved hull geometry on Atlas reload and follow the craft through banking and heave. See section 4 of `ARCHITECTURE.md` for measured geometry and browser results.
- Both builds, the portable export, 31 tests, a local three-client Shared Sky round trip and the museum verification suite including 65 discovery checks passed. Meridian and Atlas launch cost increased by five draws each. Active draws stayed under budget at both sizes. The portal passed on both screen sizes with dialog-first Escape behavior and restored focus. The first samples ran with concurrent rendering workloads. A sequential Meridian comparison at phone resolution measured 1.90 FPS before and 2.04 FPS after on software WebGL2. Physical-device performance remains unverified.
- Cockpit mode now flies from inside the pressure vessel. The dial responds to bank and pitch. A camera-specific cutaway leaves the central flight path clear. The existing exterior views retain both canopy braces.
- Next, benchmark cold launches and repeat swaps on hardware WebGPU and mobile Safari, including sustained frame pacing and memory use. Check pinch gestures and cinematic capture on physical phones. Keep the relay and preview contracts when doing further art passes.

### Phase 8 flight and museum upgrade

The matching branches start from `drift-preview` at `b02f90e` and `things-unimagined` at `7fe972b`. The canonical flight templates and source remain here. Regenerate the sibling museum with `npm run build:museum` and its discovery files with `npm run build:discovery` in that repository.

- Start at `/exhibitions/drift/`. Launch or steer to break the beveled type. Use Sector to select one of six rebuilt landmarks or either threshold, fly on autopilot, enter the other realms, start the daily route, adjust controls or share an approach. Examples include `?landmark=harp`, `?region=porcelain` and `?region=ink`. Existing ghost, melody and route links remain supported.
- The Meridian iris responds to shattering. Strings register crossings, the gravity well handles head-on approaches, individual Prism locks are idempotent, Forge counters require matching relay confirmation and the Arena rewards a circuit of six distinct rings. Ink Sea feeds skimming back into sound and particles. Porcelain has resonating arches and a new suspended skyline.
- The Orbital Atlas includes seven exhibitions, the Scientific Atlas and the museum. Docking at `?station=the-listening` awards stamp 006 and Radio Violet. The existing local archive format is unchanged. Both passport orientations show seven stamp slots. The archive now includes 17 discoveries.
- Both views use the shared sky, detailed hulls, camera, independent multi-touch inputs, flight map, volume, motion and resolution settings. The homepage live portal maintains its original message contract. Updated door and share media use actual game renders.
- Run `npm test`, `npm run build`, `npm run build:museum` and the museum's `npm run verify:all`. For a local multiplayer test, run the relay and set `DRIFT_TEST_RELAY_PORT` to its listening port when running the tests. `npm run build:portable` creates a local file edition. It contains both flight views, disables the network relay and requires a connection to visit other exhibits.
- Measured launch draws fell from 166 to 115 in Atlas and 108 to 93 in Meridian at 1440x900. At 390x844 they fell from 65 to 53 and 79 to 67. The 10-second active samples reached 0.56 and 0.67 FPS on desktop WebGPU and 2.03 and 1.08 FPS on mobile WebGL2 under shared CPU SwiftShader. See `ARCHITECTURE.md` section 4 for conditions and section 5 for the review of 36 projects.
- Final validation passed 23 offline cases, the optional local relay round trip, 65 museum discovery checks, the journal, module graph and preview build. The phone scenario exercised Drift in both views, a daily route, arch awakening, both passport exports and a room-preserving round trip under the museum CSP. The museum now skips a duplicate page transition when the flight shroud is already covering the trip. A disconnected Chromium session loaded the portable file, its embedded Rapier module and both flight views with no web requests.
- Next checks are hardware WebGPU, iOS motion permission and sustained video frame pacing. The local v5 relay was exercised. The deployed Worker, DNS and museum production branches were left alone.

### Previously deployed phases

- **Museum doorways (2026-12-24)**: both `web/museum/*/index.html` heads load `/museum/doorway.js` and
  `/museum/doorway.css`, the museum's page transitions, whose source is in `things-unimagined/public/museum/`. Keep the two
  lines, or the next `build:museum` removes the transitions from `/orbit/` and `/exhibitions/drift/`.
- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete & Live on `main`.**
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Live on `main`** (`drift-preview` `4daae97`, `things-unimagined` `5fe4b6b`).
- **Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)**: **Complete & Live on `main`** (`drift-preview` `75cdd12`, `things-unimagined` `5d9a85b`).
- **Phase 3 (Viral Infrastructure, Capture Ladder, Playable Deep Links & Live Shared Sky)**: **Complete & Live on `main`** (`drift-preview` `b257b5f`, `things-unimagined` `506d6f6`, live Worker at `wss://drift.thingsunimagined.com/ws`).
- **Phase 4 (Landmarks 5 & 6, Personal Exploration Archive & First Radical Tier-2 Region: *The Porcelain Expanse*)**: **Complete & Live on `main`** (`drift-preview` `ed69924`, `things-unimagined` `ae4409c`).
- **Phase 5 (The Flagship Finish - *The Ink Sea*, 3 Unlockable Sculptural Vessel Hulls, Shareable Museum Passport Sheet, Accessibility, Refreshed Media & Exhibition `002` Graduation)**: **Complete & Live on `main`** (`drift-preview` `feac377`, `things-unimagined` `1dd497e`).
- **Phase 6 (Hybrid Tactile Rapier Physics - "Kinematic Ship, Dynamic World")**: **Complete & Live on `main`** (`drift-preview` `a10e56b`, `things-unimagined` `80e3bce`).
- **Phase 7 (WebGPU Compute Physics - Triple-Layer Hybrid Simulation with Verified WebGL2 Parity)**: **Complete & Live on `main`** (`drift-preview` promoted from `0235d54`, `things-unimagined` `72c7dba`).
  - **Triple-Layer Physics Architecture (`flight/compute-physics.js`, `flight/meridian.js`, `flight/porcelain.js`, `flight/inksea.js`)**:
    - **Layer 1 - Analytical Flight (`FlightKinematics`)**: Stays 100% owner of deterministic 6-DOF ship steering, Drift, Snap-Out Boost, Singularity Slingshot, `?ghost=`, and Daily routes.
    - **Layer 2 - Tactile Rigid Bodies & Joints (`Rapier3D WASM`, lazy `rapier-physics.js`)**: Preserves all 5 Phase 6 rigid-body/joint systems (`D-R-I-F-T` compound dominoes, 10 Porcelain `JointData.spherical` pendulums, 36 Meridian billiard asteroids + Singularity capture, 6 Sentinel Arena pinball cores, 11 buoyant Ink Sea monoliths) + stereo-panned contact audio.
    - **Layer 3 - WebGPU Compute Continuum & Matter Physics (`DriftComputePhysics`, Three.js r187 TSL WGSL Compute)**: Runs **4 massively parallel GPU compute kernels** (`18,432` desktop / `4,608` mobile GPU-resident particles across all 3 realms; only the active realm's compute pass + GPU sparks dispatch each frame, with zero CPU readback):
      - **A. Meridian Matter & Gravitational Accretion Swarm (`8,192` desktop / `2,048` mobile)**: Inverse-square Singularity gravity + relativistic frame-dragging + `±Y` polar jet ejection past `< 56 m`, aerodynamic player wake / Drift vortex / Snap-Out Boost shockwaves, and live world impulse wells coupled to Monolith shatters, Arena explosions, Signal Forge ignitions, and Chromatic Harp plucks.
      - **B. GPU Reactive Impact Spark Solver (`2,048` desktop / `512` mobile)**: Ring-buffered GPU burst spawning + ballistic integration with Singularity gravitational curvature in Meridian, gallery gravity in Porcelain, and glossy liquid-ink ocean surface bouncing (`y < 1.2 m`) in *The Ink Sea* (hides legacy CPU `sparkInstanced` on WebGPU for `+0` net draw calls).
      - **C. *The Porcelain Expanse* Aerodynamic Thermal & Ceramic Dust Field (`4,096` desktop / `1,024` mobile)**: Helical thermal updrafts rising through all 3 Resonance Arches, ship wingtip vortices, and direct coupling to the nearest swinging Rapier spherical pendulum bob (`getNearestPendulumMotion`), replacing static `dustMesh` at **`+0` net draw calls (`39` total)**.
      - **D. *The Ink Sea* Hydrodynamic Calligraphic Spray & Sumi Mist Field (`4,096` desktop / `1,024` mobile)**: Analytical ocean-swell surfing, sea-skimming **Brushstroke Surge** spray arcs that launch off the ship wake under gravity and skip across the glossy obsidian ocean, and Calligraphic Seal vortices, replacing static `mistMesh` at **`+0` net draw calls (`40` total)**.
  - **Shared Velocity-Stretched TSL Shard Shaders & Verified WebGL2 Parity**:
    - All 4 fields render via `InstancedBufferGeometry` (8-triangle faceted crystalline octahedron) + `MeshBasicNodeMaterial`, reading `StorageInstancedBufferAttribute` via `.toAttribute()` on WebGPU and `InstancedBufferAttribute` (`DynamicDrawUsage`) via `instancedBufferAttribute()` on WebGL2, stretching each shard cleanly along its live 3D velocity vector.
    - Automatic WebGL2 parity fallback (`1,792` desktop / `832` mobile particles + legacy `sparkInstanced` CPU pool) and `?compute=off` opt-out guarantee zero WebGPU-only black screens and zero shader warnings.
  - **Minified WebGPU Badge Fix & Epistemic Metadata Sync**:
    - Fixed `rendererBadge` detection in `flight/meridian.js` to check `renderer.backend?.isWebGPUBackend` before minified `constructor.name` so real WebGPU browsers accurately display `WEBGPU` instead of `WEBGL2`.
    - Updated Sector modal `#physicsStatusBadge` to honestly distinguish `PHYSICS: WEBGPU COMPUTE + RAPIER`, `PHYSICS: WEBGPU COMPUTE`, `PHYSICS: RAPIER WASM`, and `PHYSICS: FALLBACK JS`, and synced `web/museum/drift/index.html` + `things-unimagined/tools/build-discovery.mjs` (`public/exhibitions/drift/index.md` & `llms-full.txt`) with zero em dashes.

---

## 2. Architecture & Creative Decision Log (ADR)

- **ADR-001 (2026-12-05): Lean 4-Document Continuity System**
  Keep exactly four canonical docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`) in `drift-preview`.
- **ADR-002 (2026-12-05): Incremental Shared Modules (`flight/kinematics.js`, `flight/camera.js`, `flight/hud.js`)**
  Share flight physics, dynamic camera, contrails, trims, and diegetic 3D HUD across `/orbit/` and `/exhibitions/drift/` while letting each scene keep distinct atmosphere and speed scales.
- **ADR-003 (2026-12-05): Preserve `build-preview.mjs` Rewrite Strings & `parentOrganization` JSON-LD**
  Verified all 9 literal rewrites in `things-unimagined/tools/build-preview.mjs` pass verbatim after minification; preserved `Native Sequence` `parentOrganization` entity separation in both museum HTML templates.
- **ADR-004 (2026-12-05): Honest Local/Global Signal Forge Echo Counter**
  Displays `0`-based `LOCAL ECHOES` / `PERSONAL HEARTH · LOCAL STORAGE` when solo/offline and switches cleanly to verified `GLOBAL ECHOES` / `SHARED SKY · VERIFIED RELAY` only when connected to a live Shared Sky relay.
- **ADR-005 (2026-12-05): Cross-Surface Vessel Identity & Museum Passport**
  Shared `AchievementStore` (`localStorage`) synchronizes unlocked Meridian Achievement trims, Museum Passport exhibition trims, special region trims (`Porcelain Ceramic`, `Sumi Obsidian`), vessel hulls, thruster plasma tints, and wingtip contrails across `/orbit/` and `/exhibitions/drift/`.
- **ADR-006 (2026-12-05): Bounded Draw Calls via Instanced VFX & Slipstream Pools**
  Pooled Meridian explosions/bolts/missiles + 1-draw-call `InstancedMesh` sparks and 2-3 draw-call `InstancedMesh` Slipstream Boost Rings keep draw calls strictly inside budgets.
- **ADR-007 (2026-12-06): Geometry-Merged Showpieces & Modular `flight/landmarks.js`**
  Merged DRIFT Monolith letter strokes (`34 -> 15` draw calls) and Chromatic Harp frame rails (`4 -> 2` draw calls), reducing mobile draw calls below Phase 1.
- **ADR-008 (2026-12-06): Single-Pass TSL Gravitational Lensing (Zero FBO Overhead)**
  Implemented the Singularity photon ring, spacetime warp halo, and billboarded Einstein vertical mirage using pure NaN-safe TSL shaders for WebGPU + WebGL2 parity.
- **ADR-009 (2026-12-06): Compact `?melody=` Codec & Persisted Flight Preferences (`flight/melody.js`, `flight/haptics.js`)**
  Encoded Chromatic Harp phrases into a deterministic 2-char-per-note query format with one-tap sharing and duet arrival playback, alongside persisted sensitivity presets and guarded Vibration API haptics.
- **ADR-010 (2026-12-06): Embed-Safe Multi-Mode Camera (`flight/camera.js`)**
  Guarded `ChaseCamera.update()` so `html.tu-window` always locks Cinematic Chase inside `#home-orbit`.
- **ADR-011 (2026-12-06): Removal of User-Dropped Beacon Mechanic**
  Per owner direction, removed dropped beacons and `SEED_BEACONS` across clients, local relay, and Cloudflare Worker; multiplayer focuses cleanly on live spectral pilots, verified global Signal Forge resonance, and shareable deep-link challenges/melodies.
- **ADR-012 (2026-12-06): Same-Tick Synchronous Canvas Capture (`flight/capture.js`)**
  Executes PNG Flight Postcard compositing synchronously inside `requestAnimationFrame` immediately after `renderer.render(scene, camera)` (`capture.onPostRender()`) so unpreserved WebGPU/WebGL2 drawing buffers never export black PNGs, paired with Tier-2 `MediaRecorder` + Tier-3 Clean Cinema Mode for iOS Safari reliability.
- **ADR-013 (2026-12-06): Error-Carried 4 Hz Binary Base64URL Ghost Codec (`flight/ghost.js`)**
  Encodes flight trails at 4 Hz with error-carried `0.8m` position deltas + absolute quantized yaw/pitch + trim/hull index + optional Daily seed and 6 gate splits, keeping URLs compact (`< 700` chars for 25s) with sub-meter end accuracy (`0.27m` measured at 360 m/s) and zero server dependency.
- **ADR-014 (2026-12-06): SQLite Hibernatable Durable Object Relay (`worker/`, `flight/presence.js`)**
  Uses `new_sqlite_classes = ["SharedSkyRoom"]` + WebSocket Hibernation API (`ctx.acceptWebSocket`) for zero idle compute cost and durable SQLite Signal Forge echo persistence.
- **ADR-015 (2026-12-06): Live Shared Sky Activation (`wss://drift.thingsunimagined.com/ws`)**
  Deployed `drift-shared-sky` Worker on custom domain `drift.thingsunimagined.com`, set `DEFAULT_RELAY_URL = 'wss://drift.thingsunimagined.com/ws'` in `flight/presence.js` (with `?relay=off` offline opt-out), allowed `*.things-unimagined.pages.dev` preview origins + browser HTML root `/` redirect in `worker/src/index.js`, and added scoped CSP `connect-src` + `media-src blob:` blocks for `/orbit/*` and `/exhibitions/drift/*` in `things-unimagined/public/_headers`.
- **ADR-016 (2026-12-06): Modular Landmarks 5 & 6 (`flight/landmarks-p4.js`) with Generative Forge & Non-Combat Kinetic Mastery**
  Extracted Signal Forge Citadel and Sentinel Kinetic Arena into `flight/landmarks-p4.js` using merged kiln geometry + `InstancedMesh` pools; added contextual `#forgeBar` signature composition with 48-instance rising light sculptures, and evolved Sentinel Arena into a dual-play kinetic precision playground where Ring Gate fly-throughs & Drift/near-miss pulses neutralize evasive drones and trigger Gold Overdrive chain-reactions alongside plasma weapons.
- **ADR-017 (2026-12-06): Local-First Personal Exploration Archive (`flight/archive.js`)**
  Persists structured visitor activity across `/orbit/` and `/exhibitions/drift/` in `localStorage` (`tu-drift-archive-v1`) paired with a guarded `IndexedDB` blob store (`tu-drift-archive-media-v1`, capped at 12 postcards with automatic `localStorage`-only fallback) and an explicit 2-step `Clear Local Archive` privacy reset.
- **ADR-018 (2026-12-06): Zero-Reload Radical Tier-2 Region Switching (`flight/porcelain.js`)**
  Partitions *The Porcelain Expanse* inside `porcelainWorldGroup` (`visible = false` in Meridian -> `0` idle draws) and swaps cleanly with `meridianWorldGroup` behind a 0.9s `#shroud.porcelain` Bone Aperture Veil, shifting TSL sky dome, studio lighting, ivory depth fog, acoustic low-gravity physics, non-combat HUD contrast, and Shared Sky sector without reloading WebGPU/WebGL2 context.
- **ADR-019 (2026-12-06): Shared Sky Protocol v4 (`sector=porcelain` Isolation & Sanitized `forge_echo.sig`)**
  Extended `worker/src/index.js`, `server/relay.mjs`, and `flight/presence.js` with `'porcelain'` sector partitioning (`SharedSky.setSector()`) and strict allowlist sanitization (`sanitizeForgeSig`) for optional generative sculpture payloads on `forge_echo`.
- **ADR-020 (2026-12-06): Second Tier-2 Region *The Ink Sea* & Cosmos / Bone / Ink Spatial Triptych (`flight/inksea.js`)**
  Completed the 3-realm spatial triptych with `inkWorldGroup` (`0` idle draws outside Ink Sea; `40` active draws desktop & mobile) using pure TSL glossy obsidian ocean (`fog: false` with analytical mid-range rice-paper horizon mist so scene fog never washes out the dark lacquer surface), TSL rice-paper/sumi-wash sky dome, instanced brushed-obsidian stelae & torii gates, non-punitive `y >= 4.5 m` floor cushion, low-altitude calligraphic droplet spray + Brushstroke Surge, bowed cello/taiko audio, and calm non-combat HUD hiding Score/Flow/weapons in both Porcelain Expanse and Ink Sea.
- **ADR-021 (2026-12-06): 3 Unlockable Sculptural Vessel Hulls & Shared Sky Protocol v5 (`flight/ship.js`, `worker/src/index.js`, `server/relay.mjs`, `flight/presence.js`)**
  Expanded vessel identity beyond color trims into 3 distinct architectural silhouettes (`interceptor`, `glider`, `dart`) persisted in `tu-drift-hull-v1` with zero-leak live hot-swap (`disposeShipRig` + contrail anchor remount) across `/orbit/`, `/exhibitions/drift/`, Ghosts, and Shared Sky v5 (`protocol: 5`, `'ink'` sector + sanitized `hull: 0|1|2`, 100% backward compatible with v4 clients/Worker).
- **ADR-022 (2026-12-06): Shareable Editorial Museum Passport Collector Sheet (`flight/capture.js`, `flight/archive.js`)**
  Added client-side offscreen 2D canvas Passport Sheet export (`16:9` `1600x900` and `9:16` `900x1600` PNG) inside the Exploration Archive using `The Aperture` display typography, Aperture emblem, Hull silhouette + Trim swatch, 6 Passport Stamps (`000`-`005`), 3-Realm Awakening crest, verified local stats, and exact Sky Melody staff notation.
- **ADR-023 (2026-12-06): Accessibility (`prefers-reduced-motion` + Focus Restoration), Deferred Gamepad, Refreshed Media & Exhibition `002` Graduation**
  Implemented `prefers-reduced-motion: reduce` motion damping and dialog focus restoration (`showPanelModal()`), explicitly deferred Gamepad API per owner direction, recaptured zero-HUD Phase 5 WebP/MP4/OG museum media, and graduated Exhibition `002` (`tu-002` DRIFT MONOLITH) from `Preview` to `Open` across the museum while keeping `003` MENISCUS as `preview` and historical Journal 004 prose untouched.
- **ADR-024 (2026-12-08): Hybrid "Kinematic Ship, Dynamic World" Lazy Rapier WASM Physics (`flight/physics.js`, `flight/physics-rapier.js`)**
  Integrated `@dimforge/rapier3d-compat` (`0.21.0`) exclusively on DRIFT MONOLITH as a separate lazy chunk (`rapier-physics.js`) fetched after frame 1 renders, keeping `/orbit/` and `#home-orbit` 100% Rapier-free (`+0` bytes, `0` WASM requests).
- **ADR-025 (2026-12-08): Triple-Layer WebGPU Compute Physics (`flight/compute-physics.js`) with Shared Velocity-Stretched TSL Shaders & WebGL2 Parity**
  Added Three.js r187 TSL WGSL compute shaders (`StorageInstancedBufferAttribute` + `Fn().compute(count)` + `renderer.compute()`) exclusively on DRIFT MONOLITH (`+0` bytes on `/orbit/` and `#home-orbit`, zero new npm dependencies, zero CSP changes) simulating `18,432` desktop / `4,608` mobile particles across Meridian Frontier (Singularity gravity + polar jets + ship wake + shockwaves), GPU Impact Sparks (ballistic + Singularity pull + Ink Sea surface bounce), *The Porcelain Expanse* (arch thermals + Rapier pendulum wake coupling), and *The Ink Sea* (ocean-swell hydrodynamic Brushstroke Surge spray). Paired with a unified `InstancedBufferGeometry` velocity-stretched faceted shard shader and automatic WebGL2 parity fallback (`1,792` desktop / `832` mobile + CPU spark pool) plus `?compute=off` opt-out; also fixed `rendererBadge` to inspect `renderer.backend.isWebGPUBackend` directly instead of minified `constructor.name`.

---

## 3. Measured Phase 6 -> Phase 7 Baselines (Dawn WebGPU + WebGL2 Under Production CSP, 2026-12-08)

See `ARCHITECTURE.md` Section 4 for complete Phase 0 through Phase 7 comparison tables:
- **Bundles & Isolation**:
  - `orbit.js`: **`1,273,934` bytes (`+0` bytes vs Phase 5 & 6; `public/orbit/*` bit-for-bit unchanged)**, `0` Rapier/compute overhead on `/orbit/` and `#home-orbit`.
  - `meridian.js`: **`1,447,620` bytes (`+27.58 KB` vs Phase 6 `1,420,039`, inside `~1.45 MB` budget)**, zero new dependencies, zero CSP edits.
  - `rapier-physics.js`: **`4,348,088` bytes (`+0` bytes)** lazy chunk loaded after frame 1 on `/exhibitions/drift/` and standalone `surface.html` only.
- **Real Dawn WebGPU WGSL Compute Proof (`verify_wgsl_compute.py`, Chromium Dawn Vulkan SwiftShader)**:
  - `isWebGPU: true`, `computeBackend: 'webgpu-compute'`, **`60`** compute dispatches, **`0.200 ms`** steady dispatch time (`0.651 ms` avg including first-frame pipeline init), **`18,432`** total GPU-resident particles (`8,192` Meridian + `2,048` Sparks + `4,096` Porcelain + `4,096` Ink Sea).
  - **Zero WGSL validation errors (`wgslErrors: []`), zero render compile errors (`renderCompileError: null`), zero console errors, zero shader warnings.**
  - **GPU Storage Buffer Readback (`renderer.getArrayBufferAsync`)**: Verified real GPU particle motion across all 4 kernels (`meridian: 200/200` moved, `porcelain: 200/200` moved, `ink: 197/200` moved, `sparks: 200/200` spawned from inactive `[0, -9999, 0, 0]` into live ballistic vectors).
- **WebGL2 Parity Fallback Desktop (`1440x900`, Production CSP)**:
  - `computeBackend: 'webgl2-fallback'`, `computeStepMs: 0.352 ms`, `1,792` field particles (`768` Meridian / `512` Porcelain / `512` Ink Sea) + `240` CPU sparks, `physicsBackend: 'rapier'`, **`108` Meridian / `39` Porcelain (`+0`) / `40` Ink Sea (`+0`)** draw calls, `0` console/page/CSP errors.
- **WebGL2 Parity Fallback Mobile (`390x844`, Production CSP)**:
  - `computeBackend: 'webgl2-fallback'`, `computeStepMs: 0.214-1.306 ms`, `832` field particles, `physicsBodies: { meridian: 64, porcelain: 10, ink: 11 }`, **`79` Meridian / `39` Porcelain / `40` Ink Sea** draw calls (`< 120` / `< 55` / `< 55`), **`0` HUD clipping/overlap (`[]`)** across all 3 realms and `/orbit/`, `0` errors.
- **Opt-Out (`?compute=off&physics=off`) & Standalone**:
  - `computeBackend: 'disabled'`, `physicsBackend: 'fallback'`, `rapierReqs: 0`, `draws: 107`, `0` errors.
  - Standalone `index.html` (`indexRapierReqs: 0`, `0` errors) and `surface.html` (`surfaceCompute: 'webgl2-fallback'`, `surfacePhysics: 'rapier'`, `0` errors) verified clean.
- **Museum Gates (`things-unimagined`)**:
  - `npm run build:discovery` rebuilt 46 discovery artifacts cleanly (`public/exhibitions/drift/index.md` & `public/llms-full.txt` synced with Phase 7 WebGPU Compute Physics copy).
  - `npm run verify:discovery` **`54/54` (`0` errors)**, `npm run check:journal` passed, `node tools/module-graph.mjs` passed, all 9 literal `build-preview.mjs` rewrite strings verified `[OK]`.

---

## 4. Production Deployment & Future Explorations

Phase 7 deployment history

1. **Live Production Endpoints**:
   - `nativesequence/drift-preview` `main` carries Phase 7 WebGPU Compute Physics source + standalone build (`meridian.js` + lazy `rapier-physics.js`) and keeps Cloudflare Worker `drift-shared-sky` Protocol v5 live at `https://drift.thingsunimagined.com`.
   - `nativesequence/things-unimagined` `main` auto-deploys DRIFT MONOLITH (`/exhibitions/drift/`) with WebGPU Compute Physics (with verified WebGL2 parity fallback), lazy `rapier-physics.js`, scoped `'wasm-unsafe-eval'` CSP strictly on `/exhibitions/drift/*`, synced discovery twins (`index.md`, `llms-full.txt`), and untouched Rapier/compute-free `/orbit/` to `https://thingsunimagined.com`.
2. **Future Optional Explorations (On Owner Request)**:
   - **Hardware WebGPU Device Audit**: Spot-check full 18.4K GPU compute particle density, Singularity polar jets, and GPU spark trails at 60-120 FPS on physical macOS/iOS Safari and desktop Chrome WebGPU (Metal/D3D12/Vulkan hardware GPU) devices.
   - **Meridian Surface Planetary Rover (`flight/surface-vehicle.patch`)**: Wheeled/hover rover traversal combining Rapier raycast vehicle physics with WebGPU compute terrain dust plumes.
   - **Deferred Gamepad API**: Still explicitly deferred per owner scope direction until requested.
   - **Future museum exhibitions** can extend the station and passport lists together. The Listening is now station 006 on the feature branch.
