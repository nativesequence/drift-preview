# Things Unimagined · Orbital Atlas and DRIFT MONOLITH

Source of two pages of https://thingsunimagined.com (repository `nativesequence/things-unimagined`):

- `/orbit/` the **Orbital Atlas**, the museum's flight mode (`flight/main.js` -> `orbit.js`), also shown live inside
  the homepage's "Orbital Atlas" section through the embed API (`flight/embed.js`, `window.__tuOrbit`);
- `/exhibitions/drift/` **DRIFT MONOLITH**, Exhibition 002, the Meridian Frontier (`flight/meridian.js` -> `meridian.js`).

As of 2026-12-04 this source matches what the museum serves. Earlier changes (MENISCUS, the DRIFT MONOLITH rename,
the embed API, museum paths) had been made in the built files only; they are now here, and a museum build from this
source was checked against the served files (same code apart from minifier names and the embed API, which moved
into one shared module).

## Add or change an exhibit in the Atlas

1. `flight/atlas.js`: add or edit an entry in `DESTINATIONS` (id, edition, name, subtitle, url, position, colour,
   chord, description, tags). The order is the menu's order. Keep positions clear of the planets and the asteroid
   belt (see `flight/main.js` sections 2 and 4).
2. `flight/main.js`, section 3: give it a centre of its own in the `dest.id` chain, or it gets the Aperture symbol.
3. Build into the museum checkout and test there (below), then commit in both repositories.

## Build

```bash
npm install
npm run build:museum     # writes ../things-unimagined/public/orbit/ and ../things-unimagined/public/exhibitions/drift/
```

`build:museum` expects `nativesequence/things-unimagined` checked out beside this repository (or run
`node scripts/build.mjs --museum <path to its public/>`). It writes `orbit.js`, `meridian.js` and the two pages'
HTML and CSS from `web/museum/`. Then serve `things-unimagined/public` (`python3 -m http.server 4173`) and check
`/orbit/` and `/exhibitions/drift/`.

`npm run build` still writes the old standalone GitHub Pages layout (repo root). The flight code now uses museum
paths (`/orbit/`, `/exhibitions/...`), so transits from that layout do not resolve on github.io; the museum is
the place to preview.

## Files

- `flight/atlas.js` destinations and seeded beacons; `flight/main.js` the Atlas; `flight/meridian.js` DRIFT MONOLITH;
  `flight/embed.js` the embed API both pages share; `flight/ship.js`, `audio.js`, `presence.js`, `achievements.js`.
- `web/museum/` the museum's HTML and CSS for both pages (the copies the museum serves); `web/*` the old standalone shells.
- `server/relay.mjs` local static server and WebSocket relay for shared beacons (`npm run dev`, then add
  `?relay=ws://localhost:8000/ws`; the relay is opt-in only).

