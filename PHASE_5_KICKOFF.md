# Project DRIFT - Kickoff: Phase 5 (The Ink Sea, 3 Unlockable Vessel Hulls, Shareable Passport Sheet, Fresh Museum Media & Exhibition 002 Opening)

Phases 0, 1, 2, 3, 4, and the live Cloudflare Shared Sky (`wss://drift.thingsunimagined.com/ws`, protocol v4) are complete and live on `main` (`nativesequence/drift-preview` at `ed69924`, `nativesequence/things-unimagined` at `ae4409c`).

Before writing any code, read all **four canonical continuity documents** in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview):
1. [AGENTS.md](./AGENTS.md)
2. [PROJECT_DRIFT.md](./PROJECT_DRIFT.md)
3. [ARCHITECTURE.md](./ARCHITECTURE.md)
4. [HANDOFF.md](./HANDOFF.md)

**OWNER SCOPE NOTE:** **Do NOT implement Gamepad API support in Phase 5** - the owner explicitly deferred gamepad support to a future pass.

Your mission in this session is to deliver **Phase 5: The Flagship Finish** - completing Things Unimagined's **Cosmos / Bone / Ink** spatial triptych with *The Ink Sea*, introducing 3 distinct unlockable sculptural vessel hulls synced across all surfaces and live peers, adding a viral one-tap **Museum Passport Collector Sheet**, polishing accessibility/reduced-motion, refreshing DRIFT's stale homepage/catalogue preview media & OG cards, and graduating Exhibition `002` **DRIFT MONOLITH** cleanly from `Preview` to `Open` across the museum.

## 1. Repositories, Live References & Branch Discipline

- **DRIFT Source**: [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) - continue on branch `feat/drift-phase-5` (already branched from `main`).
  - Core modules: [flight/meridian.js](./flight/meridian.js), [flight/porcelain.js](./flight/porcelain.js), [flight/main.js](./flight/main.js), [flight/ship.js](./flight/ship.js), [flight/achievements.js](./flight/achievements.js), [flight/archive.js](./flight/archive.js), [flight/capture.js](./flight/capture.js), [flight/audio.js](./flight/audio.js), [flight/presence.js](./flight/presence.js), [worker/src/index.js](./worker/src/index.js), [server/relay.mjs](./server/relay.mjs).
- **Museum Integration**: [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined) - create matching branch `feat/drift-phase-5` off `main`.
  - Check [public/museum/catalogue.json](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/catalogue.json), [public/museum/catalogue/catalogue.js](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/catalogue/catalogue.js), [public/exhibitions/index.html](https://github.com/nativesequence/things-unimagined/blob/main/public/exhibitions/index.html), [public/index.html](https://github.com/nativesequence/things-unimagined/blob/main/public/index.html), [public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers), [tools/build-discovery.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/build-discovery.mjs), [tools/generate-og-cards.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/generate-og-cards.mjs), and [tools/build-preview.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/build-preview.mjs).
- **Live References**: https://thingsunimagined.com/, https://thingsunimagined.com/orbit/, https://thingsunimagined.com/exhibitions/drift/, https://thingsunimagined.com/exhibitions/drift/?region=porcelain, https://drift.thingsunimagined.com/health.
- **Hard Rule**: Never push or merge to `main` (production) without explicit owner approval. Never touch `nativesequence/mote` or `nativesequence/native-sequence`. Honor **ADR-011 (zero user-dropped beacons)**.

## 2. Non-Negotiable Guardrails & Budgets

- **Draw-Call Budgets**: Stay strictly `< 120` mobile and `< 250` desktop across every region and state. Follow `flight/porcelain.js`'s zero-reload `WorldGroup` pattern (`inkWorldGroup.visible = false` when outside *The Ink Sea* -> `0` idle draws; `< 55` total draw calls inside *The Ink Sea* on desktop and mobile!).
- **WebGPU + WebGL2 TSL Parity**: Author all new shaders in Three.js TSL (`three/tsl`) with NaN-safe `pow(max(..., float(0.0001)), ...)` guards; zero compute-only visuals without fallback; zero console, page, or shader errors.
- **Shared Sky Backward Compatibility**: Any protocol v5 additions (`'ink'` sector + optional `hull` index on `hello`/`pose`) must be strictly sanitized and 100% backward-compatible with live v4 Worker/clients until promoted.
- **Museum Invariants**: Always build via `npm run build:museum` and `npm run build`; preserve `window.__tuOrbit`, `html.tu-window`, `body.cinema-mode`, all 9 literal rewrite strings in `tools/build-preview.mjs`, `The Aperture` font block, `parentOrganization` JSON-LD, strict scoped CSP in `_headers`, zero em dashes (`-` only), epistemic honesty, `0` clipping/overlap at `390px` mobile, and `48/48` `npm run verify:discovery` pass.

## 3. Phase 5 Deliverables (Ship All of These)

### A. Second Radical Tier-2 Visual Region: *The Ink Sea* (`flight/inksea.js`, `?region=ink`)
Complete Things Unimagined's **Cosmos (Meridian Frontier) / Bone (The Porcelain Expanse) / Ink (The Ink Sea)** visual triptych:
1. **Seamless Zero-Reload Threshold Portal**:
   - Place a stark matte-obsidian **Ink Aperture Threshold** in Meridian Frontier (clear of existing landmarks and the Porcelain Threshold; selectable via Sector Map `08 · THRESHOLD · THE INK SEA` and `?region=ink` deep link) behind a dramatic 0.9s `#shroud.ink` calligraphic monochrome veil.
   - Cleanly swap `meridianWorldGroup.visible`, `porcelainWorldGroup.visible`, and `inkWorldGroup.visible` (`0` idle draw calls when inactive; `< 55` total draw calls inside *The Ink Sea* on both desktop and mobile).
   - Provide a luminous chalk-and-gold **Meridian Return Aperture** inside *The Ink Sea* (plus Sector Map return).
2. **Sumi-e Calligraphic Monochrome Aesthetic**:
   - **TSL Living Liquid-Ink Ocean Plane**: Vast dark lacquered ink surface below the flight lane with vertex-displaced slow swells, specular obsidian wet sheen, chalk-white sumi foam crest ridges, and a live ship-proximity ripple/calligraphy wake driven by `uShipPos`, `uShipSpeed`, and `uInkAwaken`!
   - **TSL Rice-Paper & Sumi-Wash Sky Dome**: High-contrast misty pale-silver horizon (`#D7D5CE`) sweeping into expressive charcoal ink-wash zenith clouds, paired with dramatic directional silhouette lighting and misty silver-slate fog.
   - **Monumental Calligraphic Architecture (`InstancedMesh`, <= 8 draw calls)**: Colossal rising brushed-obsidian stelae, sweeping curved ink-stroke torii gates, floating ink-drop monoliths, and shimmering silver-white ink mist particles.
3. **Distinct Physical Law - Sea-Skimming Ink Wake & Brushstroke Surge**:
   - Soft non-punitive floor cushion just above the ink ocean (`y >= 4.5 m`) so pilots can skim thrillingly close to the liquid waves.
   - Skimming low (`y < 22 m` at speed) launches pooled `InstancedMesh` **liquid-ink & chalk-foam spray plumes**, builds a smooth **Brushstroke Surge** speed boost (`audio.inkSkim()`), and intensifies vessel contrails into crisp high-contrast calligraphic ribbons.
   - Combat buttons (`FIRE`, `MISSILE`) hide cleanly inside *The Ink Sea* (calm expressive flight, Drift, Warp, Capture), restoring automatically on return to Meridian.
4. **Distinct Generative Soundscape (`flight/audio.js`)**:
   - Deep bowed low-cello harmonic drone (`audio.update()` ink mode), resonant taiko / liquid-drop overtones on sea skims and gate passes (`audio.inkGate()`), and quiet wind stillness at high altitude.
5. **Signature Interactive Discovery & Unlocks**:
   - **The Three Calligraphic Seals (Monumental Ink Gates)**: Skimming through 3 monumental calligraphic gates awakens luminous silver-white & Signal (`#C7DA58`) sumi brushwork veins across the sea and stelae (`uInkAwaken` `0 -> 1`), logs `"The Ink Sea Awakened"` in the Personal Exploration Archive, and unlocks BOTH the exclusive **`Sumi Obsidian` Vessel Trim** (lacquer Ink `#11110F` + silver-white contrast + Signal `#C7DA58` spark + monochrome brush contrails) AND the **`Calligrapher Dart` Vessel Hull**!
   - Full Capture Ladder parity (`16:9` & `9:16` PNG Postcards stamped `THE INK SEA`, 8s clips, Cinema Mode).
6. **Shared Sky Protocol v5 (`worker/src/index.js`, `server/relay.mjs`, `flight/presence.js`)**:
   - Add `'ink'` to `VALID_SECTORS` (`orbit`, `meridian`, `porcelain`, `ink`), report `ink` pilot count in `/stats`, bump `/health` `protocol: 5`, and pass sanitized `hull` (`0|1|2`) on `hello`/`pose` so live spectral peers render each other's unlocked spacecraft silhouettes!

### B. 3 Distinct Unlockable Sculptural Vessel Hulls (`flight/ship.js`, `flight/achievements.js`, `flight/main.js`, `flight/meridian.js`, `flight/presence.js`)
Upgrade spacecraft identity beyond color re-tints into **3 bespoke procedural architectural silhouettes** (persisted in `localStorage` `tu-drift-hull-v1`, sharing `applyVesselTrim`, thruster flames, strobes, wingtip anchor positions, and contrails across `/orbit/`, Meridian, Porcelain Expanse, Ink Sea, and live Shared Sky peers):
1. **`interceptor` - Meridian Interceptor** (Default unlocked): The signature faceted obsidian-and-brass lifting-body delta.
2. **`glider` - Porcelain Glider** (Unlocked by awakening *The Porcelain Expanse*): Sweeping crescent acoustic manta wings, elongated sculpted spine, twin angled ceramic stabilizers, and wide graceful wingtip contrail anchors.
3. **`dart` - Calligrapher Dart** (Unlocked by awakening *The Ink Sea*): Razor-thin architectural needle fuselage encircled by a tilted gyroscopic brass stabilizer ring and focused twin tail ion plumes.
- Add a crisp **Vessel Architecture (Hull)** selector right alongside Vessel Trims in both `/exhibitions/drift/` (Achievements & Vessel dialog) and `/orbit/` (Trim & Passport dialog) with instant live hull hot-swap (`0` page reload, clean disposal/reuse, zero draw-call leak!).

### C. Shareable Museum Passport Collector Sheet (`flight/capture.js`, `flight/archive.js`)
Add a viral, one-tap **Export Passport Sheet** feature inside the Personal Exploration Archive (`16:9` `1600x900` and `9:16` `900x1600` PNG via `navigator.share({ files })` or PNG download, 100% cross-browser incl. iOS Safari):
- Renders an editorial Things Unimagined museum collector pass on an offscreen 2D canvas using loaded `The Aperture` display typography, Ink/Bone/Signal/Brass museum design language, and the exact Aperture emblem:
  - Active Vessel Hull silhouette icon + equipped Trim swatch,
  - All **6 Museum Passport Stamps** (`000` MOTE, `001` FROM WITHIN, `002` DRIFT MONOLITH, `003` MENISCUS, `004` THE LIVING ENCYCLOPEDIA, `005` THE SECOND HAND - stamped bright when docked, restrained archival outline when unvisited),
  - **Three Realms Awakened** crest (*Meridian Frontier*, *The Porcelain Expanse*, *The Ink Sea*),
  - Verified local records: Flow PB, Best Daily Route time, Sky Melody note staff (if recorded), Forged Signals count, Discoveries `N/16`, and `thingsunimagined.com/orbit/` mark.

### D. Accessibility Polish, Refreshed Museum Media & Exhibition `002` Graduation (`Preview` -> `Open`)
1. **Accessibility & Reduced Motion (NO Gamepad API per owner direction)**:
   - Respect `prefers-reduced-motion: reduce` (dampen camera impact shake, snap-out FOV kick, and navigation strobe pulse cleanly without disabling flight).
   - Verify keyboard focus & `Tab` / `Escape` / `Enter` usability across Archive, Capture Studio, Atlas, Sector Map, and Vessel dialogs.
2. **Refresh Stale Museum Media & Social OG Cards (`things-unimagined`)**:
   - Inspect existing dimensions/encoding of the pre-Phase-1 assets first, then recapture crisp, compact Phase 5 visuals directly from the running builds (keeping video files nimble `~250-500 KB` so `tools/build-preview.mjs` stays fast):
     - `public/museum/reel/assets/orbit/orbit-window.mp4` + `orbit-window.webp` (8s pre-launch `/orbit/` loop showing the live Phase 5 Orbital Atlas & MOTE/exhibition signatures, HUD hidden via `html.tu-window`)
     - `public/media/exhibits/drift-thumb.webp` + `drift-preview.mp4` (showcasing Phase 5 DRIFT MONOLITH / Meridian + Porcelain/Ink contrast for the homepage 3D Catalogue card)
     - `public/media/og/drift.jpg` + `public/media/og/orbit.jpg` (`1200x630`, using/updating `tools/generate-og-cards.mjs` if applicable so brand consistency stays exact)
3. **Graduate Exhibition `002` DRIFT MONOLITH from `Preview` -> `Open` & Remove Stale Beacon Copy**:
   - Update Exhibition `002` (`tu-002`) status from `"preview"` to `"open"` in `things-unimagined/public/museum/catalogue.json` (leave `003` MENISCUS as `"preview"` untouched!).
   - Clean up stale `"persistent orbital beacons"` and `"Preview"` copy across **live** museum pages & metadata (preserve historical dated Journal 004 prose as an archival record):
     - `drift-preview/web/museum/drift/index.html` (wall text, meta, JSON-LD) -> rebuild via `npm run build:museum`
     - `things-unimagined/public/exhibitions/drift/index.md`
     - `things-unimagined/public/exhibitions/index.html` & `public/exhibitions/index.md`
     - `things-unimagined/public/museum/catalogue/catalogue.js` (`tu-002` description)
     - `things-unimagined/public/index.html` & `public/index.md` (wherever `002` status/description appears)
     - Regenerate discovery artifacts via `npm run build:discovery` (syncing `llms.txt`, `llms-full.txt`, `manifest.discovery.json`, `sitemap.xml`) and run `node tools/module-graph.mjs` if needed.

## 4. Verification, Documentation & Handoff

1. Run `npm run build:museum` and `npm run build` in `nativesequence/drift-preview`. Verify `node --check worker/src/index.js`, all 9 literal rewrite strings in `things-unimagined/tools/build-preview.mjs`, `npm run verify:discovery` (`48/48` pass), and `npm run check:journal` in `nativesequence/things-unimagined`.
2. Visually inspect in a real headless browser across **desktop (1440x900)** and **mobile (390x844)** (WebGL2 fallback, testing `?relay=off` AND local 2-tab `server/relay.mjs` v5):
   - **The Ink Sea**: Enter via Meridian Threshold and `?region=ink`; visually inspect desktop + mobile screenshots (verify liquid-ink wave swells, rice-paper sky, sea-skimming spray & surge, awakening `3/3` Ink Seals -> `Sumi Obsidian` trim + `Calligrapher Dart` hull unlock, Flight Postcard PNG stamped `THE INK SEA`, clean return to Meridian with `0` draw-call leak, `< 55` draw calls inside *The Ink Sea*).
   - **3 Sculptural Vessel Hulls**: Hot-swap between `Meridian Interceptor`, `Porcelain Glider`, and `Calligrapher Dart` in both `/exhibitions/drift/` and `/orbit/`, visually inspect all 3 hulls, verify persistence across reload, and verify 2-tab Shared Sky v5 syncs peer `hull` + `sector: 'ink'` cleanly.
   - **Shareable Museum Passport Sheet**: Export both `16:9` and `9:16` Passport PNGs from the Exploration Archive and visually inspect the rendered PNGs (verify crisp Aperture emblem/typography, stamps, realm crests, zero text overlap).
   - **Refreshed Media, `#home-orbit`, Reduced Motion & Standalone**: Visually inspect updated `drift-thumb.webp`, `orbit-window.webp`, `og/drift.jpg`, `og/orbit.jpg`, homepage `#home-orbit` live portal (card hide, fullscreen expand, Escape close), `prefers-reduced-motion: reduce`, and standalone `index.html` / `surface.html`.
   - **Budgets**: Confirm `< 120` mobile draw calls (`< 55` in Porcelain & Ink Sea), `< 250` desktop draw calls, `0` console/page/shader errors, and `0` 390px HUD clipping/overlap.
3. Update `HANDOFF.md` (Phase 5 ADRs, measured baselines, post-Phase-5 launch notes) and `ARCHITECTURE.md`; remove `PHASE_5_KICKOFF.md` once Phase 5 is complete so the repo returns to the 4 canonical continuity documents.
4. Commit and push clean checkpoints on `feat/drift-phase-5` in both repositories (**do NOT push or merge to `main`**).
