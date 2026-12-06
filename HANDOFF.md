# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-06`
Production branches (Phase 3 live on `main`; create `feat/drift-phase-4` off `main` for next milestone):
- `nativesequence/drift-preview`: `main` (Phase 3 promoted from `feat/drift-phase-3`)
- `nativesequence/things-unimagined`: `main` (Phase 3 promoted from `feat/drift-phase-3`, `12fdb20`)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete & Live on `main`.**
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Live on `main`** (`drift-preview` `4daae97`, `things-unimagined` `5fe4b6b`).
- **Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)**: **Complete & Live on `main`** (`drift-preview` `75cdd12`, `things-unimagined` `5d9a85b`).
- **Phase 3 (Viral Infrastructure, Capture Ladder, Playable Deep Links & Live Shared Sky)**: **Complete & Live on `main`** (`drift-preview` `7f3b4ec`, `things-unimagined` `12fdb20`).
  - **A. Browser-Realistic Capture Ladder & DRIFT Director (`flight/capture.js`, `flight/camera.js`, `flight/audio.js`)**:
    - **Tier 1 - Flight Postcard (PNG, 100% Cross-Browser)**: Captures the live 3D canvas synchronously immediately after `renderer.render(scene, camera)` inside `frame()` (`capture.onPostRender()`), center-crops into `16:9` (`1600x900`) or `9:16` (`900x1600`), composites the exact Aperture emblem, loaded `The Aperture` display typography, crisp monospace telemetry (location, speed/peak speed, Flow/Daily/Melody/Passport metadata, trim name), and `thingsunimagined.com` stamp, sharing via `navigator.share({ files })` with PNG download fallback.
    - **Tier 2 - 8-Second Clip Export & DRIFT Director**: Feature-detects `canvas.captureStream(30)` + `MediaRecorder` (`video/mp4;codecs=avc1` / `webm`), lazily taps `DriftAudio` master output via `MediaStreamAudioDestinationNode` (`audio.getCaptureStream()`), shows a pulsing `#recIndicator` countdown, and adds DRIFT Director Slow-Mo (`0.45x`, paused cleanly during timed Daily Routes) + Director Dolly framing.
    - **Tier 3 - Clean Cinema Mode (`H` key / Capture Studio / Photo Orbit quick bar)**: Hides all HUD overlays cleanly (`body.cinema-mode`), supports optional `9:16` vertical framing guides, fades out a 2.2s corner `#cinemaHint`, and restores HUD via quick tap, `H`, or capture-phase `Escape` (exiting Cinema Mode cleanly before the homepage `#home-orbit` Escape close handler).
    - Accessible via `K` key, `#photoCaptureBar` in Photo Orbit, and Capture & Share Studio inside Atlas (`/orbit/`) and Sector Map (`/exhibitions/drift/`) with zero crowding on the 390px top HUD.
  - **B. Playable Deep Links, Daily Seeded Meridian Route & Asynchronous Ghost Flights (`flight/daily.js`, `flight/ghost.js`, `flight/melody.js`)**:
    - **Daily Seeded Meridian Route (`?seed=YYYY-MM-DD`)**: Deterministically generates one shared 6-gate circuit across Meridian Frontier per UTC date (or explicit `?seed=`), rendered with 2 pooled octagonal `InstancedMesh`es hidden when inactive (`0` idle draw calls), active-gate Signal/Gold beacon highlight, Flow & boost surge, and zero-streak local Personal Best storage (`tu-drift-daily-pb-v1`).
    - **Asynchronous Ghost Flights (`?ghost=...`)**: Samples at 4 Hz with error-carried `0.8m` quantized position deltas (zero cumulative spatial drift across 400+ m/s Slingshots; 25s daily flight encodes into `< 700` URL-safe base64url chars with trim index, finish centis, daily seed, and 6 gate splits, zero server dependency). Opening `?ghost=...` displays a sleek `#arrivalPrompt` (`GHOST CHALLENGE · RACE GHOST`) and spawns a trim-tinted spectral ghost vessel (`createShip(T, { spectral: true, accentHex })`) with Catmull-Rom interpolation, ribbon trail, and live `#dailyDelta` Split Delta HUD (`-0.42s AHEAD` / `+0.43s BEHIND`). Also supports manual 45s free-flight ghost recording.
    - **Shareable Sky Melodies (`?melody=...`)**: Wired one-tap `SHARE` (`#melodyShareBtn`) into `#melodyHud`; arriving via `?melody=<code>` positions the visitor facing the Chromatic Harp with `SKY MELODY RECEIVED · PLAY & DUET`, letting them trigger replay immediately and fly through strings to pluck live duet harmonies.
  - **C. Deploy-Ready Shared Sky Cloudflare Worker + Durable Object (`worker/`, `server/relay.mjs`, `flight/presence.js`, `flight/embed.js`, `orbit-portal.js`)**:
    - Built deploy-ready `worker/` (`wrangler.toml`, `package.json`, `src/index.js`, `README.md`) using **SQLite-backed Durable Objects** (`new_sqlite_classes = ["SharedSkyRoom"]`, Cloudflare Workers Free plan compatible) and the **WebSocket Hibernation API** (`ctx.acceptWebSocket`, `webSocketMessage`, `webSocketClose`).
    - Strictly honors **ADR-011 (zero user-dropped beacons)**: partitions rooms by `?sector=orbit|meridian&room=<slug>`, syncs live spectral peer vessel trim tints, enforces `Origin` validation (`ALLOWED_ORIGINS`), payload clamping, per-socket rate limits, persists verified global Signal Forge counts in SQLite (`forge_state`), broadcasts live `forge_echo` golden shockwaves, and serves `/health` and `/stats`.
    - Upgraded `server/relay.mjs` and `flight/presence.js` to the exact same Phase 3 protocol with `DEFAULT_RELAY_URL = null` (zero failed WebSocket console errors until the Worker is deployed; flipping live is a single URL line + documented scoped `_headers` update in `worker/README.md`).
    - Signal Forge Citadel honestly displays `LOCAL ECHOES` / `PERSONAL HEARTH · LOCAL STORAGE` offline and switches automatically to `GLOBAL ECHOES` / `SHARED SKY · VERIFIED RELAY` with live synchronized golden shockwaves when connected.
    - Added `tu:orbit:presence` reporting in `flight/embed.js` + `things-unimagined/public/museum/reel/orbit-portal.js` (stays completely hidden when offline).
    - Synced museum templates, standalone shells, plain Markdown twins (`public/orbit/index.md`, `public/exhibitions/drift/index.md`), verified all 5 `build-preview.mjs` rewrite strings + `48/48` `verify:discovery`, and removed `PHASE_3_KICKOFF.md` to return to the 4 canonical continuity documents.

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
  Shared `AchievementStore` (`localStorage`) synchronizes unlocked Meridian Achievement trims, Museum Passport exhibition trims, thruster plasma tints, and wingtip contrails across `/orbit/` and `/exhibitions/drift/`.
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

---

## 3. Measured Phase 2 -> Phase 3 Baselines (Headless Chromium WebGL2, 2026-12-06)

See `ARCHITECTURE.md` Section 4 for complete Phase 0 / 1 / 2 / 3 comparison tables:
- `/exhibitions/drift/` Desktop `1440x900`: `96` baseline (`+0` idle draws) / `87.0` avg (`99` max) active Daily Route / `116.7` avg (`133` max) active Ghost Racing (`< 250` budget), `0` console/page errors, `1,283,716` bytes.
- `/exhibitions/drift/` Mobile `390x844`: `71` baseline (`+0` idle draws) / `76.8` avg (`94` max) active Daily Route (`< 120` budget), `0` clipping, `0` header/mid/daily overlap, `0` title wrap, `0` errors.
- `/orbit/` Desktop `1440x900`: `92.1` avg / `166` max (`< 250` budget), `0` console/page errors, `1,220,792` bytes.
- `/orbit/` Mobile `390x844`: `65 / 65` draw calls (`< 120` budget), `0` clipping, `0` overlap, `0` title wrap, `0` errors.
- `/` Homepage `#home-orbit` `1440x900`: card hides `.hud-top`, `#hud3d`, `#photoCaptureBar`, `#recIndicator` (`opacity: 0`), `tu-orbit-presence` hidden cleanly offline and displays live pilot count when connected, expands cleanly (`tu-orbit-open`, `launched: true`), closes cleanly on `Escape` (`tuWindow: true`), `0` errors.
- Standalone `index.html` & `surface.html`: `166` / `96` draw calls, `0` console/page errors (`?relay=off` or live relay).
- Museum discovery gate (`things-unimagined`): `npm run verify:discovery` passed `48/48` checks with `0` errors.
- Live 2-Tab Shared Sky verification (`server/relay.mjs` + `?relay=ws://127.0.0.1:8000/ws`): both tabs connected (`2 PILOTS`, `live: true`), spectral peer vessel rendered & moved with synced trim, Signal Forge ignition in Tab 1 delivered live golden shockwave + `GLOBAL ECHOES = 1` + toast to Tab 2 (`0` errors).

---

## 4. Next Milestone Pickup: Phase 4 - Remaining Landmarks, Personal Archive & First New Visual Region

Branch `feat/drift-phase-4` off `main` in both repositories once `feat/drift-live-relay` is promoted to `main`:

1. **Landmark 5 & 6 Transformations (`flight/landmarks.js`, `flight/meridian.js`)**:
   - **Signal Forge Citadel**: Evolve into a generative light-and-sound sculpture hearth where pilots compose bespoke luminous signatures (harmonic chord + geometry pulse) that radiate locally and synchronize across the Shared Sky when live.
   - **Sentinel Arena**: Evolve beyond conventional combat into a kinetic physical precision playground combining obstacle rings, reactive kinetic drones, physics chain-reaction cores, and escalating wave/route mastery.
2. **Local-First Personal Exploration Archive (`flight/archive.js`)**:
   - Unified museum flight journal (`localStorage` / `IndexedDB`) storing discovered anomalies, Daily Route PBs & saved ghosts, captured Chromatic Harp melodies, Flight Postcard history/metadata, and unlocked Museum Passport & achievement trims.
3. **First Radical Tier-2 Visual Region Commission**:
   - Prototype **The Porcelain Expanse** (ivory ceramic megastructures, soft bone light, low-gravity acoustic drift) or **The Ink Sea** (living calligraphic fluid motion, high-contrast monochrome) reachable through a dedicated Meridian Frontier portal, keeping draw calls strictly inside mobile (`< 120`) and desktop (`< 250`) budgets on both WebGPU and WebGL2.
