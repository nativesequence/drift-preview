# AGENTS.md - Cross-Agent Operating Contract (Project DRIFT)

This repository (`nativesequence/drift-preview`) is the single editable source of truth for **Project DRIFT** (Orbital Atlas `/orbit/`, DRIFT MONOLITH `/exhibitions/drift/`, the `#home-orbit` live portal iframe, the Shared Sky relay, and the standalone preview shell) under **Things Unimagined**.

## Mandatory Session Start Protocol

Before making any code, shader, or creative edits, read all **four canonical continuity documents** in this repository:

1. `AGENTS.md` - This contract: guardrails, build/verification workflow, and embed invariants.
2. `PROJECT_DRIFT.md` - Creative north star, live codebase constraints, world design, quality gates, and vertical-slice roadmap.
3. `ARCHITECTURE.md` - Comparative surface inventory, shared module boundaries, rendering/audio/presence architecture, and measured performance baselines/budgets.
4. `HANDOFF.md` - Live state, recent commits, ADR decision log, measured baselines, active preview setup, and next milestone pickup instructions.

Always reconcile documented state against actual git branches (`nativesequence/drift-preview` and sibling `nativesequence/things-unimagined`), source files, and live rendered output before editing.

## Hard Guardrails

1. **Source-Only Edits & Museum Build**:
   - Never hand-edit bundled `orbit.js` or `meridian.js` in either repository.
   - Edit `drift-preview/flight/*` and `drift-preview/web/*`, then build into the sibling museum checkout with `npm run build:museum` (which executes `node scripts/build.mjs --museum ../things-unimagined/public`).
   - Verify standalone builds with `npm run build` as well.
2. **Branch Discipline & Strict Isolation**:
   - Work on matching feature branches (for example `feat/drift-phase-1`) off `main` in both `nativesequence/drift-preview` and `nativesequence/things-unimagined`.
   - **Never push or merge to `main` (production `thingsunimagined.com`) without explicit owner approval.**
   - Never modify `nativesequence/mote` or `nativesequence/native-sequence` from DRIFT work.
3. **Homepage Embed Contract (`window.__tuOrbit`)**:
   - Preserve `flight/embed.js` (`tu:orbit:ready`, `tu:orbit:error`, `tu:orbit:setWindowMode`, `tu:orbit:launch`, `tu:orbit:setSound`, `tu:orbit:toast`).
   - Preserve `html.tu-window` HUD hiding (`html.tu-window body > :not(#space):not(#shroud)`), `#space`, `#shroud`, `#instructions`, `#launch`, `#toast`, `#audioBtn`, and `dialog[open]` Escape handling so `things-unimagined/public/museum/reel/orbit-portal.js` stays seamless.
4. **Preview Artifact Rewrite Strings**:
   - Keep the exact literal strings `/exhibitions/drift/?entry=descent` in `flight/main.js` / `flight/atlas.js` and `/orbit/?entry=ascent` in `flight/meridian.js` (emitted with backtick/string delimiters expected by `things-unimagined/tools/build-preview.mjs`).
   - Keep `href="/orbit/orbit.css"`, `src="/orbit/orbit.js"`, `src="/exhibitions/drift/meridian.js"`, and `src="/museum/catalogue/aperture.svg"` in `web/museum/*` templates.
5. **House Brand, Typography & Epistemic Honesty**:
   - Never alter or distort the Aperture emblem, wordmark, or `The Aperture` `@font-face` block in `orbit.css`.
   - Museum palette: Ink `#11110F`, Bone `#F1EEE7`, Signal `#C7DA58`, Stone `#96958C` (plus curated DRIFT metallic/spectral accents).
   - **Zero em dashes** in written copy, UI labels, or documentation: use plain hyphens (`-`) or colons.
   - **Epistemic honesty**: label facts by how they are known (`measured`, `computed`, `imagined`). Never fabricate community counts or fake multiplayer activity.
   - Preserve Schema.org `parentOrganization` separation (`https://nativesequence.com/#organization` -> `https://thingsunimagined.com/#museum`) in museum HTML templates.
6. **WebGPU + WebGL2 Visual Parity & Strict Stability**:
   - Author all custom shaders in Three.js TSL (`three/tsl`) so they compile cleanly to both WGSL (WebGPU) and GLSL (WebGL2).
   - Never ship WebGPU compute-only visuals without a verified WebGL2 fallback.
   - Zero console errors, zero uncaught page errors, zero shader warnings, and zero unbounded per-frame geometry/material allocations.
   - Respect performance budgets in `PROJECT_DRIFT.md` Section 10 (<120 draw calls mobile, <250 desktop, clean 390px mobile HUD with zero clipping/overlap).
7. **Content Security Policy (`things-unimagined/public/_headers`)**:
   - `/orbit/*` and `/exhibitions/drift/*` run under strict `'self'` CSP. Any future external WebSocket relay, AudioWorklet `blob:`, or WASM dependency requires an explicit scoped `_headers` update.

## Build & Verification Commands

```bash
# Install dependencies (three r187, rolldown)
npm install

# Build into sibling museum repo (../things-unimagined/public/orbit & exhibitions/drift)
npm run build:museum

# Build standalone preview shell (repo root)
npm run build

# Local museum preview server (run in ../things-unimagined/public)
python3 -m http.server 4173

# Local standalone + opt-in WebSocket relay (add ?relay=ws://localhost:8000/ws)
npm run dev
```

## Mandatory Visual Verification & Session End Protocol

Before finishing or committing any milestone:
1. Run `npm run build:museum` and `npm run build`.
2. Serve `../things-unimagined/public` locally and inspect in a real headless browser across **desktop (1440x900)** and **mobile (390x844)** (including WebGL2 fallback):
   - `/orbit/` (pre-launch, active flight + Drift, Atlas dialog, mobile HUD)
   - `/exhibitions/drift/` (active flight + Drift, landmarks, 3D HUD brackets/chevrons, mobile HUD)
   - `/` homepage `#home-orbit` live portal (card with HUD hidden, fullscreen expand, Escape close)
3. Verify zero console/page errors, zero 390px HUD overlap/clipping, and record measured draw calls/FPS against baseline.
4. Update `HANDOFF.md` and `ARCHITECTURE.md` with measured results and next steps.
5. Commit clean checkpoints on feature branches in both repositories; never push/merge to `main` without owner authorization.
