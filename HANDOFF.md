# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-06`
Production branches (Phase 4 live on `main`; create `feat/drift-phase-5` off `main` for next milestone):
- `nativesequence/drift-preview`: `main` (Phase 4 promoted from `feat/drift-phase-4`, auto-deploying Shared Sky Worker v4 to `drift.thingsunimagined.com`)
- `nativesequence/things-unimagined`: `main` (Phase 4 promoted from `feat/drift-phase-4`, `ae4409c`, auto-deploying to `thingsunimagined.com`)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete & Live on `main`.**
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Live on `main`** (`drift-preview` `4daae97`, `things-unimagined` `5fe4b6b`).
- **Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)**: **Complete & Live on `main`** (`drift-preview` `75cdd12`, `things-unimagined` `5d9a85b`).
- **Phase 3 (Viral Infrastructure, Capture Ladder, Playable Deep Links & Live Shared Sky)**: **Complete & Live on `main`** (`drift-preview` `b257b5f`, `things-unimagined` `506d6f6`, live Worker at `wss://drift.thingsunimagined.com/ws`).
- **Phase 4 (Landmarks 5 & 6, Personal Exploration Archive & First Radical Tier-2 Region: *The Porcelain Expanse*)**: **Complete & Live on `main`** (`drift-preview` promoted from `e961369`, `things-unimagined` `ae4409c`).
  - **A. Landmark 5 & 6 Transformations (`flight/landmarks-p4.js`, `flight/meridian.js`, `flight/audio.js`, `worker/src/index.js`, `server/relay.mjs`)**:
    - **Landmark 5 - Signal Forge Citadel**: Rebuilt as a monumental merged obsidian, champagne-brass, and matte Bone-porcelain orbital kiln with TSL luminous hearth ripples disc, hovering crucible gem, TSL spire shaft, honest `LOCAL ECHOES` vs `GLOBAL ECHOES` plaque displaying the active signature, contextual `#forgeBar` quick-cycle composer dock (`Form`: `Helix` / `Crown` / `Lattice`, `Chord`: `C Lydian` / `D Dorian` / `A Aeolian`, `Palette`: `Solar Gold` / `Porcelain Cyan` / `Signal Lime`), 48-instance rising 12-second generative light sculpture with bespoke multi-voice harmonic bloom (`audio.forgeSculptureBloom()`), Archive logging, and sanitized `forge_echo.sig` broadcast across the Shared Sky.
    - **Landmark 6 - Sentinel Kinetic Arena**: Rebuilt into a kinetic precision stadium with 6 pooled `InstancedMesh` Kinetic Precision Ring Gates (10s Gold Overdrive flip), 3-draw-call instanced evasive Kinetic Drones + Wave 3+ Golden-Halo **Sovereign Resonator** (2 HP shield + `SOVEREIGN` lock reticle), pure-flight Drift/near-miss/Ring disarm pulses alongside plasma cannons & homing missiles, and 2-draw-call instanced Volatile Plasma Cores + pooled chain-reaction shockwave ring.
  - **B. Local-First Personal Exploration Archive (`flight/archive.js`)**:
    - Shared 5-tab museum modal (`J` key / Atlas & Sector dialog entries, zero extra 390px top-bar icons) across `/exhibitions/drift/` and `/orbit/`: **Discoveries & Passport** (`14` tracked discoveries/spectacles/stamps), **Daily Routes & Ghosts** (one-click Race Ghost & Copy Challenge Link), **Sky Melodies** (one-click Replay at Harp & Copy `?melody=` Link), **Forged Signals** (one-click Equip Signature), and **Postcards** (`IndexedDB` `320px` JPEG thumbnails & PNG re-download blobs with graceful `localStorage`-only fallback) + 2-step **Clear Local Archive** privacy reset.
  - **C. First Radical Tier-2 Visual Region Commission - *The Porcelain Expanse* (`flight/porcelain.js`, `flight/ship.js`, `flight/achievements.js`, `flight/audio.js`)**:
    - Reachable zero-reload through the 3-draw-call **Ivory Aperture Threshold Arch** at `(-210, 68, -680)` in Meridian Frontier, Sector Map (`07 · THRESHOLD · THE PORCELAIN EXPANSE`), or `?region=porcelain` deep link behind a 0.9s `#shroud.porcelain` Bone Aperture Veil, swapping `meridianWorldGroup.visible` <-> `porcelainWorldGroup.visible` (`0` idle draw calls when in Meridian; `39` total draw calls inside The Porcelain Expanse on desktop & mobile!).
    - Unmistakable daylight gallery architecture: TSL Warm Ivory Sky Dome, shifted Bone studio lighting + ivory depth fog, colossal fluted colonnades, sweeping cantilevered ceramic arches, tilted monumental rings, swaying Ink-obsidian & champagne-brass plumb pendulums, sunlit mineral dust motes, low-gravity acoustic drift physics with ascending harmonic thermal drafts, calm non-combat HUD (auto-hides Fire/Missile & switches to Ink-on-Bone contrast), acoustic stillness & porcelain bell chimes (`audio.porcelainBell()`, `audio.porcelainThermal()`), dark-space **Meridian Return Aperture**, and full Capture Ladder support stamping `THE PORCELAIN EXPANSE` on postcards.
    - Awakening all **Three Resonance Arches** illuminates `uPorcelainAwaken` gold-and-Signal (`#C7DA58`) filigree veins across the Expanse, logs `"The Porcelain Expanse Awakened"` in the Archive, and unlocks the exclusive **`Porcelain Ceramic` Vessel Trim** (matte Bone `#F1EEE7` hull, Ink `#11110F` contrast, Signal `#C7DA58` plasma, alabaster-gold contrails) usable across The Porcelain Expanse, Meridian Frontier, and Orbital Atlas.
  - **D. Shared Sky Protocol v4 (`worker/src/index.js`, `server/relay.mjs`, `flight/presence.js`)**:
    - Added `'porcelain'` to `VALID_SECTORS` (`orbit`, `meridian`, `porcelain`), `SharedSky.setSector()` clean reconnection with epoch guard, strict `sanitizeForgeSig()` for optional `forge_echo.sig`, `/stats` reporting `porcelain` pilot counts, and `/health` `protocol: 4` (100% backward compatible with live Phase 3 Worker/clients until the Worker is redeployed).
  - Synced museum templates (`web/museum/{orbit,drift}`), standalone shells (`web/`), plain Markdown twins (`public/orbit/index.md`, `public/exhibitions/drift/index.md`), `worker/README.md`, verified all 9 `build-preview.mjs` rewrite strings + `48/48` `verify:discovery` + `check:journal`, and removed `PHASE_4_KICKOFF.md` to return to the 4 canonical continuity documents.

---

## 2. Architecture & Creative Decision Log (ADR)

- **ADR-001 (2026-12-05): Lean 4-Document Continuity System**
  Keep exactly four canonical docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`) in `drift-preview`.
- **ADR-002 (2026-12-05): Incremental Shared Modules (`flight/kinematics.js`, `flight/camera.js`, `flight/hud.js`)**
  Share flight physics, dynamic camera, contrails, trims, and diegetic 3D HUD across `/orbit/` and `/exhibitions/drift/` while letting each scene keep distinct atmosphere and speed scales.
- **ADR-003 (2026-12-05): Preserve `build-preview.mjs` Rewrite Strings & `parentOrganization` JSON-LD**
  Verified all literal rewrites in `things-unimagined/tools/build-preview.mjs` pass verbatim after minification; preserved `Native Sequence` `parentOrganization` entity separation in both museum HTML templates.
- **ADR-004 (2026-12-05): Honest Local/Global Signal Forge Echo Counter**
  Displays `0`-based `LOCAL ECHOES` / `PERSONAL HEARTH · LOCAL STORAGE` when solo/offline and switches cleanly to verified `GLOBAL ECHOES` / `SHARED SKY · VERIFIED RELAY` only when connected to a live Shared Sky relay.
- **ADR-005 (2026-12-05): Cross-Surface Vessel Identity & Museum Passport**
  Shared `AchievementStore` (`localStorage`) synchronizes unlocked Meridian Achievement trims, Museum Passport exhibition trims, special region trims (`Porcelain Ceramic`), thruster plasma tints, and wingtip contrails across `/orbit/` and `/exhibitions/drift/`.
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
  Encodes flight trails at 4 Hz with error-carried `0.8m` position deltas + absolute quantized yaw/pitch + trim index + optional Daily seed and 6 gate splits, keeping URLs compact (`< 700` chars for 25s) with sub-meter end accuracy (`0.27m` measured at 360 m/s) and zero server dependency.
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
  Extended `worker/src/index.js`, `server/relay.mjs`, and `flight/presence.js` with `'porcelain'` sector partitioning (`SharedSky.setSector()`) and strict allowlist sanitization (`sanitizeForgeSig`) for optional generative sculpture payloads on `forge_echo`, preserving 100% backward compatibility with Phase 3 clients and live Worker.

---

## 3. Measured Phase 3 -> Phase 4 Baselines (Headless Chromium WebGL2, 2026-12-06)

See `ARCHITECTURE.md` Section 4 for complete Phase 0 / 1 / 2 / 3 / 4 comparison tables:
- `/exhibitions/drift/` Desktop `1440x900` (Meridian Frontier): `103` baseline / `96` Forge sculpture / `82.3` (`83` max) Sentinel Kinetic Arena / `87` (`88` max) post-return (`< 250` budget, zero draw-call leak), `0` console/page/shader errors, `1,354,049` bytes.
- `/exhibitions/drift/` Desktop `1440x900` (*The Porcelain Expanse*): **`39` avg / `39` max** (`< 250` budget), `3/3` Resonance Arches awakened -> `Porcelain Ceramic` trim unlocked, `16:9` PNG Postcard (`1600x900`, `THE PORCELAIN EXPANSE`) captured, `0` errors.
- `/exhibitions/drift/` Mobile `390x844`: **`78` avg / `78` max** Meridian & Forge (`< 120` budget) and **`39` avg / `39` max** inside *The Porcelain Expanse* (`< 55` mobile target), `0` clipping, `0` header/mid/forge overlap (`forgeInternalOverlap: false`, `midOverlap: false`), `0` title wrap, `0` errors.
- `/orbit/` Desktop `1440x900`: **`166` avg / `166` max** (`< 250` budget, `+0` draws vs Phase 3), shared 5-tab Exploration Archive & `Porcelain Ceramic` trim synced, 2-step Clear Archive verified (`0/0/0/0/0`), `0` errors, `1,246,932` bytes.
- `/orbit/` Mobile `390x844`: **`65 / 65` draw calls** (`< 120` budget, `+0` draws), `0` clipping, `0` overlap, `0` title wrap, `0` errors.
- `/` Homepage `#home-orbit` `1280x800`: card hides `.hud-top` & `#hud3d` (`opacity: 0`), `tu-orbit-presence` hidden offline, expands smoothly (`tu-orbit-open`), closes cleanly on `Escape` (`tuWindow: true`), `0` errors.
- Standalone `index.html` & `surface.html`: `0` console/page errors, full Phase 4 parity (`#forgeBar`, Archive, Porcelain Expanse).
- Live 2-Tab Shared Sky v4 verification (`server/relay.mjs` + `?relay=ws://127.0.0.1:8123/ws`): both tabs connected (`2 PILOTS`, `live: true`), Tab 1 forged custom `{ form: 'lattice', chord: 'aeolian', palette: 'signal' }` -> Tab 2 bloomed exact `lattice` sculpture + `GLOBAL ECHOES = 1`; Tab 2 entered *The Porcelain Expanse* -> switched cleanly to `sector: 'porcelain'` (`1 PILOT` each; `/health` `protocol: 4, beacons: false`; `/stats` `sectors: { orbit: 0, meridian: 1, porcelain: 1 }`), `0` errors.
- Museum discovery & editorial gates (`things-unimagined`): `npm run verify:discovery` passed `48/48` checks (`0` errors), `npm run check:journal` passed, `node tools/module-graph.mjs` passed, and all 9 `tools/build-preview.mjs` rewrite strings verified verbatim.

---

## 4. Next Milestone Pickup: Phase 5 - Second Tier-2 Region, Hardware WebGPU Polish & Exhibition Curation

Branch `feat/drift-phase-5` off `main` in both repositories (verify `https://drift.thingsunimagined.com/health` reports `protocol: 4` after Cloudflare Workers Builds completes for `worker/src/index.js`):

1. **Second Radical Tier-2 Visual Region Commission (*The Ink Sea* or *Meridian Surface*)**:
   - Follow the zero-reload `WorldGroup` pattern established by `flight/porcelain.js`: prototype **The Ink Sea** (high-contrast monochrome calligraphic fluid expanse with TSL brushed-ink horizon swells and acoustic cello resonance) or revive the archived rover (`flight/surface-vehicle.patch`) as **Meridian Surface**, keeping mobile draw calls `< 55` and zero idle draw bloat.
2. **Hardware WebGPU Visual & HDR Polish**:
   - Audit WebGPU vs WebGL2 visual parity on hardware GPUs (macOS/iOS Safari WebGPU, Chrome Desktop WebGPU), optional subtle bloom/tone-mapping headroom on WebGPU HDR displays matching `things-unimagined`'s homepage HDR pass, and audio/haptics tuning on real touch devices.
3. **Exhibition Cross-Links & Museum Seasonal Curation**:
   - Extend the Exploration Archive with shareable Museum Passport summary cards (`16:9` / `9:16` collector sheet) and connect upcoming museum exhibitions (`006+`) into `flight/atlas.js` as they launch.
