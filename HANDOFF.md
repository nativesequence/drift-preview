# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-05`
Active feature branches:
- `nativesequence/drift-preview`: `feat/drift-phase-1`
- `nativesequence/things-unimagined`: `feat/drift-phase-1` (branched from `main` at `f4d8e9f`)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete.**
  - Audited all active surfaces (`/orbit/`, `/exhibitions/drift/`, `/` homepage `#home-orbit`, standalone `web/*`, `server/relay.mjs`, `flight/surface-vehicle.patch`) and established the 4 canonical docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`).
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Browser-Verified.**
  - **A. Shared Tactile Flight & Camera (`flight/kinematics.js`, `flight/camera.js`)**:
    - Extracted shared 6-DOF kinematics and chase camera across `/orbit/` and `/exhibitions/drift/`.
    - Shipped **Decoupled Zero-G Drift** (`C` / `Q` / `Ctrl` / mobile `DRIFT` pill) with preserved momentum, lateral camera sway, thruster flare, and **Snap-Out Boost** impulse + FOV kick + audio surge on release.
    - Shipped **Near-Miss Adrenaline** detection (stereo `StereoPannerNode` flyby zing, velocity surge, wingtip sparks, Flow boost in Meridian).
    - Replaced unpooled explosion/spark/bolt/missile allocations in `meridian.js` with pre-allocated shockwave/bolt/missile pools + a single-draw-call `InstancedMesh` spark pool (`MAX_SPARKS = 240` desktop / `140` mobile).
  - **B. Diegetic 3D Screen-Space HUD (`flight/hud.js`)**:
    - Zero-lag 3D projection (`camera.updateMatrixWorld()` prior to project) for selected station/landmark diamond reticle and clamped off-screen directional chevron + distance readout.
    - Animated 4-corner 3D lock-on bracket tracking `findNearestLockTarget()` in Meridian with subtle target-acquire audio ping.
    - Automatically hidden under `html.tu-window` inside the homepage `#home-orbit` card.
    - Resolved the Phase 0 `390px` mobile header collision on `/exhibitions/drift/` and centered `#interactBtn` cleanly above the bottom HUD bar.
  - **C. Flow Resonance, Slipstream Rings & Honest Signal Forge (`/exhibitions/drift/`)**:
    - Shipped diegetic **Flow Resonance (`x1`-`x8`)** pill (`#flowHud`) with decaying progress bar, pitch-climbing pentatonic harmonic audio (`audio.flowChime()`), scaling wingtip contrail intensity, and persistent Personal Best (`tu-drift-flow-pb-v1`).
    - Added 10 architectural **Slipstream Boost Rings** threading all 6 landmarks using only 3 `InstancedMesh` draw calls total.
    - Removed hardcoded `forgeCount = 1042` epistemic violation; Signal Forge Citadel now displays an honest `0`-based personal local echo counter (`SIGNAL FORGE · LOCAL ECHOES` / `PERSONAL HEARTH · LOCAL STORAGE`, stored in `tu-drift-local-echoes-v2`) until Phase 3's Cloudflare Durable Object relay goes live.
  - **D. Orbital Atlas Upgrades, MOTE (`000`), Cross-Version Vessel Identity & Standalone Cleanup**:
    - Added **Exhibition `000` - MOTE** (`/exhibitions/mote/`) to `flight/atlas.js` (`[-54, -2, -148]`) with a bespoke upright porcelain-and-gold orbital visor + filigree halo + orbiting stardust motes in `flight/main.js`.
    - Synced `web/museum/orbit/index.html`, `web/museum/drift/index.html`, `things-unimagined/public/orbit/index.md`, and `things-unimagined/public/exhibitions/drift/index.md` for all active exhibitions (`000`-`005`) while preserving `Native Sequence` `parentOrganization` Schema.org separation and `build-preview.mjs` rewrite strings.
    - Loaded `AchievementStore` across both `/orbit/` and `/exhibitions/drift/` with shared wingtip contrails, plasma tints, and **Museum Passport** docking unlocks (*Mote Visor*, *From Within Signal*, *Meniscus Acoustic*, *Living Lattice*, *Second Hand Pigment*).
    - Added 5 scenic Slipstream Boost Rings in `/orbit/` (2 `InstancedMesh` draw calls).
    - Cleaned up stale "Exhibition 003 / Meridian Surface / Meridian Sanctuary" copy, em dashes, and `/ws` 404 console errors in standalone `web/index.html`, `web/surface.html`, and `web/orbit.css` (with `data-standalone="1"` relative transit).
    - Removed `PHASE_1_KICKOFF.md` so the repository stays at the 4 canonical continuity documents.

---

## 2. Architecture & Creative Decision Log (ADR)

- **ADR-001 (2026-12-05): Lean 4-Document Continuity System**
  Keep exactly four canonical docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`) in `drift-preview`.
- **ADR-002 (2026-12-05): Incremental Shared Modules (`flight/kinematics.js`, `flight/camera.js`, `flight/hud.js`)**
  Share flight physics, dynamic camera, contrails, trims, and diegetic 3D HUD across `/orbit/` and `/exhibitions/drift/` while letting each scene keep distinct atmosphere and speed scales.
- **ADR-003 (2026-12-05): Preserve `build-preview.mjs` Rewrite Strings & `parentOrganization` JSON-LD**
  Verified all 5 rewrites in `things-unimagined/tools/build-preview.mjs` pass verbatim after Phase 1 minification; preserved `Native Sequence` `parentOrganization` entity separation in both museum HTML templates.
- **ADR-004 (2026-12-05): Honest Local Signal Forge Echo Counter**
  Replaced hardcoded `1042` with a `0`-based personal local echo counter (`tu-drift-local-echoes-v2`) clearly labeled `LOCAL ECHOES` / `PERSONAL HEARTH · LOCAL STORAGE` pending Phase 3's Cloudflare backend.
- **ADR-005 (2026-12-05): Cross-Surface Vessel Identity & Museum Passport**
  Shared `AchievementStore` (`localStorage`) synchronizes unlocked Meridian Achievement trims, Museum Passport exhibition trims, thruster plasma tints, and wingtip contrails across `/orbit/` and `/exhibitions/drift/`.
- **ADR-006 (2026-12-05): Bounded Draw Calls via Instanced VFX & Slipstream Pools**
  Pooled Meridian explosions/bolts/missiles + 1-draw-call `InstancedMesh` sparks and 2-3 draw-call `InstancedMesh` Slipstream Boost Rings keep desktop (`<= 178`) and mobile (`<= 87`) strictly inside budgets even mid-detonation.

---

## 3. Measured Before / After Baselines (Headless Chromium WebGL2, 2026-12-05)

See `ARCHITECTURE.md` Section 4 for full tables:
- `/orbit/` Desktop `1440x900`: `150.1 / 153` -> **`167.6 / 178` draw calls** (`< 250` budget), `0` console/page errors, `1,189,608` bytes.
- `/orbit/` Mobile `390x844`: `63 / 63` -> **`66 / 66` draw calls** (`< 120` budget), `0` errors, `0` clipping/overlap.
- `/exhibitions/drift/` Desktop `1440x900`: `116.4 / 121+` (unbounded) -> **`120.3` idle / `117.3` avg / `123` max mid-explosion** (`< 250` budget), `0` errors, `1,201,819` bytes.
- `/exhibitions/drift/` Mobile `390x844`: `83` (with header title collision) -> **`87 / 87` draw calls** (`< 120` budget), **`0` clipping, `0` header overlap, `0` title wrap**, `0` errors.
- `/` Homepage `#home-orbit`: card hides `.hud-top` and `#hud3d` cleanly (`opacity: 0`), expands seamlessly to fullscreen (`launched: true`), `Escape` closes cleanly back into card, `0` errors.
- Standalone `index.html` & `surface.html`: `1` WS 404 console error each -> **`0` console/page errors**, updated `002` copy verified.

*(Note: Headless Linux SwiftShader Vulkan drops `GPUDevice` on `createBuffer(mappedAtCreation: true)`, automatically exercising WebGL2 fallback; real-GPU WebGPU desktop/mobile validation stays scheduled for hardware testing alongside Phase 2/5.)*

---

## 4. Next Milestone Pickup: Phase 2 - Showpiece Landmarks & Emergent Interaction

Start on a fresh branch off `feat/drift-phase-1` (or continue once `feat/drift-phase-1` is reviewed/merged per owner direction):
1. **DRIFT MONOLITH Transformation (Origin)**: Upgrade the 3D letters into a destructible ceramic-and-brass architectural sculpture with pooled GPU-friendly debris shards, luminous interior passages, and gravitational reassembly sequences.
2. **Chromatic Harp Transformation (East)**: Upgrade into a monumental spatial instrument with harmonic chord synthesis, radial light shockwaves, and flight-path melody capture (`?melody=` codec prep for Phase 3).
3. **Singularity Slingshot Transformation (West)**: Add TSL gravitational lensing rim distortion around the event horizon, curved orbital trajectories, close-skim overdrive (`350+ m/s`), and gravitational Doppler pitch warp in `flight/audio.js`.
4. **Cross-Landmark Emergent Physics (Prism Observatory)**: Aligning all 3 Prism Observatory mirrors triggers sector-wide **Resonance Overdrive** that shifts sky palette warmth, supercharges nearby Slipstream Rings, and awakens dormant harmonic trails.
5. **Camera & Mobile Craft**: Add toggleable camera views (cinematic chase, tight close-follow, cockpit/first-person, photo cam) plus optional mobile Vibration API haptics and steering sensitivity tuning.
