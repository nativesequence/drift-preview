# ARCHITECTURE.md - Project DRIFT Technical Architecture & Baselines

This document records the live architecture of **Project DRIFT**, shared module boundaries across active surfaces, rendering/audio/presence invariants, and measured performance baselines against the budgets in `PROJECT_DRIFT.md` Section 10.

---

## 1. Comparative Surface Inventory (Current State)

| Surface | Entry / Source | Deployed Output | Role & Current Status |
| :--- | :--- | :--- | :--- |
| **Homepage Live Portal** | `things-unimagined/public/museum/reel/orbit-portal.js` + `flight/embed.js` | `thingsunimagined.com/#home-orbit` | Same-origin screen-sized iframe of `/orbit/`, clipped to the rounded card while `html.tu-window` hides HUD and locks Cinematic Chase, lifting cleanly into the top layer on click and closing cleanly on `Escape`. |
| **Orbital Atlas (`/orbit/`)** | `flight/main.js`, `flight/atlas.js`, `web/museum/orbit/{index.html,orbit.css}` | `things-unimagined/public/orbit/{index.html,orbit.css,orbit.js,index.md}` | 3D spatial flight lobby linking all active museum exhibitions (`000`-`005`) and the Scientific Atlas. Phase 2: live TSL/animated ambient station signatures (MOTE cosmic visor + golden halo, From Within pulse, DRIFT swirling aperture, Meniscus cymatic ripples, Living Encyclopedia pulse wave, The Second Hand Kubelka-Munk wet-pigment canvas), 4 camera modes, haptics/sensitivity preferences, Passport trims, and scenic Slipstream Rings. |
| **DRIFT MONOLITH (`/exhibitions/drift/`)** | `flight/meridian.js`, `flight/landmarks.js`, `flight/melody.js`, `flight/achievements.js`, `web/museum/drift/index.html` | `things-unimagined/public/exhibitions/drift/{index.html,meridian.js,index.md}` | Exhibition 002: 2,400 m zero-G playground with 6 landmarks. Phase 2: transformed DRIFT Monolith (merged ceramic-and-brass sculpture, instanced shards, interior core passage, gravitational reassembly), Chromatic Harp (TSL standing-wave laser strings, instanced shockwave rings, stereo harmonic chords, `?melody=` recorder + replay), Singularity Slingshot (TSL gravitational lensing + Einstein mirage halo, curved orbital slingshot up to 364 m/s, audio pitch warp), Prism Observatory (TSL refractive crystal, dispersion beams, 60s sector-wide Resonance Overdrive), 4 camera modes, and 74-draw-call mobile budget. |
| **Shared Sky Relay** | `flight/presence.js` + `server/relay.mjs` | Local opt-in (`?relay=ws://...`) -> Phase 3 Cloudflare Worker + Durable Object | RFC 6455 WebSocket relay for spectral peer vessels and persistent beacons; gracefully falls back to `localStorage` beacons offline. |
| **Standalone Shell & Surface Archive** | `web/{index.html,surface.html,orbit.css}` + `flight/surface-vehicle.patch` | `drift-preview/{index.html,surface.html,orbit.css,orbit.js,meridian.js}` | Clean standalone preview shell mirroring Phase 2 controls (`#camBtn`, `#canopyRim`, `#overdrivePill`, `#melodyHud`, `#slingHud`) with zero console errors, plus archived planetary rover patch (`surface-vehicle.patch`, preserved for Tier-2 Meridian Surface exploration). |

---

## 2. Shared Module Architecture (`flight/`)

Following the incremental Rule of Three (`PROJECT_DRIFT.md` Section 04), shared systems live in `drift-preview/flight/` and are bundled into `orbit.js` and `meridian.js` by `rolldown` (`scripts/build.mjs`):

| Module | Ownership & Responsibilities |
| :--- | :--- |
| `flight/kinematics.js` | Shared 6-DOF zero-G flight state (`FlightKinematics`): steering integration with persisted sensitivity multiplier (`setSensitivity`), **Decoupled Zero-G Drift** + **Snap-Out Boost**, warp profiles, autopilot alignment, Photo Orbit linear velocity pause (`pauseLinear`), tangential **Singularity Slingshot** launch (`launchSlingshot`), and **Near-Miss Adrenaline** detection. |
| `flight/camera.js` | Shared multi-mode dynamic camera (`ChaseCamera` + `CAMERA_MODES`): **Cinematic Chase** (default with drift sway), **Tight Follow**, **Cockpit / First-Person** (clean forward canopy view, craft hidden, `body.cam-cockpit` glass rim), and **Photo Orbit** (drag/wheel/key vessel inspection), plus Singularity `tidalPull` framing and `html.tu-window` guard forcing `chase` inside `#home-orbit`. |
| `flight/hud.js` | Diegetic 3D screen-space HUD controller (`SpatialHud`): projects the selected station (`/orbit/`) or landmark (`/exhibitions/drift/`) onto an on-screen diamond reticle and clamped edge directional chevron + distance readout; projects the active Meridian lock target (`findNearestLockTarget()`) onto an animated 4-corner lock bracket. Hides cleanly in `html.tu-window` embed mode. |
| `flight/ship.js` | Architectural obsidian-and-brass spacecraft (`createShip`), trim/plasma/contrail palette application (`applyVesselTrim`), animated dual ion plumes, wingtip navigation strobes, and shared wingtip ribbon contrail helper (`createContrails`). |
| `flight/audio.js` | Procedural Web Audio synthesizer (`DriftAudio`): velocity-mapped propulsion harmonic drone, modal chord pad, **Gravitational Redshift / Doppler pitch-bend & filter resonance warp** (`gravWell`, `gravRadial`, `overdrive`), Drift slide + Snap-Out surge, Near-Miss stereo zing, Flow pitch-climbing combo chimes, plus Phase 2 `harpChord()`, `reassembleSwell()`, `slingshotBurst()`, `overdriveAwaken()`, and `monolithPassage()`. |
| `flight/haptics.js` | Persisted flight preferences (`FlightPreferences` + `SENSITIVITY_PRESETS`: `low`, `standard`, `responsive`, stored in `localStorage`) and rate-limited guarded `navigator.vibrate` micro-haptic patterns (`driftSnap`, `nearMiss`, `slingshot`, `harpPluck`, `monolithShatter`, `reassemble`, `slipstream`, `overdrive`, `cameraSwitch`). |
| `flight/melody.js` | Chromatic Harp flight-path phrase recorder (`MelodyRecorder`): captures up to 16 notes with quantized relative timing, exposes compact deterministic 2-char-per-note `?melody=` URL codec (`encode()` / `decode()`, auto-loaded on startup), and schedules timed visual + audible replay along the Harp strings. |
| `flight/landmarks.js` | Pure Three.js TSL (`three/tsl`) builders for the 4 Phase 2 Meridian Frontier showpiece landmarks: `createMonolithSystem` (merged matte Bone porcelain + champagne-brass ribs + luminous core seams, 15 letter draw calls, instanced debris shards + magnetic reassembly arcs, interior core passage reward), `createHarpSystem` (2-draw-call merged frame, 7 TSL standing-wave laser strings, instanced radial frequency shockwave ring pool), `createSingularitySystem` (TSL gravitational-lensing photon ring + spacetime warp + billboarded Einstein vertical mirage halo + multi-band Keplerian accretion disk + curved orbital slingshot physics), and `createPrismSystem` (TSL refractive Fresnel crystal, 3 mirror satellites, instanced spectral dispersion beams, 60s sector-wide Resonance Overdrive). |
| `flight/achievements.js` | Cross-version `AchievementStore` (`localStorage`-backed): 10 Meridian achievements (updated for 340+ m/s Slingshot and Resonance Overdrive), **Museum Passport** station docking records (`000`-`005`), unlockable vessel trims (achievement + Passport trims), and Meridian Flow Resonance Personal Best (`tu-drift-flow-pb-v1`). |
| `flight/atlas.js` | Canonical `DESTINATIONS` list (`000` MOTE through `005` THE SECOND HAND, Scientific Atlas, Editorial Homepage) and Orbital Atlas scenic slipstream ring definitions. |
| `flight/embed.js` | `window.__tuOrbit` contract for `#home-orbit` (`tu:orbit:ready`, `tu:orbit:error`, `tu:orbit:setWindowMode`, `tu:orbit:launch`, `tu:orbit:setSound`, `tu:orbit:toast`). |
| `flight/presence.js` | `SharedSky` opt-in WebSocket client and interpolated spectral peer vessels (user-dropped and seeded orbital beacons removed per owner direction). |
| `flight/main.js` | Orbital Atlas (`/orbit/`) scene assembly: TSL nebula dome, multi-tier stars, 3 Fresnel-lit planets, 8 bespoke exhibition stations with Phase 2 live TSL/animated ambient signatures (`000`-`005`), asteroid belt, scenic Slipstream Boost Rings, 4 camera modes, sensitivity/haptics settings, and Passport docking unlocks. |
| `flight/meridian.js` | DRIFT MONOLITH (`/exhibitions/drift/`) scene assembly: Overdrive-reactive TSL nebula sky dome (`overdriveU`) & distant ringed giant, 6 interactive landmarks (4 driven by `flight/landmarks.js`), pooled explosion/shockwave/spark recycling, 10 Slipstream Boost Rings (supercharged during Resonance Overdrive), diegetic Flow Resonance (`x1`-`x8`, `2X` during Overdrive), honest local Signal Forge echo counter, 4 camera modes, and sensitivity/haptics controls. |

---

## 3. Rendering, Shaders, CSP & Embed Invariants

- **Renderer Stack**: `three/webgpu` (`0.187.0`) bundled with `rolldown` (`1.2.16`). `WebGPURenderer` initializes WebGPU first and falls back automatically to WebGL2.
- **TSL Parity & NaN Safety**: All custom materials (deep-space / Overdrive-reactive nebula sky domes, planetary Fresnel atmospheres, Saturnian/Meridian rings, Monolith interior core seams, Harp standing-wave laser strings, Singularity gravitational lensing + Einstein mirage + multi-band Keplerian accretion + polar jets, Prism iridescent crystal, and Orbital Atlas live station signatures) are written in `three/tsl` using NaN-safe `pow(max(..., float(0.0001)), ...)` guards so WGSL and GLSL outputs match cleanly with zero warnings.
- **Draw-Call Efficiency & Zero Per-Frame Leaks**: Geometry merging on the DRIFT Monolith (34 -> 15 letter draw calls) and Chromatic Harp frame (4 -> 2 draw calls), combined with pre-allocated pools and `InstancedMesh` pools for sparks, ceramic/brass debris shards, magnetic reassembly arcs, Harp shockwave rings, Prism dispersion sub-beams, and Slipstream Boost Rings, keeps Phase 2 **below** Phase 1's draw calls on both mobile (`74` vs `87`) and desktop (`108` vs `123`) on `/exhibitions/drift/`.
- **Embed Mode (`html.tu-window`)**: Every overlay added to `body` (including `#hud3d`, `#flowHud`, `#canopyRim`, `#melodyHud`, `#slingHud`, and `#overdrivePill`) is automatically hidden by `html.tu-window body > :not(#space):not(#shroud)` with `opacity: 0; pointer-events: none;`, and `ChaseCamera` locks `mode = 'chase'` while `html.tu-window` is active.
- **Preview Builder Strings**: `things-unimagined/tools/build-preview.mjs` rewrites literal strings `` `/exhibitions/drift/?entry=descent` `` in `orbit.js`, `` `/orbit/?entry=ascent` `` in `meridian.js`, plus `/orbit/orbit.css`, `/orbit/orbit.js`, `/exhibitions/drift/meridian.js`, `/museum/catalogue/aperture.svg`, and `url(/orbit/fonts/`. Verified verbatim after every Phase 2 build.
- **CSP (`things-unimagined/public/_headers`)**: Strict `'self'` policy for `/orbit/*` and `/exhibitions/drift/*`; zero external network requests, zero inline scripts, zero `eval` or `blob:` workers required in Phase 2.

---

## 4. Performance Baselines & Budgets

All measurements below are **measured** via headless Chromium (`1440x900` desktop, `390x844` mobile, software ANGLE SwiftShader WebGL2 backend unless noted). Note: FPS figures under CPU SwiftShader reflect software rasterization throughput, not hardware GPU frame rates; draw-call counts, bundle sizes, HUD layout geometry, and console/page error counts are exact across backends.

### Hard Budgets (`PROJECT_DRIFT.md` Section 10)
- **Active Draw Calls**: `< 250` desktop, `< 120` mobile (bounded; zero growth during extended play).
- **Console / Shader / Page Errors**: `0` across all surfaces on WebGL2 and WebGPU.
- **Mobile 390px HUD**: `0` clipped elements, `0` header/control overlaps.
- **Bundle Size**: Stay near the `~1.2 MB` per-entry baseline (`three/webgpu` + app code).

### Phase 0 Measured Baseline (2026-12-05, Pre-Phase-1 `main`)

| Surface & Viewport | Backend | Avg / Max Draw Calls | Bundle Size (bytes) | Console / Page Errors | Phase 0 Audit Findings |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/orbit/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `150.1` avg / `153` max | `1,163,277` (`orbit.js`) | `0` / `0` | Missing MOTE `000` station; stale `001`-`004` wall text; no contrails/drift/HUD brackets. |
| `/orbit/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `63` avg / `63` max | `1,163,277` (`orbit.js`) | `0` / `0` | Clean top bar at baseline; must stay clean after adding Trim/Drift controls. |
| `/exhibitions/drift/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `116.4` idle / `121` action | `1,178,265` (`meridian.js`) | `0` / `0` | Unpooled explosions spike draw calls & leak geometries/materials; hardcoded `forgeCount = 1042`. |
| `/exhibitions/drift/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `83` avg / `83` max | `1,178,265` (`meridian.js`) | `0` / `0` | **Defect**: `DRIFT MONOLITH` title wraps onto 2 lines and collides underneath `WALL TEXT` pill. |
| `/` Homepage `#home-orbit` `1440x900` | `WEBGL2` (SwiftShader) | Embedded `/orbit/` iframe | N/A | `0` / `0` | Live window mode, expand to fullscreen, and Escape close verified. |
| Standalone `index.html` & `surface.html` | `WEBGL2` (SwiftShader) | `105` / `117` | `1,158,764` / `1,176,837` | `1` WS 404 each / `0` | Stale pre-`c773b0c` bundles attempting auto `/ws`; stale "Exhibition 003 / Meridian Surface" copy and em dashes. |

### Phase 1 Post-Change Measurements (2026-12-05, `feat/drift-phase-1`)

| Surface & Viewport | Backend | Phase 0 Draw Calls | Phase 1 Draw Calls (Avg / Max) | Bundle Size (bytes) | Console / Page Errors | Phase 1 Verification Summary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/orbit/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `150.1` / `153` | `167.6` / `178` (`< 250`) | `1,189,608` (`+26.3 KB`) | `0` / `0` | MOTE `000` visor station, 5 scenic Slipstream Rings (+2 draws), contrails (+2 draws), zero-lag 3D waypoint/chevron, Drift + Snap-Out Boost, Passport trims. |
| `/orbit/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `63` / `63` | `66` / `66` (`< 120`) | `1,189,608` | `0` / `0` | `clipped: []`, `topOverlap: false`, `titleWrapped: false`; clean single-row top & bottom bars. |
| `/exhibitions/drift/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `116.4` / `121+` (unbounded) | `120.3` idle / `117.3` avg / `123` max mid-explosion (`< 250`) | `1,201,819` (`+23.6 KB`) | `0` / `0` | Pooled explosions/bolts/missiles + 1-draw-call InstancedMesh spark pool keep draw calls strictly bounded during detonations; 10 Slipstream Rings (+3 draws); Flow `x2` + PB persisted; 3D lock bracket active; honest local Signal Forge (`0`-based); cross-surface `Mote Visor` trim verified. |
| `/exhibitions/drift/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `83` / `83` (header overlap defect) | `87` / `87` (`< 120`) | `1,201,819` | `0` / `0` | **Phase 0 390px overlap resolved**: `clipped: []`, `topOverlap: false`, `titleWrapped: false`. |
| `/` Homepage `#home-orbit` `1440x900` | `WEBGL2` (SwiftShader) | Embedded `/orbit/` | Embedded `/orbit/` (`tu-window` hides `.hud-top` + `#hud3d`) | N/A | `0` / `0` | Card renders cleanly (`hudTopOp: 0`, `hud3dOp: 0`), expands seamlessly to fullscreen (`launched: true`), `Escape` closes cleanly back into card. |
| Standalone `index.html` & `surface.html` | `WEBGL2` (SwiftShader) | `105` / `117` (`1` WS 404 each) | `176` / `121` | `1,189,608` / `1,201,819` | `0` / `0` | Stale "Exhibition 003 / Meridian Surface" copy, em dashes, and `/ws` 404 errors eliminated; `data-standalone="1"` relative transit verified. |

### Phase 2 Post-Change Measurements (2026-12-06, `feat/drift-phase-2`)

| Surface & Viewport | Backend | Phase 1 Draw Calls | Phase 2 Draw Calls (Avg / Max) | Bundle Size (bytes) | Console / Page Errors | Phase 2 Verification Summary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/exhibitions/drift/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `120.3` / `123` | **`104.7` avg / `108` hero / `113` peak across all spectacles** (`< 250`) | `1,236,496` (`+34.7 KB`) | `0` / `0` | Merged ceramic-and-brass Monolith + instanced shards (`107`) + full gravitational reassembly (`106` -> `smashed: 0`), interior core passage Flow boost, Chromatic Harp standing-wave strings + shockwave rings (`106` max) + `?melody=0024445464` replay, Singularity Einstein lensing + curved slingshot (`364 m/s`, `61` max), Prism 3-mirror Resonance Overdrive (`67` max, `FLOW x8 · 2X`, champagne-cyan sky + supercharged rings), all 4 camera modes (`canopyOp: 1` in Cockpit, `speed: 0` in Photo Orbit), persisted sensitivity. |
| `/exhibitions/drift/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `87` / `87` | **`74` avg / `74` max** (`< 120`, **-13 draws vs Phase 1**) | `1,236,496` | `0` / `0` | `clipped: []`, `topOverlap: false`, `titleWrapped: false`, `midOverlap: false`; 46 draw calls of mobile headroom preserved. |
| `/orbit/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `167.6` / `178` | **`178` avg / `178` max** (`< 250`) | `1,203,263` (`+13.7 KB`) | `0` / `0` | Live TSL/animated ambient signatures across `000`-`005` (face-forward MOTE starlit cosmic visor + golden halo, From Within heartbeat pulse, DRIFT swirling portal, Meniscus cymatic ripples, Living Encyclopedia pulse wave, The Second Hand Kubelka-Munk wet-pigment linen canvas + orbiting pigment orbs), 4 camera modes, sensitivity/haptics preferences. |
| `/orbit/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `66` / `66` | **`66` avg / `66` max** (`< 120`) | `1,203,263` | `0` / `0` | `clipped: []`, `topOverlap: false`, `titleWrapped: false`, `midOverlap: false`; zero draw-call growth on mobile. |
| `/` Homepage `#home-orbit` `1440x900` | `WEBGL2` (SwiftShader) | Embedded `/orbit/` | Embedded `/orbit/` (`.tu-orbit-live.is-shown`) | N/A | `0` / `0` | Live card mounts cleanly with `tu-window` hiding `.hud-top`, `#hud3d`, and `#canopyRim` (`opacity: 0`), expands smoothly to fullscreen (`tu-orbit-open`, `launched: true`), and closes cleanly back to card on `Escape` (`tuWindow: true`). |
| Standalone `index.html` & `surface.html` | `WEBGL2` (SwiftShader) | `176` / `121` | **`178` / `108`** | `1,203,263` / `1,236,496` | `0` / `0` | Clean Phase 2 standalone parity (`#camBtn`, `#canopyRim`, `#overdrivePill`, `#melodyHud`, `#slingHud`) with zero console/page errors. |


