# Project DRIFT - Kickoff: Phase 0 (Time-Boxed Audit) + Phase 1 (Tactile Flight, Cohesion & Museum Sync)

Read [PROJECT_DRIFT.md](./PROJECT_DRIFT.md) (v2) carefully first. It is our canonical creative and technical specification.

Your mission in this session is to complete a **tight, time-boxed Phase 0 audit** and immediately ship **Phase 1** as real, browser-verified code across all active DRIFT surfaces in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) and [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined). **Do not stop after writing documentation.**

## 1. Repositories, Live URLs & Branch Discipline

1. Inspect these source files and live surfaces first:
   - **DRIFT Source ([nativesequence/drift-preview](https://github.com/nativesequence/drift-preview))**:
     - [README.md](https://github.com/nativesequence/drift-preview/blob/main/README.md) & [scripts/build.mjs](https://github.com/nativesequence/drift-preview/blob/main/scripts/build.mjs)
     - [flight/main.js](https://github.com/nativesequence/drift-preview/blob/main/flight/main.js) (`/orbit/`) & [flight/meridian.js](https://github.com/nativesequence/drift-preview/blob/main/flight/meridian.js) (`/exhibitions/drift/`)
     - [flight/atlas.js](https://github.com/nativesequence/drift-preview/blob/main/flight/atlas.js), [flight/ship.js](https://github.com/nativesequence/drift-preview/blob/main/flight/ship.js), [flight/audio.js](https://github.com/nativesequence/drift-preview/blob/main/flight/audio.js), [flight/achievements.js](https://github.com/nativesequence/drift-preview/blob/main/flight/achievements.js), [flight/presence.js](https://github.com/nativesequence/drift-preview/blob/main/flight/presence.js), [flight/embed.js](https://github.com/nativesequence/drift-preview/blob/main/flight/embed.js), [flight/surface-vehicle.patch](https://github.com/nativesequence/drift-preview/blob/main/flight/surface-vehicle.patch)
     - [server/relay.mjs](https://github.com/nativesequence/drift-preview/blob/main/server/relay.mjs) & [web/](https://github.com/nativesequence/drift-preview/tree/main/web)
   - **Museum Integration ([nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined))**:
     - [HANDOFF.md](https://github.com/nativesequence/things-unimagined/blob/main/HANDOFF.md) & [docs/ANTIGRAVITY-UPDATE.md](https://github.com/nativesequence/things-unimagined/blob/main/docs/ANTIGRAVITY-UPDATE.md)
     - [public/museum/reel/orbit-portal.js](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/reel/orbit-portal.js)
     - [public/museum/catalogue.json](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/catalogue.json)
     - [public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers) & [public/orbit/index.md](https://github.com/nativesequence/things-unimagined/blob/main/public/orbit/index.md)
   - **Live Reference Pages**:
     - Homepage Live Portal: https://thingsunimagined.com/
     - Orbital Atlas: https://thingsunimagined.com/orbit/
     - DRIFT MONOLITH: https://thingsunimagined.com/exhibitions/drift/
2. Continue working on branch `feat/drift-phase-1` in `nativesequence/drift-preview` and create a matching `feat/drift-phase-1` branch off `main` in `nativesequence/things-unimagined`.
3. **Never push or merge to `main` (production) without explicit owner approval.** Never touch `nativesequence/mote` or `nativesequence/native-sequence`.

## 2. Hard Invariants (Do Not Break)

- Never hand-edit bundled `orbit.js` or `meridian.js`; edit `drift-preview/flight/*` and `drift-preview/web/*`, then run `npm run build:museum`.
- Preserve `window.__tuOrbit` (`flight/embed.js`), `html.tu-window` window mode, `#space`, `#shroud`, `#instructions`, `#launch`, `#toast`, `#audioBtn`, and `dialog[open]` Escape rules so the homepage `#home-orbit` portal stays seamless.
- Preserve the literal strings `/exhibitions/drift/?entry=descent` and `/orbit/?entry=ascent` (required by `things-unimagined/tools/build-preview.mjs`).
- Keep `The Aperture` `@font-face` block in `orbit.css`; never alter the Aperture logo/emblem; use plain hyphens (`-`) with **zero em dashes** in all copy and docs.
- Author all shaders in Three.js TSL with verified **WebGPU + WebGL2 visual parity** (zero compute-only visuals without fallback, zero console or shader errors).
- Stay inside the quantitative budgets in `PROJECT_DRIFT.md` Section 10 (<120 draw calls mobile, <250 desktop, clean 390px mobile HUD, zero leaks).

## 3. Phase 0 Deliverables (Keep Concise - Then Code Immediately)

1. Serve `nativesequence/things-unimagined/public` locally and inspect `/orbit/`, `/exhibitions/drift/`, `/#home-orbit`, and standalone `drift-preview` in a real headless browser (desktop 1440x900 + mobile 390x844, testing WebGL2 fallback as well). Capture baseline screenshots, FPS/draw-call metrics, and existing defects.
2. Complete the **4 canonical docs** in `nativesequence/drift-preview` (`PROJECT_DRIFT.md` is already here; add the other three without creating extra overlapping docs):
   - `PROJECT_DRIFT.md` (already committed on this branch)
   - `AGENTS.md` (guardrails, build/verify commands, embed invariants)
   - `ARCHITECTURE.md` (comparative version audit, shared module plan, performance baselines & budgets)
   - `HANDOFF.md` (live status, decisions, baseline metrics, next steps)

## 4. Phase 1 Code Deliverables (Ship All of These)

### A. Shared Tactile Zero-G Flight & Camera (`flight/kinematics.js`, `flight/camera.js`)
- Extract shared flight physics and camera logic used by both `flight/main.js` (`/orbit/`) and `flight/meridian.js` (`/exhibitions/drift/`).
- Implement **Decoupled Zero-G Drift** (`C` / `KeyQ` / `Control` on desktop; dedicated ergonomic `DRIFT` hold button on mobile/HUD): preserve momentum vector with low angular drag while letting the pilot yaw/pitch freely around landmarks, asteroids, and the Singularity, releasing into a **Snap-Out Boost** impulse with FOV kick, camera sway, thruster flare, and audio rush.
- Add **Near-Miss Adrenaline** detection for close high-speed skims past stations, asteroids, monolith structures, and the Singularity rim (sparks, velocity surge, stereo audio zing, and Flow boost in Meridian).
- Add clean **explosion/spark object pooling** in `meridian.js` (eliminate per-impact `SphereGeometry` / `MeshBasicMaterial` allocations and leaks).

### B. Diegetic 3D Screen-Space HUD (`flight/hud.js`)
- Project the active `findNearestLockTarget()` in Meridian onto a crisp animated 3D screen-space lock bracket with subtle target-acquire audio ping.
- Project the currently selected station (`/orbit/`) or landmark (`/exhibitions/drift/`) onto screen space; clamp a sleek minimal directional chevron + distance indicator near viewport edges when off-screen.
- Ensure all new HUD overlays hide cleanly under `html.tu-window` inside the homepage card and fit cleanly on a 390px mobile screen without clipping.

### C. Flow Resonance Chain, Slipstream Rings & Honest Signal Forge (`/exhibitions/drift/`)
- Implement a restrained, diegetic **Flow Resonance Multiplier (`x1` -> `x8`)** with decaying resonance bar, pitch-climbing harmonic chimes in `flight/audio.js`, scaling wingtip contrail intensity, and persistent **Personal Best** (`localStorage`).
- Add clean, architectural **Slipstream Boost Rings** threading high-speed lines between the 6 landmarks so pilots can surf across the 2,400m frontier while chaining Flow naturally.
- Fix the epistemic violation in `meridian.js`: remove the hardcoded `forgeCount = 1042` and replace it with an honest local personal echo counter clearly labeled as local until Phase 3 connects the Cloudflare global relay.

### D. Orbital Atlas Upgrades, MOTE (`000`), Cross-Version Vessel Identity & Standalone Cleanup
- Add **Exhibition 000 - MOTE** (`/exhibitions/mote/`) to `DESTINATIONS` in `flight/atlas.js` with a bespoke porcelain-and-gold orbital visor core in `flight/main.js` (placed clear of planets and the asteroid belt).
- Sync `web/museum/orbit/index.html` (wall text, meta description, JSON-LD, noscript links) and `things-unimagined/public/orbit/index.md` so all active exhibitions (`000` MOTE through `005` THE SECOND HAND) are accurate.
- Load `AchievementStore` in **both** `/orbit/` and `/exhibitions/drift/` so unlocked vessel trims, thruster plasma tints, and wingtip contrails carry seamlessly across both worlds (add lightweight contrails + quick trim switcher to `/orbit/`).
- Add **Museum Passport** unlocks: docking at museum exhibitions in `/orbit/` unlocks bespoke exhibition-themed trims/contrails (for example *Mote Visor*, *Meniscus Acoustic*, *Living Lattice*, *Second Hand Pigment*).
- Add subtle scenic Slipstream Rings between major stations in `/orbit/`.
- Clean up stale "Exhibition 003 / Meridian Surface" copy and relative fallback links in standalone `web/index.html` and `web/surface.html` (keeping `build:museum` paths intact).

## 5. Verification & Handoff

1. Run `npm run build:museum` (and verify standalone `npm run build` succeeds cleanly).
2. Visually verify in a real headless browser across **desktop (1440x900)** and **mobile (390x844)** on:
   - `/orbit/` (pre-launch, active flight + Drift, MOTE station visible, Atlas panel, mobile HUD)
   - `/exhibitions/drift/` (active flight + Drift, Slipstream Ring pass, Flow multiplier active, 3D lock bracket, honest Signal Forge counter, mobile HUD)
   - `/` homepage `#home-orbit` live portal (card renders cleanly with HUD hidden, expands cleanly to fullscreen, Escape closes cleanly)
3. Verify WebGL2 fallback, zero console/shader errors, and compare post-change FPS and draw calls against your Phase 0 baseline.
4. Update `HANDOFF.md` and `ARCHITECTURE.md` with measured before/after metrics and next steps for Phase 2 (you may remove `PHASE_1_KICKOFF.md` once Phase 1 is complete so the repo stays at the 4 canonical docs), then commit and push clean checkpoints on `feat/drift-phase-1` in both repos (do NOT push/merge to `main`).
