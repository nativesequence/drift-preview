# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-06`
Active feature branches (Phase 5 complete and verified; ready for owner review and promotion to `main`):
- `nativesequence/drift-preview`: `feat/drift-phase-5` (Phase 5 source, standalone bundles, Shared Sky Worker v5, updated continuity docs)
- `nativesequence/things-unimagined`: `feat/drift-phase-5` (Phase 5 museum bundles, Exhibition `002` graduation `Preview` -> `Open`, refreshed WebP/MP4/OG media, regenerated discovery layer)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete & Live on `main`.**
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **Complete & Live on `main`** (`drift-preview` `4daae97`, `things-unimagined` `5fe4b6b`).
- **Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)**: **Complete & Live on `main`** (`drift-preview` `75cdd12`, `things-unimagined` `5d9a85b`).
- **Phase 3 (Viral Infrastructure, Capture Ladder, Playable Deep Links & Live Shared Sky)**: **Complete & Live on `main`** (`drift-preview` `b257b5f`, `things-unimagined` `506d6f6`, live Worker at `wss://drift.thingsunimagined.com/ws`).
- **Phase 4 (Landmarks 5 & 6, Personal Exploration Archive & First Radical Tier-2 Region: *The Porcelain Expanse*)**: **Complete & Live on `main`** (`drift-preview` `ed69924`, `things-unimagined` `ae4409c`).
- **Phase 5 (The Flagship Finish - *The Ink Sea*, 3 Unlockable Sculptural Vessel Hulls, Shareable Museum Passport Sheet, Accessibility, Refreshed Media & Exhibition `002` Graduation)**: **Complete & Verified on `feat/drift-phase-5`.**
  - **A. Second Radical Tier-2 Visual Region - *The Ink Sea* (`flight/inksea.js`, `?region=ink`)**:
    - Completes Things Unimagined's **Cosmos (Meridian Frontier) / Bone (The Porcelain Expanse) / Ink (The Ink Sea)** spatial triptych with zero-reload `WorldGroup` swapping (`meridianWorldGroup` / `porcelainWorldGroup` / `inkWorldGroup`; `0` idle draws when inactive; `40` total draw calls inside *The Ink Sea* on both desktop and mobile, `15` below the `< 55` mobile target).
    - Reachable via Landmark 08 (**Sumi Threshold Torii** at `(235, 58, -640)` in Meridian Frontier), Sector Map (`08 · THRESHOLD · THE INK SEA`), or `?region=ink` deep link behind a 0.9s `#shroud.ink` calligraphic monochrome veil, with a luminous chalk-and-gold **Meridian Return Aperture** inside the sea.
    - Pure Three.js TSL (`three/tsl`) **Living Liquid-Ink Ocean** (`fog: false`, glossy obsidian lacquer `#08090C` swells, specular moon glint, chalk-white sumi foam crest ridges, analytical mid-range rice-paper horizon mist, and live ship-proximity wake ripples driven by `uShipPos`, `uShipSpeed`, and `uInkAwaken`) paired with a TSL **Rice-Paper & Sumi-Wash Sky Dome**, instanced brushed-obsidian stelae, sweeping ink-stroke torii gates, floating ink-drop monoliths, and shimmering silver ink mist.
    - Distinct physical law & soundscape: soft non-punitive ocean floor cushion (`y >= 4.5 m` verified under steep dive), low-altitude sea-skimming (`y < 22 m`) triggering pooled tapered calligraphic ink-droplet spray plumes and **Brushstroke Surge** speed boost (`audio.inkSkim()`), bowed low-cello harmonic drone + resonant taiko/water overtones (`audio.inkGate()`), calm non-combat HUD hiding `FIRE`, `MISSILE`, `SCORE`, and `#flowHud` in calm Tier-2 realms (`body.region-ink` / `body.region-porcelain`), and full Capture Ladder support stamping `THE INK SEA` on `16:9` & `9:16` postcards.
    - Awakening all **Three Calligraphic Seals** illuminates luminous silver-white & Signal (`#C7DA58`) sumi brushwork veins (`uInkAwaken` `0 -> 1`), logs `"The Ink Sea Awakened"` in the Archive, and unlocks BOTH the exclusive **`Sumi Obsidian` Vessel Trim** and the **`Calligrapher Dart` Vessel Hull**.
  - **B. 3 Distinct Unlockable Sculptural Vessel Hulls (`flight/ship.js`, `flight/achievements.js`, `flight/main.js`, `flight/meridian.js`, `flight/ghost.js`, `flight/presence.js`)**:
    - `interceptor` (**Meridian Interceptor**, default), `glider` (**Porcelain Glider**, unlocked by awakening *The Porcelain Expanse*), and `dart` (**Calligrapher Dart**, unlocked by awakening *The Ink Sea* - razor-thin needle fuselage with a tilted gyroscopic brass stabilizer ring).
    - Persisted in `localStorage` (`tu-drift-hull-v1`), selectable via the **Vessel Architecture** selector in both `/exhibitions/drift/` and `/orbit/` with instant zero-reload, zero-leak hot-swap across ship mesh, wingtip contrails, trims, Ghosts, and live Shared Sky peers.
  - **C. Shareable Museum Passport Collector Sheet (`flight/capture.js`, `flight/archive.js`)**:
    - One-tap `Export Passport 16:9` (`1600x900`) and `Export 9:16` (`900x1600`) PNG generator inside the Exploration Archive (`navigator.share({ files })` or PNG download, 100% client-side with loaded `The Aperture` typography and Aperture emblem) displaying active Hull icon + Trim swatch, all **6 Museum Passport Stamps (`000`-`005`)**, **Three Realms Awakened** crest (*Meridian Frontier*, *The Porcelain Expanse*, *The Ink Sea*), Flow PB, Best Daily Route, exact Sky Melody note staff, Forged Signals count, and `N/16` Discoveries.
  - **D. Shared Sky Protocol v5 (`worker/src/index.js`, `server/relay.mjs`, `flight/presence.js`, `worker/README.md`)**:
    - Upgraded cleanly to `protocol: 5` (100% backward compatible with v4 clients/Worker): adds `'ink'` to `VALID_SECTORS` (`orbit`, `meridian`, `porcelain`, `ink`), reports `ink` pilot counts in `/stats`, and broadcasts sanitized optional `hull` (`0|1|2`) on `hello`/`pose` so live spectral peers render each other's unlocked spacecraft silhouettes (still `beacons: false` per ADR-011).
  - **E. Accessibility, Refreshed Museum Media & Exhibition `002` Graduation (`things-unimagined`)**:
    - Respects `prefers-reduced-motion: reduce` (damps camera impact shake to `0.1x`, dampens snap-out FOV kick, calms navigation strobe pulse, disables decorative CSS transitions) and restores keyboard focus cleanly to the triggering element after closing dialogs via `Escape` (`showPanelModal()`). Gamepad API intentionally excluded per owner scope note.
    - Recaptured zero-HUD Phase 5 museum preview media and regenerated `1200x630` social OG cards: `orbit-window.webp` (`75.6 KB`, `1280x720`), `orbit-window.mp4` (`460.4 KB`, `960x540`, `24 fps`), `drift-thumb.webp` (`53.7 KB`, `1280x720`), `drift-preview.mp4` (`401.5 KB`, `960x540`, `24 fps`, Cosmos/Bone/Ink 3-realm triptych), `og/orbit.jpg` (`1200x630`), and `og/drift.jpg` (`1200x630`).
    - Graduated Exhibition `002` (**DRIFT MONOLITH**) cleanly from `Preview` -> `Open` across `catalogue.json`, `catalogue.js`, `exhibitions/index.html`, `exhibitions/drift/`, `index.html`, `tools/build-discovery.mjs`, `tools/generate-og-cards.mjs`, and all 41 regenerated discovery artifacts (`npm run verify:discovery` passed `48/48`, `0` errors; `npm run check:journal` passed; `003` MENISCUS preserved as `preview`; dated Journal 004 archival prose & OG card preserved untouched). Removed `PHASE_5_KICKOFF.md` to return to the 4 canonical continuity documents.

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

---

## 3. Measured Phase 4 -> Phase 5 Baselines (Headless Chromium WebGL2, 2026-12-06)

See `ARCHITECTURE.md` Section 4 for complete Phase 0 / 1 / 2 / 3 / 4 / 5 comparison tables:
- `/exhibitions/drift/` Desktop `1440x900` (Meridian Frontier): **`107` baseline / `90` post-return** (`< 250` budget, zero draw-call leak across 3-realm transitions and 3-hull hot-swaps: `89 -> 90 -> 90 -> 83`), `0` console/page/shader errors, `1,405,052` bytes (`meridian.js`).
- `/exhibitions/drift/` Desktop `1440x900` (*The Porcelain Expanse*): **`39` draw calls** (`< 55` target, `+0` vs Phase 4), `0` errors.
- `/exhibitions/drift/` Desktop `1440x900` (*The Ink Sea*): **`40` draw calls** (`< 55` target, `15` headroom), ocean cushion verified (`floor_y_after_dive: 4.5 m`), `3/3` Calligraphic Seals awakened -> `Sumi Obsidian` trim & `Calligrapher Dart` hull unlocked, `16:9` PNG Postcard (`1600x900`, `THE INK SEA`) verified, `0` errors.
- `/exhibitions/drift/` Mobile `390x844`: **`78` Meridian** (`< 120`, `+0` vs Phase 4), **`39` Porcelain Expanse** (`< 55`), **`40` Ink Sea** (`< 55`), `0` HUD overlap/clipping (`issues: []` across all 3 realms), `0` errors.
- `/orbit/` Desktop `1440x900`: **`172` draw calls** (`< 250`), `Calligrapher Dart` hull persisted across reload from `/exhibitions/drift/`, `0` errors, `1,273,934` bytes (`orbit.js`).
- `/orbit/` Mobile `390x844`: **`65` draw calls** (`< 120`, `+0` vs Phase 4), `0` HUD overlap/clipping (`issues: []`), `0` errors.
- **Collector Passport Sheet**: `16:9` (`1600x900`) and `9:16` (`900x1600`) PNGs exported & visually inspected (crisp Aperture emblem/typography, 6 stamps, 3-realm crest, exact 4-note Sky Melody staff, `N/16` discoveries).
- **Accessibility**: `prefers-reduced-motion: reduce` verified (`reducedMotion: true`, `dampedShake: 0.1`), keyboard `Enter` modal focus trap + `Escape` focus restoration back to `#nav` verified (`focus_in_modal: true`, `focus_restored_to_trigger: true`).
- **Live 2-Tab Shared Sky v5 (`server/relay.mjs`)**: `/health` reported `protocol: 5, beacons: false`; Tab B switched to `dart` -> Tab A observed `peerHulls: [2]`; Tab B entered *The Ink Sea* -> `/stats` split cleanly `{ orbit: 0, meridian: 1, porcelain: 0, ink: 1 }`; Tab A entered *The Ink Sea* -> rejoined cleanly `{ ink: 2 }`, `0` errors.
- **Homepage `#home-orbit` Live Portal (`1024x640`)**: `.tu-orbit-live.is-shown` + `tu-window` hides `.hud-top` & `#hud3d` (`opacity: 0`), offline `.tu-orbit-presence` hidden, `home-orbit-desc` cites `MOTE`, Exhibit `002` door card reads `Open` (zero `Preview`), expands cleanly (`tu-orbit-open`, `tuWindowCleared: true`), closes cleanly on `Escape` (`tuWindowRestored: true`), `0` errors.
- **Standalone `index.html` & `surface.html?region=ink`**: `166` / `40` draws, `region: 'ink'`, `0` console/page errors.
- **Museum Media & Gates (`things-unimagined`)**: `orbit-window.webp` (`75.6 KB`), `orbit-window.mp4` (`460.4 KB`), `drift-thumb.webp` (`53.7 KB`), `drift-preview.mp4` (`401.5 KB`), `og/orbit.jpg` (`1200x630`), `og/drift.jpg` (`1200x630`); `npm run verify:discovery` **`48/48` (`0` errors)**, `npm run check:journal` passed, `node tools/module-graph.mjs` passed, `npm run preview` built `things-unimagined-preview.html` (`13.89 MB`) + 8 Orbital Atlas files, and all 9 `tools/build-preview.mjs` rewrite strings verified verbatim.

---

## 4. Post-Phase-5 Promotion & Next Steps

Both repositories are clean and pushed on `feat/drift-phase-5` awaiting owner approval to merge into `main`:

1. **Production Promotion (Owner Approval Required)**:
   - Merge `nativesequence/drift-preview` `feat/drift-phase-5` -> `main` (auto-deploys Cloudflare Worker `drift-shared-sky` Protocol v5 to `https://drift.thingsunimagined.com`; verify `https://drift.thingsunimagined.com/health` returns `{"ok":true,"protocol":5,"beacons":false}`).
   - Merge `nativesequence/things-unimagined` `feat/drift-phase-5` -> `main` (auto-deploys Exhibition `002` `Open`, Phase 5 Orbital Atlas + DRIFT MONOLITH + *The Ink Sea*, refreshed WebP/MP4/OG media, and updated discovery layer to `https://thingsunimagined.com`).
2. **Future Post-Flagship Explorations (Optional / On Request)**:
   - Hardware WebGPU vs WebGL2 HDR/tone-mapping & touch/haptics audit on physical macOS/iOS Safari and desktop Chrome WebGPU devices.
   - Deferred **Gamepad API** support (explicitly deferred out of Phase 5 per owner direction).
   - Connect future museum exhibitions (`006+`) into `flight/atlas.js` and the 6+ Museum Passport stamps as they open.
