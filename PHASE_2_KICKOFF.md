# Project DRIFT - Kickoff: Phase 2 (Showpiece Landmarks, Emergent Physics & Camera Craft)

Phase 0 and Phase 1 are complete and merged on `main` (`nativesequence/drift-preview` at `4daae97`, `nativesequence/things-unimagined` at `5fe4b6b`).

Before writing any code, read all **four canonical continuity documents** in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview):
1. [AGENTS.md](./AGENTS.md)
2. [PROJECT_DRIFT.md](./PROJECT_DRIFT.md)
3. [ARCHITECTURE.md](./ARCHITECTURE.md)
4. [HANDOFF.md](./HANDOFF.md)

Your mission in this session is to ship **Phase 2: Showpiece Landmarks & Emergent Interaction** as real, browser-verified code passing the **5-Second Recognizability Test** and **10-Second Scroll-Stop Test** (`PROJECT_DRIFT.md` Section 02) across both DRIFT MONOLITH (`/exhibitions/drift/`) and Orbital Atlas (`/orbit/`), while staying strictly inside our mobile and desktop draw-call budgets.

## 1. Repositories, Live References & Branch Discipline

- **DRIFT Source**: [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) - continue on branch `feat/drift-phase-2` (already branched from `main`).
  - Core modules: [flight/meridian.js](./flight/meridian.js), [flight/main.js](./flight/main.js), [flight/kinematics.js](./flight/kinematics.js), [flight/camera.js](./flight/camera.js), [flight/hud.js](./flight/hud.js), [flight/audio.js](./flight/audio.js), [flight/ship.js](./flight/ship.js), [flight/achievements.js](./flight/achievements.js), [flight/atlas.js](./flight/atlas.js), [flight/embed.js](./flight/embed.js).
- **Museum Integration**: [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined) - create matching branch `feat/drift-phase-2` off `main`.
  - Check [public/museum/reel/orbit-portal.js](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/reel/orbit-portal.js), [public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers), and [tools/build-preview.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/build-preview.mjs).
- **Live References**: https://thingsunimagined.com/, https://thingsunimagined.com/orbit/, https://thingsunimagined.com/exhibitions/drift/.
- **Hard Rule**: Never push or merge to `main` (production) without explicit owner approval. Never touch `nativesequence/mote` or `nativesequence/native-sequence`.

## 2. Non-Negotiable Guardrails & Budgets

- **Draw-Call Ceiling Is Tight on Mobile**: Phase 1 ended at `87` draw calls mobile (`< 120` budget -> **~33 draw calls headroom**) and `123` max desktop (`< 250`) on `/exhibitions/drift/`, and `66` mobile / `178` desktop on `/orbit/`. Build every Phase 2 spectacle using **`InstancedMesh` pools, shared geometries, and TSL procedural shaders** so mobile stays strictly `< 120` and desktop `< 250` even mid-spectacle.
- **Modular Code Hygiene**: `flight/meridian.js` is already ~70 KB; extract cohesive Phase 2 subsystems cleanly (for example `flight/melody.js`, `flight/haptics.js`, or focused landmark helper modules) instead of bloating one file.
- **WebGPU + WebGL2 Parity**: Author all new shaders in Three.js TSL (`three/tsl`) so they compile cleanly to both WGSL and GLSL with zero console/shader warnings and no WebGPU-only black screens.
- **Preserve All Museum Invariants**: Never hand-edit bundled `orbit.js` / `meridian.js` (always build via `npm run build:museum` and verify `npm run build`); preserve `window.__tuOrbit`, `html.tu-window`, `#home-orbit` fullscreen expand/Escape, literal rewrite strings (`/exhibitions/drift/?entry=descent`, `/orbit/?entry=ascent`), `The Aperture` font block, strict `'self'` CSP, zero em dashes (`-` only), and epistemic honesty.

## 3. Phase 2 Deliverables (Ship All of These)

### A. Landmark 1 - DRIFT MONOLITH Transformation ("The Shattering")
Upgrade the Origin `DRIFT` letters (`DRIFT_POS`) from simple block boxes into an unmistakable sculptural centerpiece:
- **Ceramic & Champagne-Brass Architecture**: Give the monolith matte Bone-porcelain faces, beveled champagne-brass structural ribs, and a **luminous interior core** revealed when letters fracture.
- **Instanced Architectural Debris Shards**: When rammed, blasted, or hit by a missile/shockwave, fracture each letter into pooled `InstancedMesh` architectural shards (1-2 draw calls total) that tumble with zero-G physics, catch directional rim light, and emit warm ceramic/gold sparks without spiking draw calls.
- **Gravitational Reassembly**: Add a dramatic magnetic **Gravitational Reassembly** sequence (triggerable via `R` key, Sector Map "Reform Monolith", or automatically after sustained scatter when the pilot flies back near Origin) where scattered shards and letter frames spiral back together along glowing resonance arcs with a rising harmonic swell in `flight/audio.js`.
- **Interior Passage Reward**: Flying cleanly through the fractured monolith core or between reassembling frames grants a Flow burst + near-miss audio surge.

### B. Landmark 2 - Chromatic Harp Transformation ("The Cosmic Orchestra")
Turn the East Chromatic Harp (`HARP_POS`) into a monumental playable sky instrument:
- **TSL Resonant Laser Strings**: Upgrade the 7 strings with TSL wave-vibration shaders (frequency-dependent standing-wave oscillation and luminance bloom along the string length when plucked).
- **Expanding Frequency Shockwaves**: Plucking a string launches a pooled radial harmonic ring expanding outward in that note's spectral color (single `InstancedMesh` / pooled ring budget) plus warm multi-oscillator **harmonic chord accompaniment** in `flight/audio.js` (root + fifth + shimmer overtone, stereo-panned by flyby side).
- **Flight-Path Melody Capture (`flight/melody.js`)**: Automatically capture the pilot's recent plucked notes (up to 16 notes with relative timing) into a compact deterministic string format (`?melody=...` codec ready for Phase 3 sharing), show a subtle non-intrusive HUD prompt when a phrase (>= 4 notes) is composed, and allow one-click **Replay Melody** (playing back the sequence visually and audibly along the Harp strings).

### C. Landmark 3 - Singularity Slingshot Transformation ("The Fold")
Elevate the West Singularity (`SINGULARITY_POS`) into an unforgettable high-speed spectacle:
- **TSL Gravitational Lensing Rim & Accretion Depth**: Add a custom TSL gravitational-lensing photon-ring / spacetime-warp halo around the event horizon plus richer animated multi-band accretion flow that works cleanly on both WebGPU and WebGL2 (no expensive mobile multi-pass FBO cost).
- **Curved Orbital Slingshot Physics**: Replace the simple distance trigger with genuine **tangential orbital acceleration**: entering the gravity well pulls the craft along a curved arc around the event horizon; holding **Drift** or skimming tighter (`66 m`-`135 m`) charges a live **Slingshot Overdrive** meter that fires you out along your exit tangent at up to **`340-360 m/s`** with a golden-cyan plasma wake, dramatic FOV punch, and tidal camera pull.
- **Gravitational Audio Warp**: Add smooth Doppler / gravitational pitch-bend and low-pass resonance sweep in `flight/audio.js` as you dive into the well and snap past periapsis.

### D. Landmark 4 - Prism Observatory & Cross-Landmark Emergent Overdrive ("The Awakening")
Turn the Deep North Prism Observatory (`PRISM_POS`) into a sector-wide physical catalyst:
- **Optical Refraction & Spectral Dispersion**: Upgrade the central prism crystal and 3 mirror satellites with TSL iridescent/refractive Fresnel surfaces and multi-hue spectral dispersion sub-beams when each mirror locks in.
- **Emergent Sector-Wide Resonance Overdrive (60 seconds)**: Completing all 3 mirror alignments triggers **Resonance Overdrive** across all of Meridian Frontier:
  - Smoothly shifts the TSL nebula sky dome (`uniform` overdrive factor) toward luminous champagne-gold and crystalline cyan;
  - Supercharges all 10 **Slipstream Boost Rings** (stronger boost surge, pulsing golden aura, wider resonance catch);
  - Doubles **Flow Resonance** point gain (`2x OVERDRIVE`) and sends sympathetic harmonic light pulses across the **DRIFT Monolith** and **Chromatic Harp** (unlocking an extra harmonic octave shimmer when you sweep the Harp during Overdrive).
  - Resets cleanly after 60 seconds so pilots can re-trigger the Awakening on future runs.

### E. Shared Camera Modes, Orbital Atlas Live Signatures & Mobile Craft (Both `/orbit/` & `/exhibitions/drift/`)
1. **Multi-Mode Camera (`flight/camera.js`)**:
   - Add toggleable camera views (`V` key on desktop; clean compact `CAM` cycle pill or panel selector on mobile/desktop without cluttering 390px HUD):
     - **Cinematic Chase** (default Phase 1 dynamic chase)
     - **Tight Follow** (closer, faster adrenaline framing)
     - **Cockpit / First-Person** (clean forward view with subtle diegetic glass canopy rim and zero ship-hull clipping; hides/repositions craft cleanly)
     - **Photo Orbit** (pauses forward throttle / smooth orbit inspection around the craft & landmark - prepping Phase 3's Capture Ladder; respects `html.tu-window`)
2. **Mobile Haptics & Sensitivity Tuning**:
   - Add guarded `navigator.vibrate` micro-haptics (drift snap-out, near-miss, slingshot periapsis, harp pluck, monolith shatter, slipstream pass) with a user toggle.
   - Add a persisted steering sensitivity setting (`Low` / `Standard` / `Responsive`) in the Atlas/Sector dialog (stored in `localStorage`) so touch and gyro feel dialed-in on any phone.
3. **Orbital Atlas Live Station Signatures (`/orbit/`)**:
   - Enhance the exhibition stations (`000` MOTE through `005` THE SECOND HAND) in `flight/main.js` with subtle live TSL/animated ambient signatures (breathing visor halo on MOTE, acoustic standing-wave ripple rings on Meniscus, live pulse wave on Living Encyclopedia, orbiting wet-pigment shimmer on The Second Hand) while keeping `/orbit/` well below draw-call budgets and keeping `#home-orbit` seamless.

## 4. Verification, Documentation & Handoff

1. Run `npm run build:museum` and `npm run build` in `nativesequence/drift-preview`. Verify all 5 literal rewrite strings required by `things-unimagined/tools/build-preview.mjs` still match verbatim.
2. Serve `nativesequence/things-unimagined/public` locally (`python3 -m http.server 4173`) and visually inspect in a real headless browser across **desktop (1440x900)** and **mobile (390x844)** (including WebGL2 fallback):
   - `/exhibitions/drift/`: Monolith shatter + gravitational reassembly, Chromatic Harp pluck + shockwave + melody replay, Singularity close-skim slingshot (`340+ m/s`), Prism Observatory 3-mirror Resonance Overdrive sky shift, all 4 camera modes, mobile 390px HUD (`0` clipping/overlap).
   - `/orbit/`: Enhanced live station signatures (`000`-`005`), camera mode cycling, sensitivity toggle, mobile 390px HUD.
   - `/` homepage `#home-orbit`: card preview hides HUD cleanly (`html.tu-window`), expands seamlessly to fullscreen, Escape closes back to card.
   - Standalone `index.html` & `surface.html`: zero errors.
3. Capture multi-frame visual proof of the new spectacles (testing against the **10-Second Scroll-Stop Test**) and record exact measured draw calls (confirming `< 120` mobile, `< 250` desktop), bundle sizes, and `0` console/shader/page errors.
4. Update `HANDOFF.md` (including refreshing active branch status and Phase 3 pickup instructions) and `ARCHITECTURE.md` with measured Phase 2 baselines, remove `PHASE_2_KICKOFF.md` once Phase 2 is complete so the repo stays at the 4 canonical docs, and commit & push clean checkpoints on `feat/drift-phase-2` in both repositories (**do NOT push or merge to `main`**).
