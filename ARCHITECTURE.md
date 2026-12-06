# ARCHITECTURE.md - Project DRIFT Technical Architecture & Baselines

This document records the live architecture of **Project DRIFT**, shared module boundaries across active surfaces, rendering/audio/presence invariants, and measured performance baselines against the budgets in `PROJECT_DRIFT.md` Section 10.

---

## 1. Comparative Surface Inventory (Phase 0 Audit)

| Surface | Entry / Source | Deployed Output | Role & Current Status |
| :--- | :--- | :--- | :--- |
| **Homepage Live Portal** | `things-unimagined/public/museum/reel/orbit-portal.js` + `flight/embed.js` | `thingsunimagined.com/#home-orbit` | Same-origin screen-sized iframe of `/orbit/`, clipped to the rounded card while `html.tu-window` hides HUD, lifting cleanly into the top layer on click. |
| **Orbital Atlas (`/orbit/`)** | `flight/main.js`, `flight/atlas.js`, `web/museum/orbit/{index.html,orbit.css}` | `things-unimagined/public/orbit/{index.html,orbit.css,orbit.js,index.md}` | 3D spatial flight lobby linking museum exhibitions and the Scientific Atlas. Phase 0: 7 stations (missing Exhibition `000` MOTE), no contrails, no decoupled drift, no vessel trim/passport sync, stale wall text (`001`-`004`). |
| **DRIFT MONOLITH (`/exhibitions/drift/`)** | `flight/meridian.js`, `flight/achievements.js`, `web/museum/drift/index.html` | `things-unimagined/public/exhibitions/drift/{index.html,meridian.js,index.md}` | Exhibition 002: 2,400 m zero-G playground with 6 landmarks (DRIFT Monolith, Chromatic Harp, Singularity Slingshot, Prism Observatory, Signal Forge Citadel, Sentinel Combat Arena). Phase 0: unpooled explosion/spark allocations, hardcoded `forgeCount = 1042`, 390px mobile header title collision. |
| **Shared Sky Relay** | `flight/presence.js` + `server/relay.mjs` | Local opt-in (`?relay=ws://...`) -> Phase 3 Cloudflare Worker + Durable Object | RFC 6455 WebSocket relay for spectral peer vessels and persistent beacons; gracefully falls back to `localStorage` beacons offline. |
| **Standalone Shell & Surface Archive** | `web/{index.html,surface.html,orbit.css}` + `flight/surface-vehicle.patch` | `drift-preview/{index.html,surface.html,orbit.css,orbit.js,meridian.js}` | Legacy standalone GitHub Pages build and archived planetary surface rover patch (`surface-vehicle.patch`, preserved for Tier-2 Meridian Surface exploration). Phase 0: stale "Exhibition 003 / Meridian Surface" copy, em dashes, and pre-opt-in bundled JS throwing `/ws` 404 errors. |

---

## 2. Shared Module Architecture (`flight/`)

Following the incremental Rule of Three (`PROJECT_DRIFT.md` Section 04), shared systems live in `drift-preview/flight/` and are bundled into both `orbit.js` and `meridian.js` by `rolldown` (`scripts/build.mjs`):

| Module | Ownership & Responsibilities |
| :--- | :--- |
| `flight/kinematics.js` | Shared 6-DOF zero-G flight state (`FlightKinematics`): steering integration, **Decoupled Zero-G Drift** (low linear damping while nose pivots freely around velocity vector, building drift charge and releasing into a **Snap-Out Boost** impulse), warp speed profiles, autopilot alignment, and **Near-Miss Adrenaline** proximity sweep detection with per-target cooldowns. |
| `flight/camera.js` | Shared dynamic chase camera (`ChaseCamera`): portrait/landscape framing, lateral drift-offset sway (so the pilot visually sees the craft sliding sideways across the frame during drift), dynamic warp + snap-out FOV kick, and damped impact shake. |
| `flight/hud.js` | Diegetic 3D screen-space HUD controller (`SpatialHud`): projects the selected station (`/orbit/`) or landmark (`/exhibitions/drift/`) into viewport space with an on-screen diamond reticle and clamped edge directional chevron + distance readout when off-screen; projects the active Meridian lock target (`findNearestLockTarget()`) onto an animated corner lock bracket with target-acquire audio ping. Hides cleanly in `html.tu-window` embed mode. |
| `flight/ship.js` | Architectural obsidian-and-brass spacecraft (`createShip`), trim/plasma/contrail palette application (`applyVesselTrim`), animated dual ion plumes, wingtip navigation strobes, and shared wingtip ribbon contrail helper (`createContrails`) used by both `/orbit/` and `/exhibitions/drift/`. |
| `flight/audio.js` | Procedural Web Audio synthesizer (`DriftAudio`): velocity-mapped propulsion harmonic drone, destination/landmark modal chord pad, boost/descent noise rush, harmonic chimes, weapons/impacts, **Drift slide whoosh + Snap-Out surge**, **Near-Miss stereo zing**, **Target-lock ping**, and **Flow Resonance pitch-climbing combo harmonics**. |
| `flight/achievements.js` | Cross-version `AchievementStore` (`localStorage`-backed): 10 Meridian achievements, **Museum Passport** station docking records (`mote`, `from-within`, `meridian`, `meniscus`, `living-encyclopedia`, `the-second-hand`), unlockable vessel trims (achievement trims + bespoke exhibition Passport trims with trim hex, plasma tint, and contrail colors), plus persistent Meridian Flow Resonance Personal Best (`tu-drift-flow-pb-v1`). |
| `flight/atlas.js` | Canonical `DESTINATIONS` list (`000` MOTE through `005` THE SECOND HAND, Scientific Atlas, Editorial Homepage), `SEED_BEACONS`, and Orbital Atlas scenic slipstream ring definitions. |
| `flight/embed.js` | `window.__tuOrbit` contract for `#home-orbit` (`tu:orbit:ready`, `tu:orbit:error`, `tu:orbit:setWindowMode`, `tu:orbit:launch`, `tu:orbit:setSound`, `tu:orbit:toast`). |
| `flight/presence.js` | `SharedSky` opt-in WebSocket client, interpolated spectral peers, and local/shared orbital beacons. |
| `flight/main.js` | Orbital Atlas (`/orbit/`) scene assembly: TSL nebula dome, multi-tier stars, 3 Fresnel-lit planets, 8 bespoke exhibition stations (including MOTE porcelain-and-gold visor), asteroid belt, scenic Slipstream Boost Rings, Passport docking unlocks, and shared flight/camera/HUD loop. |
| `flight/meridian.js` | DRIFT MONOLITH (`/exhibitions/drift/`) scene assembly: TSL nebula & distant ringed giant, 6 interactive landmarks, pooled explosion/shockwave/spark recycling (zero per-impact geometry/material allocations), Slipstream Boost Rings threading all 6 landmarks, diegetic Flow Resonance (`x1`-`x8`), honest local Signal Forge echo counter, and shared flight/camera/HUD loop. |

---

## 3. Rendering, Shaders, CSP & Embed Invariants

- **Renderer Stack**: `three/webgpu` (`0.187.0`) bundled with `rolldown` (`1.2.16`). `WebGPURenderer` initializes WebGPU first and falls back automatically to WebGL2.
- **TSL Parity**: All custom materials (deep-space nebula sky domes, planetary Fresnel atmospheres, Saturnian/Meridian rings, Singularity corona, accretion disk, polar jets) are written in `three/tsl` so WGSL and GLSL outputs stay visually identical.
- **Zero Per-Frame Leaks**: Meridian explosions, shockwaves, sparks, plasma bolts, and slipstream rings use pre-allocated pools / shared geometries and materials (no per-impact `new SphereGeometry` or `new MeshBasicMaterial`).
- **Embed Mode (`html.tu-window`)**: Every overlay added to `body` (including `#hud3d` and `#flowHud`) is automatically hidden by `html.tu-window body > :not(#space):not(#shroud)` with `opacity: 0; pointer-events: none;`.
- **Preview Builder Strings**: `things-unimagined/tools/build-preview.mjs` rewrites literal strings `` `/exhibitions/drift/?entry=descent` `` in `orbit.js` and `` `/orbit/?entry=ascent` `` in `meridian.js`. Always verify both strings remain intact after minification.
- **CSP (`things-unimagined/public/_headers`)**: Strict `'self'` policy for `/orbit/*` and `/exhibitions/drift/*`; zero external network requests, zero inline scripts, zero `eval` or `blob:` workers required in Phase 1.

---

## 4. Performance Baselines & Budgets

All measurements below are **measured** via headless Chromium (`1440x900` desktop, `390x844` mobile, software ANGLE SwiftShader WebGL2 backend unless noted). Note: FPS figures under CPU SwiftShader reflect software rasterization throughput, not hardware GPU frame rates; draw-call counts and memory/error checks are exact across backends.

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

