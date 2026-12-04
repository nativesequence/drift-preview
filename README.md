# DRIFT · Things Unimagined (Exhibition 003 & Orbital Atlas)

Live preview: https://nativesequence.github.io/drift-preview/

## Editable Source
- `flight/atlas.js` — **Orbital Atlas destinations** (`DESTINATIONS` array + `SEED_BEACONS`). Edit this file to add, update, or reorder exhibitions in the Atlas.
- `flight/main.js` — Primary Orbital Atlas WebGPU/TSL flight engine (`orbit.js` entrypoint).
- `flight/meridian.js` — Meridian Frontier zero-G open-space playground (`meridian.js` entrypoint).
- `flight/ship.js` — Shared procedural DRIFT vessel geometry & animated thrusters.
- `flight/audio.js` — Zero-dependency procedural Web Audio spatial synthesizer & SFX.
- `flight/presence.js` — Persistent orbital beacons & live WebSocket multiplayer presence.
- `flight/achievements.js` — Persistent achievements & unlockable vessel trim skins.
- `web/index.html`, `web/surface.html`, `web/orbit.css`, `web/aperture.svg` — Liquid-glass HUD shells & styling.
- `server/relay.mjs` — Local static preview + RFC 6455 WebSocket multiplayer/beacon relay.

## How to Edit & Rebuild
```bash
npm install
npm run build
```
`npm run build` compiles `flight/main.js` → `orbit.js`, compiles `flight/meridian.js` → `meridian.js`, and syncs `web/*` into the repo root so GitHub Pages serves the updated build immediately after pushing to `main`.
