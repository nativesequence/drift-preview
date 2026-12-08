# Project DRIFT - Kickoff: Phase 6 (Tactile Rapier Physics - "Kinematic Ship, Dynamic World")

Phases 0 through 5 and the live Cloudflare Shared Sky (`wss://drift.thingsunimagined.com/ws`, protocol v5) are complete and live on `main` (`nativesequence/drift-preview` at `ea7e3db`, `nativesequence/things-unimagined` at `1dd497e`).

Before writing any code, read all **four canonical continuity documents** in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview):
1. [AGENTS.md](./AGENTS.md)
2. [PROJECT_DRIFT.md](./PROJECT_DRIFT.md)
3. [ARCHITECTURE.md](./ARCHITECTURE.md)
4. [HANDOFF.md](./HANDOFF.md)

**OWNER SCOPE NOTES:**
- **ADR-011**: User-dropped orbital beacons are retired (`beacons: false`). Do not re-introduce them.
- **Gamepad API**: Deferred to a future pass; do not implement Gamepad API controls in Phase 6.
- **Meridian Surface (`flight/surface-vehicle.patch`)**: Keep deferred to Phase 7. Phase 6 upgrades physical tactility across the existing 3 realms first.

Your mission in this session is to ship **Phase 6: Tactile Rapier Physics** using a hybrid **"Kinematic Ship, Dynamic World"** architecture across DRIFT MONOLITH (`/exhibitions/drift/` - Meridian Frontier, *The Porcelain Expanse*, and *The Ink Sea*) while keeping Orbital Atlas (`/orbit/`) and the homepage `#home-orbit` portal completely Rapier-free.

## 1. Repositories, Live References & Branch Discipline

- **DRIFT Source**: [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) - continue on branch `feat/drift-phase-6` (already branched from `main`).
  - Core modules: [package.json](./package.json), [scripts/build.mjs](./scripts/build.mjs), [flight/meridian.js](./flight/meridian.js), [flight/landmarks.js](./flight/landmarks.js), [flight/landmarks-p4.js](./flight/landmarks-p4.js), [flight/porcelain.js](./flight/porcelain.js), [flight/inksea.js](./flight/inksea.js), [flight/kinematics.js](./flight/kinematics.js), [flight/audio.js](./flight/audio.js), [flight/main.js](./flight/main.js).
- **Museum Integration**: [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined) - create matching branch `feat/drift-phase-6` off `main`.
  - Check [public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers), [public/exhibitions/drift/index.md](https://github.com/nativesequence/things-unimagined/blob/main/public/exhibitions/drift/index.md), [tools/build-preview.mjs](https://github.com/nativesequence/things-unimagined/blob/main/tools/build-preview.mjs), and `npm run verify:discovery`.
- **Live References**: https://thingsunimagined.com/, https://thingsunimagined.com/orbit/, https://thingsunimagined.com/exhibitions/drift/, https://thingsunimagined.com/exhibitions/drift/?region=porcelain, https://thingsunimagined.com/exhibitions/drift/?region=ink.
- **Hard Rule**: Never push or merge to `main` (production) without explicit owner approval. Never touch `nativesequence/mote` or `nativesequence/native-sequence`.

## 2. Core Architecture: Hybrid "Kinematic Ship, Dynamic World" + Lazy Chunk

1. **Preserve Deterministic Analytical Ship Flight (`flight/kinematics.js`)**:
   - Keep `FlightKinematics` 100% owner of player ship steering, decoupled Drift, Snap-Out Boost, curved Singularity orbital slingshot, and deterministic `?ghost=` / Daily Route feel.
   - Mirror the player craft into the active Rapier world strictly as a `KinematicPositionBased` collider (`nextKinematicTranslation` / `nextKinematicRotation`) paired with a gentle aerodynamic wake-impulse radius so your flight never spins out unexpectedly while objects you ram or skim react with real mass, torque, and momentum.
2. **Separate Lazy-Loaded WASM Chunk (`@dimforge/rapier3d-compat`)**:
   - Add `@dimforge/rapier3d-compat` to `drift-preview/package.json`.
   - Create `flight/physics-rapier.js` (imports `@dimforge/rapier3d-compat`, calls `await RAPIER.init()`, exports `RAPIER`).
   - Update `scripts/build.mjs` to emit a **separate lazy-loaded sibling chunk** ONLY for DRIFT MONOLITH: `exhibitions/drift/rapier-physics.js` (museum build) and `rapier-physics.js` (standalone root build).
   - Keep `orbit.js` and `#home-orbit` **100% Rapier-free** (`+0` bytes, `0` WASM network requests).
3. **`DriftPhysicsBridge` (`flight/physics.js`)**:
   - Lazy-loads `./rapier-physics.js` asynchronously **after frame 1 renders** so `meridian.js` cold startup stays `~1.41 MB` and frame 1 stays instantaneous.
   - Supports `?physics=off` opt-out and graceful zero-error fallback to existing analytical JS physics whenever WASM is unavailable, blocked, or not yet initialized.
   - Isolates **3 sleeping Rapier `World` instances** (`meridian`, `porcelain`, `ink`) so inactive regions cost `0 ms` CPU.
   - Steps the active world on a fixed `1/60 s` timestep accumulator (clamped to max `2` substeps per frame so 30 FPS mobile never spirals).
   - Enforces fixed pooled body caps (`<= 64` dynamic bodies mobile, `<= 110` desktop) with persistent island sleeping (no runtime collider allocation or GC churn).
   - Uses `EventQueue` + `ActiveEvents.COLLISION_EVENTS` strictly on high-signal colliders (Monolith letters, shards, asteroids, Arena cores, Porcelain pendulum bobs, Ink monoliths, ship hull) with throttled contact-impulse audio and sparks.
   - Writes rigid-body transforms directly back into existing `InstancedMesh` pools and letter groups (**`+0` draw calls**).
4. **Client-Side Spectacle Isolation**:
   - Keep Rapier collisions strictly local visual/audio spectacle so **Shared Sky v5** (`wss://drift.thingsunimagined.com/ws`) and `?ghost=` URL codecs stay compact and deterministic.

## 3. Five Tactile Physical Systems Across All 3 Realms

### A. DRIFT MONOLITH - True Domino Collisions & Ceramic Shard Ricochets (`flight/landmarks.js`, `flight/audio.js`)
- Bind all 5 sculpted `D`, `R`, `I`, `F`, `T` letters to dynamic rigid bodies (`zero-G`, `linearDamping: 0.42`, `angularDamping: 0.36`, `restitution: 0.62`, CCD enabled on fast impacts) with compound box colliders matching each letter's silhouette so ramming `D` knocks `D` spinning physically into `R` and cascades through `I-F-T`.
- Bind the first `28` mobile / `52` desktop slots in `ceramicPool` and `brassPool` to reusable sleeping Rapier box rigid bodies so shattered debris bounces physically off letter frames, each other, and the player hull.
- Wire Rapier contact-force/collision events into contact-point sparks and stereo-panned `audio.ceramicClink(intensity, pan)` / `audio.brassChime(intensity, pan)` in `flight/audio.js`.
- Switch letter/shard bodies cleanly to kinematic during `R` Gravitational Reassembly so glowing magnetic resonance arcs pull them home before parking and sleeping them cleanly at origin.

### B. *The Porcelain Expanse* - Jointed Giant Plumb Pendulums (`flight/porcelain.js`)
- Upgrade all 10 `PENDULUM_DEFS` from passive `Math.sin()` animation into real **Rapier `JointData.spherical` pendulums** anchoring each 132 m rod + bob to its fixed ceiling pivot under gentle gallery gravity (`g = -9.8 m/s^2`, low angular damping `0.18`).
- Flying close past a bob transfers a smooth aerodynamic wake impulse (and tapping a bob imparts direct kinematic impulse) so the massive obsidian-and-brass pendulums swing physically in 3D elliptical arcs and chime `audio.porcelainBell()` scaled by angular kick.

### C. Meridian Asteroid Billiards & Singularity Capture (`flight/meridian.js`)
- Give all 36 `SHARD_COUNT` obsidian asteroids sleeping dynamic rigid bodies (`zero-G`, `restitution: 0.72`) for true asteroid-to-asteroid billiard chains (`audio.asteroidThud(intensity, pan)`).
- Any asteroid knocked within `260 m` of `SINGULARITY_POS` receives real centripetal + tangential gravity forces inside the Rapier step, pulling it into a visible curved orbit around the black hole (and respawning cleanly if swallowed past `< 54 m`).

### D. Sentinel Kinetic Arena - Physical Pinball Plasma Cores (`flight/landmarks-p4.js`)
- Bind the 6 Volatile Plasma Cores to dynamic sphere rigid bodies held near `ARENA_POS` by a gentle restoring spring tether.
- A glancing Drift tap or explosion wave physically bats live Volatile Cores across the Arena like zero-G pinball; colliding with a Sentinel drone or Sovereign Resonator triggers an automatic contact detonation + bonus **`BILLIARD DETONATION`** Flow burst.

### E. *The Ink Sea* - Buoyant Wake-Tilting Monoliths (`flight/inksea.js`)
- Bind `DROP_DEFS` floating ink-drop monoliths in the `ink` Rapier world to soft buoyancy-spring dynamic bodies so high-speed sea skims rock, tilt, and bob them physically with chalk ripple sparks (`<= 40` draw calls maintained).

## 4. CSP, Build & Epistemic Sync

1. **Scoped CSP (`things-unimagined/public/_headers`)**:
   - Add `'wasm-unsafe-eval'` to `script-src` **strictly** on `/exhibitions/drift/*` (matching `/`, `/exhibitions/mote/*`, and `/exhibitions/the-second-hand/*`). Leave `/orbit/*` untouched without WASM.
2. **Preview Builder Parity (`things-unimagined/tools/build-preview.mjs`)**:
   - Preserve all 9 literal rewrite strings verbatim. Ensure `meridian.js` falls back silently if `rapier-physics.js` is absent in standalone preview contexts (or optionally add `'exhibitions/drift/rapier-physics.js': null` to `build-preview.mjs` if clean and verified).
3. **Honest Epistemic Docs & UI**:
   - Update `web/museum/drift/index.html` and `things-unimagined/public/exhibitions/drift/index.md` to accurately describe `Rapier WASM rigid-body & joint physics (with analytical JS fallback)`.
   - Surface a subtle physics status line in DRIFT MONOLITH's Sector dialog (`PHYSICS: RAPIER WASM` vs `FALLBACK JS`) and expose `physicsBackend` + avg step time cleanly on the debug/telemetry hook.
   - Update `ARCHITECTURE.md` and `HANDOFF.md` with **ADR-024**, measured Rapier step timings, chunk sizes, and Phase 7 pickup notes; remove `PHASE_6_KICKOFF.md` once Phase 6 completes so the repository stays at the 4 canonical continuity docs.

## 5. Verification Checklist

1. Run `npm run build:museum` and `npm run build` in `nativesequence/drift-preview`:
   - Confirm `orbit.js` bundle size is unchanged (`+0` Rapier bytes).
   - Confirm initial `meridian.js` bundle growth is `< 15 KB` (WASM isolated cleanly inside `rapier-physics.js`).
   - Run `npm run verify:discovery` (`48/48` pass) and `npm run check:journal` in `nativesequence/things-unimagined`.
2. Verify in headless Chromium WebGL2 across **desktop (`1440x900`)** and **mobile (`390x844`)**, served with the **exact production `/exhibitions/drift/*` CSP header** (`?relay=off` for clean local checks):
   - **CSP & Lazy Boot**: Confirm `rapier-physics.js` loads asynchronously after frame 1 with `physicsBackend === 'rapier'` and `0` CSP, console, page, or shader errors.
   - **Monolith Domino Proof**: Ram only letter `D`; verify letter `R` acquires non-zero linear & angular velocity strictly via Rapier collision with `D`, shattered shards ricochet, and `R` key reassembles all 5 letters cleanly (`smashed: 0`).
   - **Porcelain Pendulum Proof**: Enter `?region=porcelain`, fly past a pendulum bob, verify spherical-joint swing amplitude spikes physically and settles under gravity (`<= 39` draw calls).
   - **Asteroid Billiards & Singularity Capture**: Impact one asteroid into another; verify velocity transfer and curved orbital pull near `SINGULARITY_POS`.
   - **Arena Core Pinball**: Nudge a Volatile Core toward a Sentinel drone; verify physical contact detonation.
   - **Ink Sea Wake-Rock**: Enter `?region=ink`, skim past a floating drop monolith, verify tilt/bob response (`<= 40` draw calls).
   - **Graceful Fallback Proof**: Load `/exhibitions/drift/?physics=off`, verify `physicsBackend === 'fallback'`, confirm all landmarks work cleanly, and `0` console/page errors.
   - **Performance & Embed Gates**: Confirm `<= 78` mobile Meridian draws, `<= 39` Porcelain, `<= 40` Ink Sea, `<= 65` mobile Orbit, `< 1.5 ms` avg Rapier step time, `0` 390px HUD clipping/overlap, and `#home-orbit` unaffected (`0` Rapier network requests), plus clean standalone `index.html` / `surface.html`.
3. Commit and push clean checkpoints on `feat/drift-phase-6` in both repositories (**do NOT push or merge to `main`** without owner authorization).
