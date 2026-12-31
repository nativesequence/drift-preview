# Things Unimagined · Orbital Atlas and DRIFT MONOLITH

Source of two pages of https://thingsunimagined.com (repository `nativesequence/things-unimagined`):

- `/orbit/` the **Orbital Atlas**, the museum's flight mode (`flight/main.js` -> `orbit.js`), also shown live inside
  the homepage's "Orbital Atlas" section through the embed API (`flight/embed.js`, `window.__tuOrbit`);
- `/exhibitions/drift/` **DRIFT MONOLITH**, Exhibition 002, the Meridian Frontier (`flight/meridian.js` -> `meridian.js`).

Choose a destination on the Atlas or Sector map to fly there. Drag or use WASD to steer, hold Shift to warp and hold C to drift. Release C for a charged boost. V changes the view, J opens the archive, and K opens the capture studio. The Meridian, Porcelain and Ink Sea realms share one simulation.

## Add or change an exhibit in the Atlas

1. `flight/atlas.js`: add or edit an entry in `DESTINATIONS` (id, edition, name, subtitle, url, position, colour,
   chord, description, tags). The order is the menu's order. Keep positions clear of the planets and the asteroid
   belt (see `flight/main.js` sections 2 and 4).
2. `flight/main.js`, section 3: give it a centre of its own in the `dest.id` chain, or it gets the Aperture symbol.
3. Build into the museum checkout and test there (below), then commit in both repositories.

## Build

```bash
npm ci
npm test
npm run build
npm run build:museum     # writes ../things-unimagined/public/orbit/ and ../things-unimagined/public/exhibitions/drift/
```

`build:museum` expects `nativesequence/things-unimagined` checked out beside this repository (or run
`node scripts/build.mjs --museum <path to its public/>`). It writes `orbit.js`, `meridian.js` and the two pages'
HTML and CSS from `web/museum/`. Then serve `things-unimagined/public` (`python3 -m http.server 4173`) and check
`/orbit/` and `/exhibitions/drift/`.

`npm run build` updates the standalone shell at the repository root. It uses relative links between the two flight views and museum URLs for other exhibitions.

`npm run build:portable` makes a self-contained `dist/DRIFT.html`. Open it in a WebGL2 or WebGPU browser. It starts in Meridian. Use the Orbit button to reach the Atlas. Multiplayer is disabled in this edition. Links to other museum works need a connection.

## Files

- `flight/atlas.js` destinations and seeded beacons; `flight/main.js` the Atlas; `flight/meridian.js` DRIFT MONOLITH;
  `flight/embed.js` the embed API both pages share; `flight/ship.js`, `audio.js`, `presence.js`, `achievements.js`.
- `web/museum/` the museum's HTML and CSS for both pages (the copies the museum serves); `web/*` the old standalone shells.
- `server/relay.mjs` local static server and WebSocket relay for Shared Sky (`npm run dev`, then add
  `?relay=ws://localhost:8000/ws`; use `?relay=off` to disable the default relay on supported origins).

