# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-08`
Production branches (Phase 6 live on `main`):
- `nativesequence/drift-preview`: `main` (Phase 6 promoted from `feat/drift-phase-6`, `999943a`; Shared Sky Worker v5 live on `drift.thingsunimagined.com`)
- `nativesequence/things-unimagined`: `main` (Phase 6 promoted from `feat/drift-phase-6`, `80e3bce`, auto-deploying to `thingsunimagined.com`)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete & Live on `main`.**
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Live on `main`** (`drift-preview` `4daae97`, `things-unimagined` `5fe4b6b`).
- **Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)**: **Complete & Live on `main`** (`drift-preview` `75cdd12`, `things-unimagined` `5d9a85b`).
- **Phase 3 (Viral Infrastructure, Capture Ladder, Playable Deep Links & Live Shared Sky)**: **Complete & Live on `main`** (`drift-preview` `b257b5f`, `things-unimagined` `506d6f6`, live Worker at `wss://drift.thingsunimagined.com/ws`).
- **Phase 4 (Landmarks 5 & 6, Personal Exploration Archive & First Radical Tier-2 Region: *The Porcelain Expanse*)**: **Complete & Live on `main`** (`drift-preview` `ed69924`, `things-unimagined` `ae4409c`).
- **Phase 5 (The Flagship Finish - *The Ink Sea*, 3 Unlockable Sculptural Vessel Hulls, Shareable Museum Passport Sheet, Accessibility, Refreshed Media & Exhibition `002` Graduation)**: **Complete & Live on `main`** (`drift-preview` `feac377`, `things-unimagined` `1dd497e`).
- **Phase 6 (Hybrid Tactile Rapier Physics - "Kinematic Ship, Dynamic World")**: **Complete & Live on `main`** (`drift-preview` promoted from `999943a`, `things-unimagined` `80e3bce`).
  - **Core Architecture (`flight/physics.js`, `flight/physics-rapier.js`, `scripts/build.mjs`)**:
    - Implemented a strict **Hybrid "Kinematic Ship, Dynamic World"** pipeline using `@dimforge/rapier3d-compat` (`0.21.0`): `FlightKinematics` stays 100% owner of analytical ship steering, Drift, Snap-Out Boost, Singularity slingshot, and deterministic `?ghost=` / Daily routes while mirroring the player ship into Rapier as a `KinematicPositionBased` collider.
    - Isolated the entire Rapier WASM runtime, world builders, contact router, and tree-shakeable impact audio attachment (`attachPhysicsAudio(audio)` in `flight/audio.js`) into a separate DRIFT-only lazy chunk (`rapier-physics.js`, `4,348,088` bytes) emitted alongside `meridian.js` in `exhibitions/drift/` and standalone root.
    - `/orbit/` (`orbit.js`, `1,273,934` bytes, `+0` bytes vs Phase 5; `public/orbit/*` bit-for-bit unchanged) and `#home-orbit` remain **100% Rapier-free (`0` WASM requests)**; initial `meridian.js` grew only **`+14.64 KB`** (`1,405,052 -> 1,420,039` bytes, strictly `< 15 KB`).
    - Lazy-loaded asynchronously via dynamic `import()` strictly **after frame 1 renders** (`physics.scheduleBoot()`), with `?physics=off` opt-out and silent zero-error fallback to analytical JS. Runs 3 isolated sleeping Rapier `World` instances (`meridian`, `porcelain`, `ink`) with fixed `1/60 s` accumulator (max `2` substeps), one-time WASM JIT warmup, dynamic body caps (`<= 64` mobile / `<= 110` desktop), and **`+0` draw calls**.
  - **5 Tactile World Physics Systems Across All 3 Realms**:
    - **A. DRIFT MONOLITH (`flight/landmarks.js`, `flight/audio.js`)**: All 5 sculpted `D-R-I-F-T` letters bound to compound-box zero-G dynamic rigid bodies (`restitution: 0.62`, CCD on fast impacts) for true domino collisions (`D -> R -> I -> F -> T`), pooled physical ceramic/brass debris shards (`17` mobile / `52` desktop) spawned off `±Z` faces clear of the domino lane, contact sparks + stereo-panned `ceramicClink`/`brassChime`, and clean kinematic `KeyR` gravitational reassembly.
    - **B. *The Porcelain Expanse* (`flight/porcelain.js`)**: All 10 giant 132 m plumb pendulums upgraded to real **Rapier `JointData.spherical`** pendulums anchored to fixed ceiling pivots under `g = -9.8 m/s^2`, swinging physically in 3D elliptical arcs from aerodynamic wake fly-bys or hull taps and chiming `audio.porcelainBell()`.
    - **C. Meridian Asteroid Billiards & Singularity Capture (`flight/meridian.js`)**: All 36 `SHARD_COUNT` obsidian asteroids bound to sleeping zero-G dynamic rigid bodies for billiard chains (`asteroidThud`), with real centripetal + tangential orbital capture forces inside `< 260 m` of `SINGULARITY_POS` and clean respawn past `< 54 m`.
    - **D. Sentinel Kinetic Arena (`flight/landmarks-p4.js`)**: All 6 Volatile Plasma Cores bound to tethered dynamic sphere rigid bodies; glancing Drift taps or explosion waves bat live cores across the Arena like zero-G pinball, triggering automatic drone/Sovereign contact **`BILLIARD DETONATION`** Flow bursts.
    - **E. *The Ink Sea* (`flight/inksea.js`)**: All 11 `DROP_DEFS` floating ink-drop monoliths bound to buoyancy-spring + upright-righting-torque dynamic bodies that rock, tilt, and bob physically from high-speed sea-skim wakes with chalk ripple sparks (`40` draw calls preserved).
  - **CSP, Epistemic & UI Sync (`things-unimagined/public/_headers`, `web/museum/drift/index.html`, `public/exhibitions/drift/index.md`)**:
    - Added `'wasm-unsafe-eval'` to `script-src` **strictly on `/exhibitions/drift/*`** (leaving `/orbit/*` untouched without WASM).
    - Synced `Collaborate` and `Commission via Native Sequence` links from `things-unimagined/main` into `web/museum/{orbit,drift}/index.html` so `build:museum` produces zero unintended diff in `public/orbit/`.
    - Surfaced honest `PHYSICS: RAPIER WASM · X.XX MS` vs `PHYSICS: FALLBACK JS` badge (`#physicsStatusBadge`) in the Sector modal across all 3 realms and updated `index.html` / `index.md` epistemic metadata with zero em dashes. Removed `PHASE_6_KICKOFF.md` to maintain the 4 canonical continuity docs.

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
  Integrated `@dimforge/rapier3d-compat` (`0.21.0`) exclusively on DRIFT MONOLITH as a separate lazy chunk (`rapier-physics.js`) fetched after frame 1 renders, keeping `/orbit/` and `#home-orbit` 100% Rapier-free (`+0` bytes, `0` WASM requests) and keeping `meridian.js` growth to `+14.64 KB` (`< 15 KB`) by placing all Rapier world/collider/joint builders, contact routing, wake impulses, and tree-shakeable impact audio (`attachPhysicsAudio`) inside the lazy chunk. Preserved `FlightKinematics` as the sole analytical ship controller (`KinematicPositionBased` hull collider) so Drift, Snap-Out Boost, Singularity slingshot, and deterministic `?ghost=` / Daily routes remain untouched; added scoped `'wasm-unsafe-eval'` strictly to `/exhibitions/drift/*` CSP with `?physics=off` opt-out and silent analytical JS fallback.

---

## 3. Measured Phase 5 -> Phase 6 Baselines (Headless Chromium WebGL2 Under Production CSP, 2026-12-08)

See `ARCHITECTURE.md` Section 4 for complete Phase 0 through Phase 6 comparison tables:
- **Bundles & Isolation**:
  - `orbit.js`: **`1,273,934` bytes (`+0` bytes vs Phase 5; `public/orbit/*` bit-for-bit unchanged)**, `0` Rapier/WASM network requests on `/orbit/` and `#home-orbit`.
  - `meridian.js`: **`1,420,039` bytes (`+14.64 KB` vs Phase 5 `1,405,052`, strictly `< 15 KB`)**.
  - `rapier-physics.js`: **`4,348,088` bytes** lazy chunk loaded asynchronously after frame 1 on `/exhibitions/drift/` and standalone `surface.html` only.
- **Meridian Frontier Desktop (`1440x900`)**: `physicsBackend: 'rapier'`, **`0.204 ms`** avg step (`< 1.5 ms`), **`99`** dynamic bodies (`<= 110`), **`107`** draw calls (`+0`), Sector badge `PHYSICS: RAPIER WASM`, `0` console/page/CSP errors.
  - **Monolith Domino Proof**: Rammed only letter `D` -> `R` accelerated `0 -> 14.14 m/s`, `angSpeed: 1.23 rad/s`, `smashed: true`, cascaded to `I` (`12.21 m/s`) with physical ceramic/brass debris shard ricochets; `KeyR` cleanly reassembled all 5 letters (`postReasmSmashed: 0`).
  - **Asteroid Billiards & Singularity Capture**: Cue asteroid knocked target asteroid `0 -> 72.71 m/s` (`disturbed: true`); Singularity asteroid captured (`singCaptured: true`, radial pull `195 -> 189.7 m`, curved orbital vel `[-23.63, 0, 40.07]`).
  - **Arena Core Pinball**: Nudged Volatile Plasma Core collided physically with Sentinel drone -> `preAlive: 5 -> postAlive: 4`, automatic **`BILLIARD DETONATION`** (`billiardDetonations: 1`).
- ***The Porcelain Expanse* Desktop (`1440x900`)**: **`0.342 ms`** avg step, **`10`** spherical-joint pendulums, **`39`** draw calls (`+0`, `<= 39`), aerodynamic wake fly-by drove bob #0 `swingDeg: 0.26 -> 5.30 deg` (`bobSpeed: 3.0 -> 22.71 m/s`), `0` errors.
- ***The Ink Sea* Desktop (`1440x900`)**: **`0.406 ms`** avg step, **`11`** buoyant ink-drop monoliths, **`40`** draw calls (`+0`, `<= 40`), sea-skim wake rocked drop #0 (`bobOffset: 0.057 -> -5.98 m`, `tiltDeg: 0 -> 61.57 deg`), `0` errors.
- **Graceful Fallback (`?physics=off`)**: `physicsBackend: 'fallback'`, `rapierReqs: 0`, Sector badge `PHYSICS: FALLBACK JS`, all 5 Monolith letters shattered (`shatterCount: 5`) & reassembled (`postReasmSmashed: 0`), `0` errors.
- **Mobile (`390x844`)**: `physicsBackend: 'rapier'`, **`0.437 ms`** avg step, **`64`** dynamic bodies (`<= 64` cap), **`78` Meridian / `39` Porcelain / `40` Ink Sea** draw calls (`+0`), **`68`** mobile Orbit (`< 120`, `rapierReqs: 0`), `0` HUD overlap/clipping (`[]`), `0` errors.
- **Homepage `#home-orbit` & Standalone**: `#home-orbit` live portal (`tu-window` card, expand, `Escape` close) and `/orbit/` verified with `rapierReqs: 0`, `0` errors; standalone `index.html` (`0` Rapier requests) & `surface.html` (`physicsBackend: 'rapier'`) verified with `0` errors.
- **Museum Gates (`things-unimagined`)**: `npm run verify:discovery` **`52/52` (`0` errors)**, `npm run check:journal` passed, `node tools/module-graph.mjs` passed, `npm run preview` built `things-unimagined-preview.html` (`13.89 MB`) + 8 Orbital Atlas files with all 9 literal rewrite strings verified verbatim.

---

## 4. Production Deployment & Phase 7 Explorations

Phase 6 is live on `main` in both repositories:

1. **Live Production Endpoints**:
   - `nativesequence/drift-preview` `main` carries Phase 6 source + standalone build (`rapier-physics.js`) and keeps Cloudflare Worker `drift-shared-sky` Protocol v5 live at `https://drift.thingsunimagined.com`.
   - `nativesequence/things-unimagined` `main` auto-deploys DRIFT MONOLITH (`/exhibitions/drift/`) with lazy `rapier-physics.js`, scoped `'wasm-unsafe-eval'` CSP strictly on `/exhibitions/drift/*`, and untouched Rapier-free `/orbit/` to `https://thingsunimagined.com`.
2. **Phase 7 Optional / Future Explorations (On Owner Request)**:
   - **Meridian Surface Planetary Rover (`flight/surface-vehicle.patch`)**: Revisit planetary landing and wheeled/hover rover traversal using the now-proven lazy Rapier WASM physics pipeline (`rapier-physics.js` raycast vehicle / wheel colliders).
   - **Hardware WebGPU vs WebGL2 Device Audit**: Verify HDR/tone-mapping, Rapier step timings, touch controls, and haptics on physical macOS/iOS Safari and desktop Chrome WebGPU devices.
   - **Deferred Gamepad API**: Still explicitly deferred per owner scope direction until requested.
   - **Future Museum Exhibitions (`006+`)**: Connect new open exhibitions into `flight/atlas.js` and Museum Passport stamps as they open.
