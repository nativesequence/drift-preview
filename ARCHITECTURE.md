# ARCHITECTURE.md - Project DRIFT Technical Architecture & Baselines

This document records the live architecture of **Project DRIFT**, shared module boundaries across active surfaces, rendering/audio/presence invariants, and measured performance baselines against the budgets in `PROJECT_DRIFT.md` Section 10.

---

## 1. Comparative Surface Inventory (Current State)

| Surface | Entry / Source | Deployed Output | Role & Current Status |
| :--- | :--- | :--- | :--- |
| **Homepage Live Portal** | `things-unimagined/public/museum/reel/orbit-portal.js` + `flight/embed.js` | `thingsunimagined.com/#home-orbit` | Same-origin screen-sized iframe of `/orbit/`, clipped to the rounded card while `html.tu-window` hides HUD (including Phase 3 `#photoCaptureBar`, `#recIndicator`, `#cinemaHint`, `#cinemaGuides`) and locks Cinematic Chase. Phase 3: supports `tu:orbit:presence` live pilot badge only when a live relay is active (hidden cleanly offline), lifts cleanly into the top layer on click, and closes cleanly on `Escape`. |
| **Orbital Atlas (`/orbit/`)** | `flight/main.js`, `flight/atlas.js`, `flight/capture.js`, `web/museum/orbit/{index.html,orbit.css}` | `things-unimagined/public/orbit/{index.html,orbit.css,orbit.js,index.md}` | 3D spatial flight lobby linking all active museum exhibitions (`000`-`005`) and the Scientific Atlas. Phase 3: full 3-tier Capture Ladder (16:9 & 9:16 same-tick PNG Flight Postcards with Aperture typography, 8s `MediaRecorder` clip + spatial audio tap, DRIFT Director slow-mo/dolly, and `H`-key Clean Cinema Mode), Photo Orbit quick capture bar, and Shared Sky `sector=orbit` trim sync. |
| **DRIFT MONOLITH (`/exhibitions/drift/`)** | `flight/meridian.js`, `flight/landmarks.js`, `flight/daily.js`, `flight/ghost.js`, `flight/melody.js`, `flight/capture.js`, `flight/achievements.js`, `web/museum/drift/index.html` | `things-unimagined/public/exhibitions/drift/{index.html,meridian.js,index.md}` | Exhibition 002: 2,400 m zero-G playground with 6 landmarks. Phase 3: 3-tier Capture Ladder + DRIFT Director + Clean Cinema Mode, deterministic UTC `YYYY-MM-DD` / `?seed=` Daily Seeded Meridian Route (6 pooled octagonal gates, 0 idle draw calls, zero streaks), compact 4 Hz base64url Asynchronous Ghost Flights (`?ghost=`, zero server dependency, live Split Delta HUD), one-tap `?melody=` sharing & Harp Duet arrival flow, and verified global Signal Forge resonance when connected to a Shared Sky relay (honest local fallback offline). |
| **Shared Sky Relay (`worker/` & `server/`)** | `worker/{wrangler.toml,src/index.js,package.json,README.md}`, `server/relay.mjs`, `flight/presence.js` | Live Cloudflare Worker & SQLite Durable Object (`https://drift.thingsunimagined.com`, `wss://drift.thingsunimagined.com/ws`) + local `server/relay.mjs` | Unified Phase 3 WebSocket protocol: sector/room partitioning (`?sector=orbit|meridian&room=`), live spectral peers with synced vessel trim tints, verified SQLite-persisted global Signal Forge echo counter + live shockwave broadcasts, `/health` & `/stats` JSON endpoints, browser root `/` redirect to `/exhibitions/drift/`, strict `Origin` validation (including `*.things-unimagined.pages.dev` previews) & rate limiting, zero beacons (ADR-011). `DEFAULT_RELAY_URL = 'wss://drift.thingsunimagined.com/ws'` (override via `?relay=...` or disable via `?relay=off`). |
| **Standalone Shell & Surface Archive** | `web/{index.html,surface.html,orbit.css}` + `flight/surface-vehicle.patch` | `drift-preview/{index.html,surface.html,orbit.css,orbit.js,meridian.js}` | Clean standalone preview shell mirroring full Phase 3 HUD (`#dailyHud`, `#arrivalPrompt`, `#melodyShareBtn`, `#photoCaptureBar`) with zero console errors, plus archived planetary rover patch (`surface-vehicle.patch`, preserved for Tier-2 Meridian Surface exploration). |

---

## 2. Shared Module Architecture (`flight/` & `worker/`)

Following the incremental Rule of Three (`PROJECT_DRIFT.md` Section 04), shared systems live in `drift-preview/flight/` and are bundled into `orbit.js` and `meridian.js` by `rolldown` (`scripts/build.mjs`):

| Module | Ownership & Responsibilities |
| :--- | :--- |
| `flight/kinematics.js` | Shared 6-DOF zero-G flight state (`FlightKinematics`): steering integration with persisted sensitivity multiplier (`setSensitivity`), **Decoupled Zero-G Drift** + **Snap-Out Boost**, warp profiles, autopilot alignment, Photo Orbit linear velocity pause (`pauseLinear`), tangential **Singularity Slingshot** launch (`launchSlingshot`), and **Near-Miss Adrenaline** detection. |
| `flight/camera.js` | Shared multi-mode dynamic camera (`ChaseCamera` + `CAMERA_MODES`): **Cinematic Chase**, **Tight Follow**, **Cockpit / First-Person** (`body.cam-cockpit` glass rim), **Photo Orbit** (drag/wheel/key vessel inspection), and Phase 3 **DRIFT Director** sweeping dolly/orbit framing (`setDirectorMode`), plus Singularity `tidalPull` framing and `html.tu-window` guard forcing `chase` inside `#home-orbit`. |
| `flight/hud.js` | Diegetic 3D screen-space HUD controller (`SpatialHud`): projects the selected station (`/orbit/`), landmark, or active Daily Route gate (`/exhibitions/drift/`) onto an on-screen diamond reticle and clamped edge directional chevron + distance readout; projects the active Meridian lock target (`findNearestLockTarget()`) onto an animated 4-corner lock bracket. Hides cleanly in `html.tu-window` and `cinema-mode`. |
| `flight/ship.js` | Architectural obsidian-and-brass spacecraft (`createShip`), trim/plasma/contrail palette application (`applyVesselTrim`), Phase 3 dynamic spectral tinting (`accentHex` + `setSpectralTint`) for live Shared Sky peers and Ghost racers, animated dual ion plumes, wingtip navigation strobes, and shared wingtip ribbon contrail helper (`createContrails`). |
| `flight/audio.js` | Procedural Web Audio synthesizer (`DriftAudio`): velocity-mapped propulsion harmonic drone, modal chord pad, Gravitational Redshift / Doppler pitch-bend, Drift slide + Snap-Out surge, Near-Miss stereo zing, Flow pitch-climbing combo chimes, Phase 2 showpiece cues, plus Phase 3 `gatePass()`, `forgeGlobalEcho()`, and lazy `MediaStreamAudioDestinationNode` capture tap (`getCaptureStream()`). |
| `flight/haptics.js` | Persisted flight preferences (`FlightPreferences` + `SENSITIVITY_PRESETS`: `low`, `standard`, `responsive`, stored in `localStorage`) and rate-limited guarded `navigator.vibrate` micro-haptic patterns. |
| `flight/capture.js` | Browser-realistic 3-tier **Capture Ladder & DRIFT Director** (`CaptureController`, `shareOrCopyUrl`): Tier 1 synchronous same-tick PNG Flight Postcard (`onPostRender()` immediately after `renderer.render()`) supporting `16:9` (`1600x900`) and `9:16` (`900x1600`) center-crop with exact Aperture emblem & `The Aperture` typography + `navigator.share`/download; Tier 2 8-second `MediaRecorder` clip capture with `DriftAudio` stream tap + Slow-Mo (`0.45x`) & Director Dolly; Tier 3 **Clean Cinema Mode** (`H` / `Escape` / tap restore + 9:16 framing guides) for constrained iOS Safari. |
| `flight/daily.js` | Deterministic **Daily Seeded Meridian Route** (`DailyRouteSystem`, `buildDailyCircuit`): generates one shared 6-gate circuit across Meridian Frontier per UTC `YYYY-MM-DD` (or explicit `?seed=`), rendered with 2 pooled octagonal `InstancedMesh`es (`visible = false` when inactive -> 0 idle draw calls), Flow integration, and zero-streak local PB storage (`tu-drift-daily-pb-v1`). |
| `flight/ghost.js` | **Asynchronous Ghost Flights** (`encodeGhost`, `decodeGhost`, `GhostRecorder`, `GhostRacer`): compact error-carried 4 Hz delta-encoded base64url binary spline codec (`?ghost=`, zero cumulative drift up to 400+ m/s, zero server dependency, embeds trim index + Daily seed + 6 gate splits), single spectral ghost vessel with Catmull-Rom interpolation + trim-tinted ribbon trail, and live Split Delta calculation. |
| `flight/melody.js` | Chromatic Harp flight-path phrase recorder (`MelodyRecorder`): captures up to 16 notes with quantized relative timing into a compact deterministic 2-char-per-note `?melody=` URL codec, exposes `getShareUrl()`, tracks incoming URL arrival (`fromUrl`, `arrivalPending`) and live duet harmony counts (`duetPlucks`), and schedules timed visual + audible replay along the Harp strings. |
| `flight/landmarks.js` | Pure Three.js TSL (`three/tsl`) builders for the 4 Meridian Frontier showpiece landmarks (`createMonolithSystem`, `createHarpSystem`, `createSingularitySystem`, `createPrismSystem`). |
| `flight/achievements.js` | Cross-version `AchievementStore` (`localStorage`-backed): 10 Meridian achievements, **Museum Passport** station docking records (`000`-`005`), unlockable vessel trims, and Meridian Flow Resonance Personal Best (`tu-drift-flow-pb-v1`). |
| `flight/atlas.js` | Canonical `DESTINATIONS` list (`000` MOTE through `005` THE SECOND HAND, Scientific Atlas, Editorial Homepage) and Orbital Atlas scenic slipstream ring definitions. |
| `flight/embed.js` | `window.__tuOrbit` contract for `#home-orbit` (`tu:orbit:ready`, `tu:orbit:error`, `tu:orbit:presence`, `tu:orbit:setWindowMode`, `tu:orbit:launch`, `tu:orbit:setSound`, `tu:orbit:toast`). |
| `flight/presence.js` | Phase 3 `SharedSky` WebSocket client (`DEFAULT_RELAY_URL = 'wss://drift.thingsunimagined.com/ws'`, override `?relay=ws://...`, opt-out `?relay=off`, `?room=`, sector partitioning, synced vessel trim hex tint, live spectral peers, verified `forge_echo` sync/broadcast, zero beacons). |
| `worker/src/index.js` | Live Cloudflare Worker + SQLite-backed Hibernatable Durable Object (`SharedSkyRoom`, deployed at `drift.thingsunimagined.com`) with `ctx.acceptWebSocket` hibernation, `forge_state` SQLite persistence, Origin checks (`ALLOWED_ORIGINS` + `*.things-unimagined.pages.dev`), payload clamping, rate limiting, browser root `/` redirect to `/exhibitions/drift/`, and `/health` + `/stats` endpoints. |
| `server/relay.mjs` | Zero-dependency local Node preview + RFC 6455 WebSocket relay speaking the exact Phase 3 Shared Sky protocol (zero beacons) for offline/local 2-tab verification (`npm run dev`). |
| `flight/main.js` | Orbital Atlas (`/orbit/`) scene assembly: TSL nebula dome, multi-tier stars, 3 Fresnel-lit planets, 8 bespoke exhibition stations with live TSL/animated ambient signatures (`000`-`005`), asteroid belt, scenic Slipstream Boost Rings, 4 camera modes, Capture Ladder & Cinema Mode, sensitivity/haptics settings, and Passport docking unlocks. |
| `flight/meridian.js` | DRIFT MONOLITH (`/exhibitions/drift/`) scene assembly: Overdrive-reactive TSL nebula sky dome, 6 interactive landmarks, pooled VFX, 10 Slipstream Boost Rings, Flow Resonance, Daily Seeded Route, Ghost Recording/Racing, `?melody=` sharing & Duet arrival, Capture Ladder & DRIFT Director, honest local/global Signal Forge Citadel, and 4 camera modes. |

---

## 3. Rendering, Shaders, CSP & Embed Invariants

- **Renderer Stack**: `three/webgpu` (`0.187.0`) bundled with `rolldown` (`1.2.16`). `WebGPURenderer` initializes WebGPU first and falls back automatically to WebGL2.
- **Same-Tick Capture Safety**: Tier 1 PNG Flight Postcards run synchronously inside `frame()` immediately after `renderer.render(scene, camera)` (`capture.onPostRender()`) while the WebGPU/WebGL2 drawing buffer is valid, preventing black captures without requiring `preserveDrawingBuffer: true`.
- **TSL Parity & NaN Safety**: All custom materials are written in `three/tsl` using NaN-safe `pow(max(..., float(0.0001)), ...)` guards so WGSL and GLSL outputs match cleanly with zero warnings.
- **Draw-Call Efficiency & Zero Per-Frame Leaks**: Daily Route gates (`2` `InstancedMesh`es) stay `visible = false` when inactive (`0` idle draw calls) and Ghost vessels spawn only while racing, preserving exact Phase 2 baseline draw calls (`96` desktop / `71` mobile on `/exhibitions/drift/`, `166` desktop / `65` mobile on `/orbit/`).
- **Embed Mode (`html.tu-window`) & Cinema Mode (`body.cinema-mode`)**: Every overlay appended directly to `body` (including `#hud3d`, `#flowHud`, `#canopyRim`, `#melodyHud`, `#slingHud`, `#overdrivePill`, `#dailyHud`, `#arrivalPrompt`, `#photoCaptureBar`, `#recIndicator`, `#cinemaHint`, `#cinemaGuides`) is automatically hidden under `html.tu-window body > :not(#space):not(#shroud)`. Capture-phase `Escape` exits Cinema Mode cleanly before the homepage portal's `Escape` close handler.
- **Preview Builder Strings**: `things-unimagined/tools/build-preview.mjs` rewrites literal strings `` `/exhibitions/drift/?entry=descent` `` in `orbit.js`, `` `/orbit/?entry=ascent` `` in `meridian.js`, plus `/orbit/orbit.css`, `/orbit/orbit.js`, `/exhibitions/drift/meridian.js`, `/museum/catalogue/aperture.svg`, and `url(/orbit/fonts/`. Verified verbatim after every build.
- **CSP (`things-unimagined/public/_headers`)**: Scoped `/orbit/*` and `/exhibitions/drift/*` CSP blocks whitelist `wss://drift.thingsunimagined.com` and `https://drift.thingsunimagined.com` in `connect-src` plus `media-src 'self' blob:` while keeping all other directives strict `'self'`.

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

### Phase 2 Post-Change Measurements (2026-12-06, `feat/drift-phase-2` + ADR-011 beacon removal)

| Surface & Viewport | Backend | Phase 1 Draw Calls | Phase 2 Draw Calls (Avg / Max) | Bundle Size (bytes) | Console / Page Errors | Phase 2 Verification Summary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/exhibitions/drift/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `120.3` / `123` | **`96` hero / `101` peak across all spectacles** (`< 250`) | `1,233,840` | `0` / `0` | Merged ceramic-and-brass Monolith + instanced shards + gravitational reassembly, Chromatic Harp standing-wave strings + shockwave rings + `?melody=` replay, Singularity Einstein lensing + curved slingshot (`364 m/s`), Prism 3-mirror Resonance Overdrive, 4 camera modes, ADR-011 beacon removal (`-12` draws). |
| `/exhibitions/drift/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `87` / `87` | **`71` avg / `71` max** (`< 120`, **-16 draws vs Phase 1**) | `1,233,840` | `0` / `0` | `clipped: []`, `topOverlap: false`, `titleWrapped: false`, `midOverlap: false`; 49 draw calls of mobile headroom preserved. |
| `/orbit/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `167.6` / `178` | **`166` avg / `166` max** (`< 250`) | `1,200,590` | `0` / `0` | Live TSL/animated ambient signatures across `000`-`005`, 4 camera modes, sensitivity/haptics preferences, ADR-011 beacon removal (`-12` draws). |
| `/orbit/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `66` / `66` | **`65` avg / `65` max** (`< 120`) | `1,200,590` | `0` / `0` | `clipped: []`, `topOverlap: false`, `titleWrapped: false`, `midOverlap: false`. |

### Phase 3 Post-Change Measurements (2026-12-06, `feat/drift-phase-3`)

| Surface & Viewport | Backend | Phase 2 Draw Calls | Phase 3 Draw Calls (Avg / Max) | Bundle Size (bytes) | Console / Page Errors | Phase 3 Verification Summary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/exhibitions/drift/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `96` / `101` | **`96` baseline / `87.0` avg (`99` max) Daily Route / `116.7` avg (`133` max) Ghost Racing** (`< 250`) | `1,283,716` (`+49.9 KB`) | `0` / `0` | Same-tick `16:9` (`1600x900`) & `9:16` (`900x1600`) PNG Postcards verified non-black (`avgLum 66.35` / `64.35`) with Aperture typography; `MediaRecorder` (`video/mp4;codecs=avc1`) detected; Clean Cinema Mode (`H`/`Escape` hides & restores HUD); 6-gate Daily Route completes -> compact `?seed=&ghost=` deep link -> fresh-page spectral Ghost moves smoothly with live Split Delta (`+0.43s BEHIND`); `?melody=0024445464` arrival prompt -> `PLAY & DUET` + `SHARE`; 2-tab live Shared Sky relay verified peer ship + trim sync + live Signal Forge golden shockwave + `GLOBAL ECHOES = 1`. |
| `/exhibitions/drift/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `71` / `71` | **`71` baseline / `76.8` avg (`94` max) active Daily Route** (`< 120`) | `1,283,716` | `0` / `0` | `clipped: []`, `topOverlap: false`, `midOverlap: false`, `dailyTopOverlap: false`, `dailyBotOverlap: false`, `titleWrapped: false`; 26+ draw calls mobile headroom even mid-Daily Route. |
| `/orbit/` Desktop `1440x900` | `WEBGL2` (SwiftShader) | `166` / `166` | **`92.1` avg / `166` max** (`< 250`) | `1,220,792` (`+20.2 KB`) | `0` / `0` | `16:9` & `9:16` PNG Flight Postcards verified over MOTE (`000`) station (`avgLum 67.93` / `92.87`) with exact Aperture emblem & typography; Capture & Share studio (`K`), Photo Orbit quick bar, and Clean Cinema Mode (`H`). |
| `/orbit/` Mobile `390x844` | `WEBGL2` (SwiftShader) | `65` / `65` | **`65` avg / `65` max** (`< 120`) | `1,220,792` | `0` / `0` | `clipped: []`, `topOverlap: false`, `midOverlap: false`, `titleWrapped: false`; zero draw-call growth. |
| `/` Homepage `#home-orbit` `1440x900` | `WEBGL2` (SwiftShader) | Embedded `/orbit/` | Embedded `/orbit/` (`.tu-orbit-live.is-shown`) | N/A | `0` / `0` | Card hides `.hud-top`, `#hud3d`, `#photoCaptureBar`, `#recIndicator` (`opacity: 0`), `tu-orbit-presence` hidden cleanly offline, expands smoothly (`tu-orbit-open`, `launched: true`), closes cleanly on `Escape` (`tuWindow: true`). |
| Standalone `index.html` & `surface.html` | `WEBGL2` (SwiftShader) | `166` / `96` | **`166` / `96`** | `1,220,792` / `1,283,716` | `0` / `0` | Zero console/page errors with NO `?relay=` param; full Phase 3 standalone shell parity. |



