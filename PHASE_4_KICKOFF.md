# Project DRIFT - Kickoff: Phase 4 (Landmarks 5 & 6, Personal Exploration Archive & First Radical Region: The Porcelain Expanse)

Phases 0, 1, 2, 3, and the live **Cloudflare Shared Sky** (`wss://drift.thingsunimagined.com/ws`) are complete and live on `main` (`nativesequence/drift-preview` at `b257b5f`, `nativesequence/things-unimagined` at `506d6f6`).

Before writing any code, read all **four canonical continuity documents** in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview):
1. [AGENTS.md](./AGENTS.md)
2. [PROJECT_DRIFT.md](./PROJECT_DRIFT.md)
3. [ARCHITECTURE.md](./ARCHITECTURE.md)
4. [HANDOFF.md](./HANDOFF.md)

Your mission in this session is to ship **Phase 4** as real, browser-verified, 10-Second-Test-worthy code across DRIFT MONOLITH (`/exhibitions/drift/`), Orbital Atlas (`/orbit/`), `#home-orbit`, standalone shells, and the live `worker/` protocol (keeping full backward compatibility with `drift.thingsunimagined.com`).

## 1. Repositories, Live References & Branch Discipline

- **DRIFT Source**: [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) - continue on branch `feat/drift-phase-4` (already branched from `main`).
  - Core modules: [flight/meridian.js](./flight/meridian.js), [flight/landmarks.js](./flight/landmarks.js), [flight/main.js](./flight/main.js), [flight/capture.js](./flight/capture.js), [flight/daily.js](./flight/daily.js), [flight/ghost.js](./flight/ghost.js), [flight/melody.js](./flight/melody.js), [flight/presence.js](./flight/presence.js), [flight/audio.js](./flight/audio.js), [flight/achievements.js](./flight/achievements.js), [flight/ship.js](./flight/ship.js), [worker/src/index.js](./worker/src/index.js), [server/relay.mjs](./server/relay.mjs).
- **Museum Integration**: [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined) - create matching branch `feat/drift-phase-4` off `main`.
  - Preserve [public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers) (scoped `wss://drift.thingsunimagined.com` CSP), [public/museum/reel/orbit-portal.js](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/reel/orbit-portal.js), [tools/build-preview.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/build-preview.mjs), and `npm run verify:discovery` (`48/48` pass).
- **Live References**: https://thingsunimagined.com/, https://thingsunimagined.com/orbit/, https://thingsunimagined.com/exhibitions/drift/, https://drift.thingsunimagined.com/health.
- **Hard Rule**: Never push or merge to `main` (production) without explicit owner approval. Never touch `nativesequence/mote` or `nativesequence/native-sequence`. Honor **ADR-011 (zero user-dropped beacons)**.

## 2. Non-Negotiable Guardrails & Budgets

- **Draw-Call Budgets**: Stay strictly `< 120` mobile and `< 250` desktop across every state (Meridian baseline is currently `71` mobile / `96` desktop; Orbital Atlas is `65` mobile / `166` desktop). Keep **The Porcelain Expanse** world group `visible = false` while in Meridian (and vice versa) so switching regions adds **zero idle draw-call bloat** and renders The Porcelain Expanse at `< 55` draw calls on mobile!
- **WebGPU + WebGL2 TSL Parity**: Author all new shaders in Three.js TSL (`three/tsl`) with NaN-safe `pow(max(..., float(0.0001)), ...)` guards; zero compute-only visuals without fallback; zero console, page, or shader errors.
- **Live Relay & Offline Safety**: Production connects to `wss://drift.thingsunimagined.com/ws` by default; pass `?relay=off` or local `?relay=ws://127.0.0.1:8000/ws` during headless verification. Any new optional field in `forge_echo` (for example `sig`) must be strictly sanitized and backward-compatible in both `worker/src/index.js` and `server/relay.mjs`.
- **Museum Invariants**: Source-only edits -> `npm run build:museum` + `npm run build`; preserve `window.__tuOrbit`, `html.tu-window`, `body.cinema-mode`, literal rewrite strings (`/exhibitions/drift/?entry=descent`, `/orbit/?entry=ascent`), `The Aperture` font block, `parentOrganization` JSON-LD, zero em dashes (`-` only), epistemic honesty, and `0` clipping/overlap at `390px` mobile.

## 3. Phase 4 Deliverables (Ship All of These)

### A. Landmark 5 & 6 Transformations (`flight/landmarks.js`, `flight/meridian.js`, `flight/audio.js`, `worker/src/index.js`, `server/relay.mjs`)
Extract Landmarks 5 & 6 out of `flight/meridian.js` into clean modular builders (`createForgeSystem` and `createArenaSystem` in `flight/landmarks.js` or a focused companion module) using merged geometry + `InstancedMesh` pools:

1. **Landmark 5 - Signal Forge Citadel (Southeast, `FORGE_POS`) -> Generative Light-and-Sound Sculpture Hearth**:
   - Rebuild the Forge into a monumental **obsidian, champagne-brass, and matte Bone-porcelain orbital kiln** with TSL luminous hearth ripples and a hovering sculptural loom.
   - Add a restrained, tactile **Generative Signature Composer** (surfaced cleanly when near the Forge via contextual quick-cycle chips or Forge dialog, zero permanent HUD clutter): pick **Form** (`Helix` / `Crown` / `Lattice`), **Chord** (`C Lydian` / `D Dorian` / `A Aeolian`), and **Palette** (`Solar Gold` / `Porcelain Cyan` / `Signal Lime`).
   - Forging launches a rising **generative light sculpture** (pooled `InstancedMesh` harmonic ribbons/polyhedra spiraling upward along the Forge spire for 12s) with a bespoke multi-voice harmonic bloom in `flight/audio.js`, saves the signature to the visitor's Personal Archive, and broadcasts the optional compact `sig` payload over `forge_echo` (`worker/src/index.js` + `server/relay.mjs` + `flight/presence.js`) so other live pilots see **your exact forged sculpture bloom across the Shared Sky**!
   - Preserve honest `LOCAL ECHOES` offline vs verified `GLOBAL ECHOES` online (ADR-004).

2. **Landmark 6 - Sentinel Kinetic Arena (Southwest, `ARENA_POS`) -> Kinetic Precision Playground**:
   - Honor `PROJECT_DRIFT.md` Section 06 ("Avoid allowing conventional combat to dominate DRIFT's identity"): evolve the Arena from a passive drone shooter into a **sculptural kinetic precision stadium** where both pure-flight explorers and combat pilots thrive:
     - **Kinetic Precision Ring Gates** (1-2 pooled `InstancedMesh` draw calls) weaving graceful high-speed drift arcs through the Arena; flying through a gate boosts Flow and discharges a pulse toward nearby drones/cores.
     - **Reactive Kinetic Drones** (merged/instanced sleek obsidian-and-coral silhouettes): evade dynamically across escalating waves, introduce a golden-halo **Sovereign Resonator** lead unit on wave 3+, and can be neutralized by **either** precision Drift/near-miss fly-through pulse **or** plasma cannons / homing missiles.
     - **Chain-Reaction Physics**: Detonating volatile plasma cores launches a visible pooled shockwave ring that chains neighboring cores AND flips nearby kinetic rings into temporary gold overdrive.

### B. Local-First Personal Exploration Archive (`flight/archive.js`) - Shared Across `/orbit/` & `/exhibitions/drift/`
Build a beautifully curated, museum-grade **Exploration Archive** modal (`J` key or clean `ARCHIVE` entry inside Atlas & Sector dialogs - zero extra clutter on the 390px top HUD bar):
- **Storage Architecture**: Local-first (`localStorage` JSON index for structured records + lightweight guarded `IndexedDB` blob store for up to 12 small Flight Postcard preview thumbnails with graceful `localStorage`-only fallback if IndexedDB is unavailable).
- **Five Curated Archive Tabs/Sections** (all real, measured/recorded visitor activity - zero fabricated data):
  1. **Discoveries & Passport**: Tracked Meridian landmarks, triggered spectacles (*The Shattering*, *Gravitational Reassembly*, *340+ m/s Singularity Slingshot*, *Resonance Overdrive*, *The Porcelain Expanse Awakening*), and Orbital Atlas Museum Passport stamps (`000`-`005`).
  2. **Daily Routes & Ghosts**: Personal Best times per UTC date + saved ghost codes with one-click **Race Ghost** and **Copy Challenge Link** (`?ghost=...`).
  3. **Sky Melodies**: Saved/received Chromatic Harp phrases with note names, date, one-click **Replay at Harp**, and **Copy `?melody=` Link**.
  4. **Forged Signals**: History of your composed Signal Forge sculptures with one-click **Equip Signature** to re-forge at the Citadel.
  5. **Postcards**: Recently captured Flight Postcards (timestamp, location, peak speed, Flow/region tag, thumbnail preview when available) + one-click re-download and an honest **Clear Local Archive** privacy control.
- Wire `flight/capture.js`, `flight/daily.js`, `flight/melody.js`, `flight/achievements.js`, and `flight/meridian.js` / `flight/main.js` to record entries seamlessly into `ExplorationArchive`.

### C. First Radical Tier-2 Visual Region Commission: *The Porcelain Expanse* (`flight/porcelain.js`)
Deliver the signature Phase 4 artistic leap from `PROJECT_DRIFT.md` Section 05 (*"Develop entirely different environmental aesthetics rather than recoloring the same world"*):

1. **Seamless Threshold Portal (Zero Page Reload)**:
   - Place a striking **Ivory Aperture Threshold Arch** at a clear scenic coordinate in Meridian Frontier (also selectable directly from Sector Map as `07 · THRESHOLD · THE PORCELAIN EXPANSE` and accessible via `?region=porcelain` deep link!).
   - Flying through the Threshold (or selecting Enter) triggers a crisp 0.9s **Bone-Porcelain Aperture Veil** transition (`#shroud` variant) and swaps `meridianWorldGroup.visible = false` <-> `porcelainWorldGroup.visible = true` instantaneously in the same WebGPU/WebGL2 scene!
   - Include a clear luminous **Meridian Return Aperture** inside The Porcelain Expanse (plus a one-click "Return to Meridian Frontier" row in Sector Map) so pilots flow freely back and forth.
   - Note: Daily Route and Sentinel combat pause cleanly if entering The Porcelain Expanse; Shared Sky switches cleanly to `sector=porcelain` (or stays cleanly isolated so Meridian peers don't clip through porcelain arches - add `'porcelain'` to `VALID_SECTORS` in `worker/src/index.js` and `server/relay.mjs`!).

2. **Unmistakable Museum-Grade Aesthetic (Bone `#F1EEE7` / Ink `#11110F` / Stone `#96958C` / Signal `#C7DA58`)**:
   - **TSL Warm Ivory Sky Dome**: Luminous porcelain atmospheric gradient (warm Bone `#F1EEE7` horizon, soft alabaster `#DED8CA` mid-sky, pale champagne zenith, drifting mineral dust strata) paired with shifted studio lighting (`HemisphereLight` + crisp directional sun) and soft warm ivory depth fog so **every frame looks like an architectural gallery film** - completely unlike dark outer space!
   - **Monumental Scale Ceramic Megastructures (`InstancedMesh`, <= 8 draw calls total)**:
     - Colossal floating **fluted ivory monolith colonnades**, sweeping **cantilevered ceramic arches** too large for one frame, tilted **monumental porcelain rings**, and suspended **matte-obsidian & champagne-brass plumb pendulums** gently swaying in slow harmonic resonance.
     - Custom TSL ceramic material accents: subtle Stone micro-veining, warm Fresnel porcelain sheen, and dormant **gold-and-Signal (`#C7DA58`) filigree veins** controlled by a shared `uPorcelainAwaken` uniform!
   - **Distinct Physical Law - Low-Gravity Acoustic Drift**:
     - Silkier low-drag zero-G glide with gentle ascending harmonic thermal drafts inside the colossal ceramic arches and zero weapons clutter (combat buttons cleanly yield to calm exploration / Capture / Drift / Warp while inside The Porcelain Expanse, restoring automatically on return to Meridian!).
   - **Distinct Generative Soundscape (`flight/audio.js`)**:
     - Warm minimalist acoustic palette: soft resonant porcelain bell chimes, airy open-fifth harmonic drones, and deliberate quiet stillness between arches.
   - **Signature Interactive Discovery & Cosmetic Unlock**:
     - **The Three Resonance Arches**: Gently flying through 3 monumental ivory resonance arches awakens luminous gold-and-Signal filigree veins across the entire Expanse (`uPorcelainAwaken` `0 -> 1`), triggers an uplifting ceramic harmonic chord cascade, records **"The Porcelain Expanse Awakened"** in the Exploration Archive, and unlocks an exclusive **`Porcelain Ceramic` Vessel Trim** (matte Bone `#F1EEE7` hull accents, Ink `#11110F` detail contrast, Signal `#C7DA58` plasma glow & alabaster-gold contrails) usable across The Porcelain Expanse, Meridian Frontier, and Orbital Atlas!
   - **Full Capture Ladder Compatibility**: PNG Flight Postcards (`16:9` & `9:16`), 8s Clips, DRIFT Director, and Clean Cinema Mode work seamlessly inside The Porcelain Expanse (stamping `THE PORCELAIN EXPANSE` on postcards!).

## 4. Verification, Documentation & Handoff

1. Run `npm run build:museum` and `npm run build` in `nativesequence/drift-preview`. Verify `node --check worker/src/index.js`, all literal rewrite strings required by `things-unimagined/tools/build-preview.mjs`, and `npm run verify:discovery` (`48/48` pass) + `npm run check:journal` in `nativesequence/things-unimagined`.
2. Visually inspect in a real headless browser across **desktop (1440x900)** and **mobile (390x844)** (WebGL2 fallback, testing with `?relay=off` AND local 2-tab `server/relay.mjs`):
   - **Landmark 5 (Signal Forge)**: Open composer, pick custom Form/Chord/Palette, forge sculpture, verify rising instanced light sculpture + 2-tab live broadcast of custom `sig` + honest `LOCAL` vs `GLOBAL` count.
   - **Landmark 6 (Sentinel Kinetic Arena)**: Verify kinetic precision rings, reactive drone evasion, non-combat near-miss/ring disarm AND weapon clear, Sovereign Resonator wave escalation, and chain-core shockwave.
   - **Personal Exploration Archive**: Trigger discoveries, save a melody/daily PB/forged signal/postcard, open Archive dialog in both `/exhibitions/drift/` and `/orbit/`, verify entries persist across reload, and test Clear Archive.
   - **The Porcelain Expanse**: Fly through the Meridian Threshold (and test `?region=porcelain`), visually inspect desktop + mobile screenshots (verify warm Bone/ivory gallery aesthetic, colossal ceramic arches, awakening of all 3 Resonance Arches, `Porcelain Ceramic` trim unlock, Flight Postcard PNG from inside The Porcelain Expanse, and clean return to Meridian Frontier with zero draw-call leak!).
   - **Homepage `#home-orbit` Portal & Standalone Shells**: Verify card preview hides all HUD cleanly (`html.tu-window`), expands cleanly, closes on `Escape`, and standalone `index.html` / `surface.html` load cleanly.
   - **Budgets**: Confirm `< 120` mobile draw calls (`< 60` inside Porcelain Expanse), `< 250` desktop draw calls, `0` console/page/shader errors, and `0` 390px mobile HUD clipping/overlap.
3. Update `HANDOFF.md` (recording Phase 4 ADRs, measured baselines, and Phase 5 pickup instructions) and `ARCHITECTURE.md`; remove `PHASE_4_KICKOFF.md` once Phase 4 is complete so the repo returns to the 4 canonical continuity documents.
4. Commit and push clean checkpoints on `feat/drift-phase-4` in both repositories (**do NOT push or merge to `main`**).
