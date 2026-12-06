# Project DRIFT - Kickoff: Phase 3 (Viral Infrastructure, Capture Ladder, Playable Deep Links & Live Shared Sky)

Phases 0, 1, and 2 are complete and live on `main` (`nativesequence/drift-preview` at `75cdd12`, `nativesequence/things-unimagined` at `5d9a85b`).

Before writing any code, read all **four canonical continuity documents** in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview):
1. [AGENTS.md](./AGENTS.md)
2. [PROJECT_DRIFT.md](./PROJECT_DRIFT.md)
3. [ARCHITECTURE.md](./ARCHITECTURE.md)
4. [HANDOFF.md](./HANDOFF.md)

**CRITICAL OWNER DECISION (ADR-011):** User-dropped orbital beacons were intentionally removed (`75cdd12` / `5d9a85b`). **Do NOT re-introduce dropped beacons or `SEED_BEACONS`.** Focus Phase 3 live multiplayer cleanly on **live spectral pilots + verified global Signal Forge resonance + shareable asynchronous challenges/melodies**. (Also clean up the leftover beacon mention in `HANDOFF.md` Section 4.)

Your mission in this session is to ship **Phase 3: Viral Infrastructure & Live Shared Sky** as browser-verified, zero-error code across `/exhibitions/drift/`, `/orbit/`, `#home-orbit`, standalone shells, and a deploy-ready Cloudflare Durable Object `worker/` package.

## 1. Repositories, Live References & Branch Discipline

- **DRIFT Source**: [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) - continue on branch `feat/drift-phase-3` (already branched from `main`).
  - Core modules: [flight/meridian.js](./flight/meridian.js), [flight/main.js](./flight/main.js), [flight/landmarks.js](./flight/landmarks.js), [flight/melody.js](./flight/melody.js), [flight/camera.js](./flight/camera.js), [flight/kinematics.js](./flight/kinematics.js), [flight/hud.js](./flight/hud.js), [flight/audio.js](./flight/audio.js), [flight/presence.js](./flight/presence.js), [flight/achievements.js](./flight/achievements.js), [flight/embed.js](./flight/embed.js), [server/relay.mjs](./server/relay.mjs).
- **Museum Integration**: [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined) - create matching branch `feat/drift-phase-3` off `main`.
  - Inspect [public/museum/reel/orbit-portal.js](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/reel/orbit-portal.js), [public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers), [tools/build-preview.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/build-preview.mjs), and `npm run verify:discovery` (`tools/verify-discovery.mjs`).
- **Cloudflare Worker Reference**: Check `../the-second-hand-preview/worker/wrangler.toml` for the owner's Cloudflare Worker conventions (`ALLOWED_ORIGINS`, naming, compatibility date).
- **Hard Rule**: Never push or merge to `main` (production) without explicit owner approval. Never touch `nativesequence/mote` or `nativesequence/native-sequence`.

## 2. Non-Negotiable Guardrails & Budgets

- **Draw-Call Budgets**: Stay strictly `< 120` mobile (currently `71` on `/exhibitions/drift/`, `65` on `/orbit/`) and `< 250` desktop (`96`-`101` on `/exhibitions/drift/`, `166` on `/orbit/`). Any Daily Route gates or Ghost ship visuals must be pooled/instanced cleanly.
- **Same-Tick WebGPU/WebGL2 Canvas Capture**: Never call `drawImage(canvas)` or `canvas.toBlob()` outside the render tick on an unpreserved drawing buffer (that yields black PNGs!). Schedule snapshot capture to run **synchronously immediately after `renderer.render(scene, camera)` inside the animation frame**.
- **Embed, Rewrite & SEO Gates**: Preserve `window.__tuOrbit`, `html.tu-window` (every new HUD overlay must hide cleanly in card mode), literal rewrite strings (`/exhibitions/drift/?entry=descent`, `/orbit/?entry=ascent`), `The Aperture` font block, zero em dashes (`-` only), epistemic honesty, and `48/48` `verify:discovery` pass in `things-unimagined`.
- **Zero Console Errors Without Deployed Worker**: Because the owner has not deployed the Cloudflare Worker yet, default production builds must **not** attempt failing connections to an undeployed host! Keep `DEFAULT_RELAY_URL = null` (or opt-in `?relay=...`) until the Worker is deployed, while wiring the full client + local `server/relay.mjs` + `worker/` Durable Object end-to-end so flipping live is a single URL change + CSP line.

## 3. Phase 3 Deliverables (Ship All of These)

### A. Browser-Realistic Capture Ladder (`flight/capture.js`) - Both `/exhibitions/drift/` & `/orbit/`
Add a clean, non-cluttered Capture & Share drawer/action (accessible via `K` key, Photo Orbit quick button, or Atlas/Sector dialog without crowding the 390px top HUD):
1. **Tier 1 - Flight Postcard (PNG, 100% Cross-Browser incl. iOS Safari)**:
   - Captures the live 3D frame synchronously immediately after `renderer.render(scene, camera)`.
   - Composites onto an offscreen 2D canvas with restrained Things Unimagined Aperture typography (`The Aperture` loaded font + crisp monospace metadata): work title (`DRIFT MONOLITH` or `ORBITAL ATLAS`), current location/landmark, peak speed (`m/s`), Flow Resonance / Daily Route date / Melody notes (if active), trim name, and clean `thingsunimagined.com` stamp.
   - Supports aspect toggle (`16:9` Landscape and `9:16` Vertical for Reels/Shorts/TikTok) with center-crop framing.
   - Shares via `navigator.share({ files: [file] })` where supported, with crisp PNG file download fallback everywhere else.
2. **Tier 2 - Short Video Clip + DRIFT Director (`MediaRecorder`)**:
   - Feature-detect reliable `canvas.captureStream(30)` + `MediaRecorder` codec (`video/mp4` / `video/webm;codecs=vp9` / `video/webm`) and optionally mix `DriftAudio` output (`MediaStreamAudioDestinationNode` tapped cleanly off `audio.master`).
   - Offer a clean **Record 8s Clip** control with subtle red REC pulse indicator + **DRIFT Director** presets (slow-mo `0.45x` toggle + smooth cinematic orbit/flyby framing in Photo Orbit or active flight).
3. **Tier 3 - Honest Mobile Fallback (Clean Cinema Mode)**:
   - Provide a one-tap **Cinema Mode** (`H` key or Capture menu) that hides all HUD overlays cleanly (except a subtle tap-anywhere-to-exit corner hint for 2 seconds) and optionally displays subtle 9:16 framing guides or slow-mo so constrained iOS Safari visitors can grab crisp native screen recordings with zero broken exporter errors.

### B. Playable Deep Links, Daily Seeded Route & Asynchronous Ghost Flights (`flight/daily.js`, `flight/ghost.js`, `flight/melody.js`)
1. **Daily Seeded Meridian Route (`flight/daily.js`, `?seed=YYYY-MM-DD`)**:
   - Deterministically generate one shared daily 6-gate circuit across Meridian Frontier from UTC `YYYY-MM-DD` (or an explicit `?seed=...` URL param) using a seeded PRNG - **zero punitive streak mechanics**.
   - Render the active Daily Route gates using **1-2 pooled `InstancedMesh` draw calls** (only visible when Daily Route is active, keeping baseline draw calls untouched!) with clear active-gate beacon highlight, split timer, and Flow integration.
   - Launching a Daily Route starts from a clean deterministic spawn gate; completing all 6 gates records the day's Personal Best time (`localStorage`, keyed by date) and immediately offers **"Share Ghost Challenge"** + **"Save Flight Postcard"**.
2. **Asynchronous Ghost Flights (`flight/ghost.js`, `?ghost=...`)**:
   - During a Daily Route (or manual 45s free-flight Ghost recording), sample compact quantized poses (~4-5 Hz: delta-encoded `x, y, z, yaw, pitch` + vessel trim index + finish time/date seed) and encode into a compact URL-safe base64url string (`?ghost=...`) that fits cleanly in a shareable URL with **zero server dependency**.
   - When anyone opens a `?ghost=...` link (or races their own saved local PB ghost on today's Daily Route), spawn a glowing **spectral ghost vessel** (`createShip(T, { spectral: true })` with trim-tinted ribbon trail) interpolating smoothly along the recorded spline alongside them, showing a clean live **Split Delta HUD** (`-0.42s` ahead / `+1.10s` behind) and ghost finish comparison.
3. **Shareable Sky Melodies (`flight/melody.js` + `flight/meridian.js`)**:
   - Wire a one-tap **SHARE** button right into `#melodyHud` (beside `REPLAY`) that copies/shares the canonical `?melody=<code>` deep link via `navigator.share` / clipboard + toast confirmation.
   - When a visitor opens `/exhibitions/drift/?melody=<code>`, automatically orient/highlight the Chromatic Harp, show a sleek arrival prompt (`SKY MELODY RECEIVED · PLAY & DUET`), and let them trigger replay immediately and pluck harmonies alongside the incoming phrase!

### C. Deploy-Ready Shared Sky Cloudflare Worker + Durable Object (`worker/` + `flight/presence.js` + `server/relay.mjs`)
Build the complete production-grade Shared Sky backend (respecting **ADR-011: zero user-dropped beacons**):
1. **Cloudflare Worker + SQLite Durable Object (`drift-preview/worker/`)**:
   - Create `worker/wrangler.toml`, `worker/src/index.js`, `worker/package.json`, and `worker/README.md`.
   - Use **SQLite-backed Durable Objects** (`new_sqlite_classes = ["SharedSkyRoom"]` in `wrangler.toml`, compatible with Cloudflare Workers **Free** plan) and the **WebSocket Hibernation API** (`ctx.acceptWebSocket`, `webSocketMessage`, `webSocketClose`, `webSocketError`) so idle connected clients incur zero wall-clock compute cost!
   - Partition rooms cleanly by sector (`?sector=orbit` vs `?sector=meridian`, plus optional private room code `?room=...` for friends flying together!).
   - Validate `Origin` header against configurable `ALLOWED_ORIGINS` (matching `the-second-hand-preview/worker/wrangler.toml`), enforce per-socket message rate limiting and strict JSON payload validation/clamping.
   - Persist a **verified global Signal Forge echo counter** in Durable Object SQLite storage (`CREATE TABLE IF NOT EXISTS forge_state ...`), broadcast `forge_echo` events so all connected Meridian pilots see live golden shockwaves + updated verified global count when anyone ignites the Signal Forge, and serve a lightweight `GET /health` + `GET /stats` JSON endpoint (for `#home-orbit` live pilot count peek once deployed).
2. **Protocol Upgrade in `flight/presence.js` & `server/relay.mjs`**:
   - Upgrade `server/relay.mjs` to speak the exact same Phase 3 protocol (rooms/sectors, live spectral pilots with vessel trim color sync, verified `forge_echo` broadcast + counter, zero beacons) so everything is testable locally with `npm run dev`!
   - Upgrade `flight/presence.js` to sync the pilot's active vessel trim color, support `?sector=` / `?room=`, handle `forge_echo` live shockwaves cleanly in `meridian.js` (displaying `GLOBAL ECHOES` only when connected to a live relay, and honestly displaying `LOCAL ECHOES` when solo/offline!), and expose a single clean `DEFAULT_RELAY_URL` constant (kept `null` until deployed so production has zero failed WebSocket errors).
   - Keep `flight/embed.js` + `things-unimagined/public/museum/reel/orbit-portal.js` ready to surface live pilot count cleanly via `tu:orbit:presence` when a live relay is active (no clutter when offline).
   - Document the exact 2-line CSP `connect-src` update for `things-unimagined/public/_headers` in `worker/README.md` (do not whitelist an undeployed domain prematurely, or add `media-src 'self' blob:` only if needed for local video preview).

## 4. Verification, Documentation & Handoff

1. Run `npm run build:museum` and `npm run build` in `nativesequence/drift-preview`. Verify all 5 literal rewrite strings for `things-unimagined/tools/build-preview.mjs` and run `npm run verify:discovery` in `nativesequence/things-unimagined` (`48/48` pass).
2. Visually inspect in a real headless browser across **desktop (1440x900)** and **mobile (390x844)** (including WebGL2 fallback):
   - **Capture Ladder**: Capture a real `16:9` and `9:16` PNG Flight Postcard from both `/orbit/` and `/exhibitions/drift/` and visually inspect the exported PNGs (verify non-black 3D frame, crisp Aperture typography, zero overlap); verify Cinema Mode HUD hide/restore; test `MediaRecorder` availability/fallback cleanly.
   - **Daily Route + Ghost Racing**: Start today's Daily Route, fly through gates, generate a `?ghost=...` URL, load it in a fresh page, and verify the spectral ghost vessel spawns, moves along the spline, and updates the Split Delta HUD.
   - **Shareable Melodies**: Load `/exhibitions/drift/?melody=0024445464`, verify arrival prompt + one-click Play & Duet + Share button.
   - **Live Shared Sky (2-Tab Local Relay Verification)**: Start `server/relay.mjs`, open 2 browser tabs with `?relay=ws://localhost:8000/ws`, verify spectral peer ship renders + moves in both tabs, ignite Signal Forge in Tab 1 and verify Tab 2 receives the live golden shockwave + incremented verified global count; also verify `0` console errors with NO `?relay=` param!
   - **Homepage `#home-orbit` Portal**: Verify card hides all new HUD overlays cleanly (`html.tu-window`), expands to fullscreen, and closes cleanly on `Escape`.
   - **Budgets**: Confirm `< 120` mobile draw calls, `< 250` desktop draw calls, `0` console/page/shader errors, `0` 390px HUD overlap/clipping, and verify standalone `index.html` & `surface.html`.
3. Update `HANDOFF.md` (removing the stale Phase 3 beacon reference, recording Phase 3 metrics & ADRs, and writing Phase 4 pickup instructions) and `ARCHITECTURE.md`; remove `PHASE_3_KICKOFF.md` once Phase 3 is complete so the repo stays at the 4 canonical docs.
4. Commit and push clean checkpoints on `feat/drift-phase-3` in both repositories (**do NOT push or merge to `main`**).
