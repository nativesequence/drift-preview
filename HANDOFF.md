# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-06`
Active production branches (`main` promoted with owner approval):
- `nativesequence/drift-preview`: `main` (Phase 2 promoted from `feat/drift-phase-2`)
- `nativesequence/things-unimagined`: `main` (Phase 2 promoted from `feat/drift-phase-2`)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete & Live on `main`.**
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Live on `main`** (`drift-preview` `4daae97`, `things-unimagined` `5fe4b6b`).
- **Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)**: **Complete, Browser-Verified & Live on `main`.**
  - **A. Landmark 1 - DRIFT MONOLITH Transformation ("The Shattering", `flight/landmarks.js`)**:
    - Upgraded Origin `DRIFT` letters into a merged sculptural Bone-porcelain (`#F1EEE7`) and satin champagne-brass (`#E4AA68`) architectural monument with TSL luminous interior core seams (`uFracture` + `overdriveU`) while cutting letter draw calls from `34` to `15`.
    - Added 2 pooled `InstancedMesh` architectural debris shard sets (porcelain + brass) that tumble in zero-G on impact, plus 1 `InstancedMesh` of glowing magnetic **Gravitational Reassembly** resonance arcs (`REASSEMBLE_DUR = 2.15s`, triggered via `R`, Sector Map "Reform Monolith", or automatic return near Origin after sustained scatter) paired with a rising harmonic swell (`audio.reassembleSwell()`).
    - Added **Interior Core Passage** reward (flying cleanly through fractured letters or reassembling frames grants Flow +2, speed surge, sparks, and `audio.monolithPassage()`).
  - **B. Landmark 2 - Chromatic Harp Transformation ("The Cosmic Orchestra", `flight/landmarks.js`, `flight/melody.js`)**:
    - Merged the architectural obsidian-and-brass Harp frame into 2 draw calls with 7 TSL vertex-displaced standing-wave laser strings (`uVibe` + `overdriveU`, pinned at both endpoints).
    - Added a 1-draw-call `InstancedMesh` radial frequency shockwave ring pool (per-instance spectral colors) and warm multi-oscillator stereo-panned harmonic chords (`audio.harpChord()`).
    - Built `flight/melody.js` (`MelodyRecorder`): captures up to 16 notes with relative timing into a compact deterministic 2-char-per-note `?melody=` URL codec (auto-loaded from query params, unit-tested round-trip `0025476a33`), surfaces `#melodyHud` once `>= 4` notes are played, and supports one-click / `P`-key **Replay Melody** along the Harp strings.
  - **C. Landmark 3 - Singularity Slingshot Transformation ("The Fold", `flight/landmarks.js`, `flight/audio.js`, `flight/kinematics.js`)**:
    - Added a TSL gravitational-lensing photon ring + spacetime warp halo, billboarded TSL **Einstein vertical gravitational mirage halo**, upgraded multi-band Keplerian differential-shear accretion disk, and swirling polar jets with zero multi-pass FBO cost (WebGPU + WebGL2 TSL parity).
    - Replaced the simple distance impulse with genuine **curved orbital slingshot physics**: centripetal gravity pull + tangential orbital acceleration + live Drift/skim charge meter (`#slingHud`) that launches the craft cleanly along its exit tangent at **`340-365 m/s`** (`364 m/s` measured) with FOV punch, tidal camera framing, and `audio.slingshotBurst()`.
    - Added smooth gravitational redshift / Doppler pitch-bend and low-pass resonance warp in `flight/audio.js`.
  - **D. Landmark 4 - Prism Observatory & Cross-Landmark Emergent Overdrive ("The Awakening", `flight/landmarks.js`, `flight/meridian.js`)**:
    - Upgraded the central prism crystal and 3 mirror satellites with TSL iridescent Fresnel refraction (`uAlignRatio`, `overdriveU`) and a 1-draw-call `InstancedMesh` of 6 multi-hue spectral dispersion sub-beams linking Meridian's landmarks.
    - Completing all 3 mirror alignments triggers a **60-second Sector-Wide Resonance Overdrive** (`✦ OVERDRIVE · 60S`): smoothly shifts the TSL nebula sky dome toward champagne-gold and crystalline cyan, supercharges all 10 Slipstream Boost Rings (golden pulse, wider 22m catch, higher boost surge), doubles Flow Resonance point gain (`2X`), illuminates Monolith core seams, unlocks extra Harp octave shimmer + twin shockwave rings, and resets cleanly after 60 seconds.
  - **E. Shared Camera Modes, Orbital Atlas Live Signatures & Mobile Craft (`flight/camera.js`, `flight/haptics.js`, `flight/main.js`, `flight/meridian.js`)**:
    - Added 4 toggleable camera modes (`V` key / high-contrast `#camBtn` pill / Atlas & Sector dialogs): **Cinematic Chase**, **Tight Follow**, **Cockpit / First-Person** (hides craft cleanly, shows subtle diegetic glass `#canopyRim` horizon frame), and **Photo Orbit** (pauses forward velocity at `0 m/s` for smooth drag/wheel/key vessel inspection). Automatically locks `chase` under `html.tu-window`.
    - Added `flight/haptics.js` (`FlightPreferences`): persisted steering sensitivity (`Low` / `Standard` / `Responsive`) and guarded, rate-limited `navigator.vibrate` micro-haptics toggle in both Atlas and Sector dialogs.
    - Enhanced Orbital Atlas (`/orbit/`) exhibition stations `000`-`005` with live TSL/animated ambient signatures: face-forward **MOTE (`000`)** breathing TSL starlit cosmic visor + golden bezel + twin eyes + orbiting motes, **From Within (`001`)** TSL heartbeat pulse, **DRIFT Monolith (`002`)** TSL swirling aperture, **Meniscus (`003`)** TSL acoustic standing-wave cymatic ripple disc, **The Living Encyclopedia (`004`)** TSL live-edit pulse wave, and **The Second Hand (`005`)** TSL Kubelka-Munk wet-pigment linen canvas + orbiting pigment orbs.
    - Synced `web/museum/orbit/*`, `web/museum/drift/*`, standalone `web/*`, and plain Markdown twins (`things-unimagined/public/orbit/index.md`, `things-unimagined/public/exhibitions/drift/index.md`) while preserving every `build-preview.mjs` rewrite string, `The Aperture` `@font-face`, strict `'self'` CSP, Schema.org `parentOrganization`, and zero em dashes.
    - Removed `PHASE_2_KICKOFF.md` so the repository remains at the 4 canonical continuity documents.

---

## 2. Architecture & Creative Decision Log (ADR)

- **ADR-001 (2026-12-05): Lean 4-Document Continuity System**
  Keep exactly four canonical docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`) in `drift-preview`.
- **ADR-002 (2026-12-05): Incremental Shared Modules (`flight/kinematics.js`, `flight/camera.js`, `flight/hud.js`)**
  Share flight physics, dynamic camera, contrails, trims, and diegetic 3D HUD across `/orbit/` and `/exhibitions/drift/` while letting each scene keep distinct atmosphere and speed scales.
- **ADR-003 (2026-12-05): Preserve `build-preview.mjs` Rewrite Strings & `parentOrganization` JSON-LD**
  Verified all literal rewrites in `things-unimagined/tools/build-preview.mjs` pass verbatim after minification; preserved `Native Sequence` `parentOrganization` entity separation in both museum HTML templates.
- **ADR-004 (2026-12-05): Honest Local Signal Forge Echo Counter**
  Replaced hardcoded `1042` with a `0`-based personal local echo counter (`tu-drift-local-echoes-v2`) clearly labeled `LOCAL ECHOES` / `PERSONAL HEARTH · LOCAL STORAGE` pending Phase 3's Cloudflare backend.
- **ADR-005 (2026-12-05): Cross-Surface Vessel Identity & Museum Passport**
  Shared `AchievementStore` (`localStorage`) synchronizes unlocked Meridian Achievement trims, Museum Passport exhibition trims, thruster plasma tints, and wingtip contrails across `/orbit/` and `/exhibitions/drift/`.
- **ADR-006 (2026-12-05): Bounded Draw Calls via Instanced VFX & Slipstream Pools**
  Pooled Meridian explosions/bolts/missiles + 1-draw-call `InstancedMesh` sparks and 2-3 draw-call `InstancedMesh` Slipstream Boost Rings keep draw calls strictly inside budgets.
- **ADR-007 (2026-12-06): Geometry-Merged Showpieces & Modular `flight/landmarks.js`**
  Extracted all 4 Phase 2 landmark systems into `flight/landmarks.js` and merged DRIFT Monolith letter strokes (`34 -> 15` draw calls) and Chromatic Harp frame rails (`4 -> 2` draw calls). Combined with instanced debris shards, reassembly arcs, shockwaves, and dispersion beams, `/exhibitions/drift/` dropped **below** Phase 1 draw calls (`87 -> 74` mobile, `123 -> 108` hero / `113` peak desktop).
- **ADR-008 (2026-12-06): Single-Pass TSL Gravitational Lensing (Zero FBO Overhead)**
  Implemented the Singularity photon ring, spacetime warp halo, and billboarded Einstein vertical mirage using pure NaN-safe TSL shaders rather than multi-pass screen-space distortion FBOs, guaranteeing WebGPU + WebGL2 visual parity and 60 FPS mobile headroom.
- **ADR-009 (2026-12-06): Compact `?melody=` Codec & Persisted Flight Preferences (`flight/melody.js`, `flight/haptics.js`)**
  Encoded Chromatic Harp phrases into a deterministic 2-char-per-note query format (index + quantized timing delta) ready for Phase 3 shareable links, and isolated steering sensitivity presets (`Low`/`Standard`/`Responsive`) + guarded Vibration API haptics into `flight/haptics.js`.
- **ADR-010 (2026-12-06): Embed-Safe Multi-Mode Camera (`flight/camera.js`)**
  Guarded `ChaseCamera.update()` so `html.tu-window` always locks Cinematic Chase inside the homepage `#home-orbit` live card while full-page and expanded visitors can freely cycle Chase, Tight, Cockpit (`#canopyRim`), and Photo Orbit (`pauseLinear`).
- **ADR-011 (2026-12-06): Removal of User-Dropped Beacon Mechanic**
  Per owner direction, removed the `DROP BEACON` button, `B` keybinding, `dropBeacon()` / `SEED_BEACONS` spawning, and `4 BEACONS` HUD readout across `/orbit/`, `/exhibitions/drift/`, and standalone shells while retaining live spectral peer presence in `flight/presence.js`. This simplifies the HUD and trims an additional 12 desktop draw calls (`178 -> 166` on `/orbit/`, `108 -> 96` hero on `/exhibitions/drift/`; mobile `65` / `71`).

---

## 3. Measured Phase 1 -> Phase 2 Baselines (Headless Chromium WebGL2, 2026-12-06)

See `ARCHITECTURE.md` Section 4 for full Phase 0 / Phase 1 / Phase 2 tables:
- `/exhibitions/drift/` Desktop `1440x900`: `120.3 / 123` -> **`96` hero / `101` peak across spectacles** (`< 250` budget), `0` console/page errors, `1,233,840` bytes.
- `/exhibitions/drift/` Mobile `390x844`: `87 / 87` -> **`71 / 71` draw calls** (`< 120` budget, `-16` draws), `0` clipping, `0` header/mid overlap, `0` title wrap, `0` errors.
- `/orbit/` Desktop `1440x900`: `167.6 / 178` -> **`166 / 166` draw calls** (`< 250` budget), `0` console/page errors, `1,200,590` bytes.
- `/orbit/` Mobile `390x844`: `66 / 66` -> **`65 / 65` draw calls** (`< 120` budget), `0` clipping, `0` header/mid overlap, `0` title wrap, `0` errors.
- `/` Homepage `#home-orbit` `1440x900`: live iframe `.tu-orbit-live.is-shown` hides `.hud-top`, `#hud3d`, and `#canopyRim` (`opacity: 0`), expands seamlessly to fullscreen (`tu-orbit-open`, `launched: true`), `Escape` closes cleanly back to card (`tuWindow: true`), `0` errors.
- Standalone `index.html` & `surface.html`: **`178` / `108` draw calls**, `0` console/page errors.

*(Note: Headless Linux SwiftShader Vulkan drops `GPUDevice` on `createBuffer(mappedAtCreation: true)`, automatically exercising the WebGL2 fallback; real-GPU WebGPU desktop/mobile hardware verification remains scheduled alongside Phase 3/5.)*

---

## 4. Next Milestone Pickup: Phase 3 - Viral Infrastructure & Live Shared Sky

Start on a fresh branch `feat/drift-phase-3` off `main` once `feat/drift-phase-2` is reviewed and merged (or directly off `feat/drift-phase-2` if continuing immediately):
1. **Browser-Realistic Capture Ladder (`flight/capture.js`)**:
   - **Tier 1 - Flight Postcard (PNG)**: One-tap high-res snapshot from Photo Orbit or active flight compositing the live canvas with Things Unimagined Aperture typography (location, peak speed, flow/melody signature, daily seed #, deep link) via `navigator.share` / download.
   - **Tier 2 - 9:16 & 16:9 Short Clips + DRIFT Director**: Rolling 8-second capture buffer or deterministic replay capture via `canvas.captureStream()` + Web Audio (`MediaRecorder` where supported) plus clean 9:16 / 16:9 Director framing presets.
   - **Tier 3 - Honest Mobile Fallback**: One-tap **Clean Cinema / Screen-Record Mode** for constrained iOS Safari (hides HUD cleanly, frames 9:16/16:9, optional slow-mo/director cam) rather than a broken exporter.
2. **Playable Deep Links & Daily Seeded Meridian Route**:
   - **Daily Seeded Route (`YYYY-MM-DD`, `?seed=...`)**: Deterministic daily gate/anomaly configuration across Meridian Frontier with zero punitive streak mechanics.
   - **Asynchronous Ghost Flights (`?ghost=...`)**: Compact 10 Hz flight spline + vessel trim codec so recipients immediately race a friend's spectral trail with live split feedback.
   - **Shareable Sky Melodies (`?melody=...`)**: Wire one-tap share/copy deep link onto Phase 2's `flight/melody.js` codec and support aerial duet playback when a recipient arrives via `?melody=...`.
3. **Production Shared Sky (Cloudflare Worker + Durable Object)**:
   - Promote `server/relay.mjs` to a production Cloudflare Worker + Durable Object (`wss://...`) and add an explicit scoped `connect-src` update to `things-unimagined/public/_headers` (the first sanctioned `_headers` CSP update).
   - Enable live spectral pilots across `/orbit/`, `/exhibitions/drift/`, and `#home-orbit`, replace the honest local Signal Forge hearth counter with a verified global resonance counter + synchronized golden shockwaves when online (keeping honest local fallback offline), and persist beacons with real flyby chime telemetry + moderation/rate-limiting guardrails.

