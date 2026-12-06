# HANDOFF.md - Project DRIFT Live State, Decisions & Pickup Guide

Last updated: `2026-12-05`
Active feature branches:
- `nativesequence/drift-preview`: `feat/drift-phase-1`
- `nativesequence/things-unimagined`: `feat/drift-phase-1` (branched from `main` at `f4d8e9f`)

---

## 1. Current State Summary

- **Phase 0 (Time-Boxed Audit & Baseline)**: **Complete.**
  - Inspected all editable sources in `drift-preview` (`flight/*`, `web/*`, `scripts/build.mjs`, `server/relay.mjs`, `flight/surface-vehicle.patch`) and integration points in `things-unimagined` (`orbit-portal.js`, `catalogue.json`, `_headers`, `public/orbit/index.md`, `public/exhibitions/drift/index.md`, `tools/build-preview.mjs`).
  - Verified live baseline across desktop (`1440x900`) and mobile (`390x844`) in headless Chromium (WebGL2 fallback + SwiftShader WebGPU check) for `/orbit/`, `/exhibitions/drift/`, `/` homepage `#home-orbit` live portal (card -> fullscreen expand -> Escape close), and standalone `drift-preview` shells.
  - Established the **4 canonical continuity documents**: `AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, and `HANDOFF.md`.
- **Phase 1 (Tactile Flight, Cohesion & Museum Sync)**: **In Progress (starting immediately).**

---

## 2. Phase 0 Defects & Opportunities Identified (Measured)

1. **Mobile 390px Header Collision on `/exhibitions/drift/`**: Measured in `390x844` render - `DRIFT MONOLITH` wraps onto two lines and collides directly underneath the `WALL TEXT` pill in `.hud-top`.
2. **Epistemic Violation in `flight/meridian.js`**: Hardcoded `forgeCount = 1042` presented as `"SIGNAL FORGE · ECHOES"` without labeling it local-only. Must be replaced with an honest personal local echo counter until Phase 3's Cloudflare Durable Object relay connects.
3. **Unpooled Explosion & Spark Allocations (`flight/meridian.js`)**: `spawnExplosion()` creates new `SphereGeometry` and `MeshBasicMaterial` instances plus up to 38 spark meshes per impact without disposal or pooling, leaking GPU resources and spiking draw calls.
4. **Missing Exhibition `000` - MOTE in Orbital Atlas**: `catalogue.json` lists `000` MOTE (`/exhibitions/mote/`, Open) as the living mascot and guide, but `flight/atlas.js` and `flight/main.js` omit it.
5. **Stale Wall Text, SEO Metadata, JSON-LD & `index.md`**:
   - `web/museum/orbit/index.html` only lists `001`-`004` (missing both `000` MOTE and `005` THE SECOND HAND).
   - `things-unimagined/public/orbit/index.md` lists `001`-`005` but is missing `000` MOTE.
   - `web/museum/orbit/index.html` and `web/museum/drift/index.html` drifted behind `things-unimagined` commit `8000be0` (`Native Sequence` `parentOrganization` Schema.org entity separation).
6. **Stale Standalone Shell & Bundles**: Root `orbit.js`/`meridian.js` predate opt-in `?relay=` (causing `/ws` 404 console errors when served statically), and `web/index.html` + `web/surface.html` contain outdated "Exhibition 003 / Meridian Surface / Meridian Sanctuary" copy and em dashes.
7. **Duplicated Flight & Camera Logic / Missing Shared Tactile Depth**: `flight/main.js` and `flight/meridian.js` duplicate flight kinematics and chase cameras without decoupled zero-G drift, snap-out boost, near-miss rush, diegetic 3D screen-space HUD brackets/chevrons, Flow Resonance chaining, Slipstream Boost Rings, or cross-version vessel trim/passport progression.

---

## 3. Architecture & Creative Decision Log (ADR)

- **ADR-001 (2026-12-05): Lean 4-Document Continuity System**
  Keep exactly four canonical docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`) in `drift-preview`; remove `PHASE_1_KICKOFF.md` once Phase 1 lands cleanly.
- **ADR-002 (2026-12-05): Incremental Shared Modules (`flight/kinematics.js`, `flight/camera.js`, `flight/hud.js`)**
  Extract only what both `/orbit/` and `/exhibitions/drift/` actively share right now, keeping scene-specific atmosphere, speed ceilings, and landmarks independent.
- **ADR-003 (2026-12-05): Preserve `build-preview.mjs` Rewrite Strings & `parentOrganization` JSON-LD**
  Keep exact `` `/exhibitions/drift/?entry=descent` `` and `` `/orbit/?entry=ascent` `` strings emitted by `rolldown`, and preserve `things-unimagined`'s `Native Sequence` `parentOrganization` JSON-LD graph in `web/museum/*` templates.
- **ADR-004 (2026-12-05): Honest Local Signal Forge Echo Counter**
  Replace hardcoded `1042` with a zero-based personal local echo counter (`LOCAL ECHOES`, stored in `tu-drift-local-echoes-v2`) until Phase 3 connects a verified Cloudflare Durable Object global counter.
- **ADR-005 (2026-12-05): Cross-Surface Vessel Identity & Museum Passport**
  Load `AchievementStore` in both `/orbit/` and `/exhibitions/drift/` so unlocked trims, thruster plasma tints, and wingtip contrails stay synced across worlds; docking at active museum exhibitions in `/orbit/` unlocks bespoke exhibition-themed Passport trims.

---

## 4. Measured Baselines (Phase 0, 2026-12-05)

See `ARCHITECTURE.md` Section 4 for the full breakdown:
- `/orbit/` Desktop: `150.1` avg / `153` max draw calls, `0` console/page errors, `1,163,277` bytes.
- `/orbit/` Mobile (`390x844`): `63` draw calls, `0` console/page errors.
- `/exhibitions/drift/` Desktop: `116.4` idle / `121` action draw calls, `0` console/page errors, `1,178,265` bytes.
- `/exhibitions/drift/` Mobile (`390x844`): `83` draw calls, `0` console/page errors, **1 top-bar title overlap defect**.
- `/` Homepage `#home-orbit`: live window mode (`tu-window`), expand to fullscreen, and `Escape` close verified with `0` errors.

---

## 5. Next Milestone Pickup

Immediately executing **Phase 1 Deliverables A-D** on `feat/drift-phase-1`:
- **A**: `flight/kinematics.js`, `flight/camera.js`, Decoupled Zero-G Drift + Snap-Out Boost, Near-Miss Adrenaline, pooled explosion/spark system in `meridian.js`.
- **B**: `flight/hud.js` diegetic 3D screen-space target lock brackets + off-screen directional chevrons, clean `tu-window` hiding, and 390px mobile HUD polish.
- **C**: Meridian Flow Resonance (`x1`-`x8`) + pitch-climbing audio + contrail scaling + Personal Best, Slipstream Boost Rings connecting all 6 landmarks, honest local Signal Forge counter.
- **D**: Exhibition `000` MOTE station in `/orbit/`, synced museum wall text/JSON-LD/`index.md` (`000`-`005`), cross-version `AchievementStore` + contrails + Museum Passport trims, scenic `/orbit/` Slipstream Rings, and clean standalone `web/` shells.
