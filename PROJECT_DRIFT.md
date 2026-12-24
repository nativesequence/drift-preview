# PROJECT DRIFT (v2)
## An Explorable Universe of Impossible Things
### Things Unimagined - Flagship Experience Evolution

---

# 00 - MANDATORY CROSS-AGENT CONTINUITY & LEAN DOC SYSTEM

This project moves across OpenAI Codex, ChatGPT, Gemini Antigravity, Claude, and human contributors. The repository is the single source of truth; no essential knowledge may live only inside a chat transcript.

## Canonical Documentation (4 Files, Not 14)

Keep continuity crisp and synchronized across exactly **four canonical documents** in [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) (avoid spawning overlapping markdown files that drift out of date):

1. `AGENTS.md` - Cross-agent operating contract, hard guardrails, build/test commands, and embed invariants.
2. `PROJECT_DRIFT.md` - This document: creative north star, live codebase constraints, world design, engagement/virality systems, quality gates, and vertical-slice roadmap.
3. `ARCHITECTURE.md` - Version inventory, shared module boundaries, rendering/audio/multiplayer design, and quantitative performance budgets.
4. `HANDOFF.md` - Live state, recent commits, key decisions (ADR log), measured baselines, active preview URLs, and next milestone pickup instructions.

Update `HANDOFF.md` and `ARCHITECTURE.md` as milestones land, not only at the end.

## Branch & Deployment Discipline

- Always start from `main` and work on dedicated feature branches in both [nativesequence/drift-preview](https://github.com/nativesequence/drift-preview) and [nativesequence/things-unimagined](https://github.com/nativesequence/things-unimagined) (for example `feat/drift-phase-1`).
- **Never push or merge to `main` (production `thingsunimagined.com`) without explicit owner authorization.**
- Maintain deployable preview checkpoints (Cloudflare Pages branch previews / local museum server) so any next agent can verify visually immediately.
- Strict isolation: do not modify `nativesequence/mote` or `nativesequence/native-sequence` production sites from DRIFT work.

---

# 01 - LIVE CODEBASE GROUND TRUTH & HARD INVARIANTS

Before planning or coding, inspect the real source and rendered behavior of every existing DRIFT surface rather than assuming an abstract blank slate.

## Active Repositories & Surfaces

| Surface | Source | Live Museum Path | Role |
| :--- | :--- | :--- | :--- |
| **Homepage Live Portal** | [orbit-portal.js](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/reel/orbit-portal.js) + [embed.js](https://github.com/nativesequence/drift-preview/blob/main/flight/embed.js) | https://thingsunimagined.com/#home-orbit | Live clipped `/orbit/` window on the homepage that lifts seamlessly to fullscreen |
| **Orbital Atlas** | [main.js](https://github.com/nativesequence/drift-preview/blob/main/flight/main.js), [atlas.js](https://github.com/nativesequence/drift-preview/blob/main/flight/atlas.js), [web/museum/orbit](https://github.com/nativesequence/drift-preview/tree/main/web/museum/orbit) | https://thingsunimagined.com/orbit/ | 3D spatial flight lobby connecting all museum exhibitions |
| **DRIFT MONOLITH (Meridian Frontier)** | [meridian.js](https://github.com/nativesequence/drift-preview/blob/main/flight/meridian.js), [achievements.js](https://github.com/nativesequence/drift-preview/blob/main/flight/achievements.js), [web/museum/drift](https://github.com/nativesequence/drift-preview/tree/main/web/museum/drift) | https://thingsunimagined.com/exhibitions/drift/ | Exhibition 002: zero-G deep-space playground with 6 landmarks |
| **Shared Sky Relay** | [presence.js](https://github.com/nativesequence/drift-preview/blob/main/flight/presence.js) + [relay.mjs](https://github.com/nativesequence/drift-preview/blob/main/server/relay.mjs) | Local opt-in only (`?relay=`) today -> Cloudflare Durable Object target | Live spectral pilots, persistent beacons, global signals |
| **Standalone & Surface Archive** | [web/index.html](https://github.com/nativesequence/drift-preview/blob/main/web/index.html), [web/surface.html](https://github.com/nativesequence/drift-preview/blob/main/web/surface.html), [surface-vehicle.patch](https://github.com/nativesequence/drift-preview/blob/main/flight/surface-vehicle.patch) | Standalone preview / GitHub Pages & historical surface prototype | Zero-friction standalone launch shell & archived planetary rover concept |

Also inspect git history and additional branches in both repos during Phase 0 so no historical ideas or assets are lost.

## Non-Negotiable Technical & Brand Invariants

1. **Source-Only Edits & Museum Build**: Never hand-edit bundled `orbit.js` or `meridian.js`. Edit `drift-preview/flight/*` and `drift-preview/web/*`, then build into the sibling museum checkout via `npm run build:museum` ([scripts/build.mjs](https://github.com/nativesequence/drift-preview/blob/main/scripts/build.mjs)).
2. **Homepage Embed Contract (`window.__tuOrbit`)**: Preserve `flight/embed.js` (`tu:orbit:ready`, `tu:orbit:error`, `tu:orbit:setWindowMode`, `tu:orbit:launch`, `tu:orbit:setSound`, `tu:orbit:toast`), `html.tu-window` HUD hiding, `#space`, `#shroud`, `#instructions`, `#launch`, `#toast`, `#audioBtn`, and `dialog[open]` Escape handling.
3. **Preview Artifact Rewrite Strings**: Keep the literal strings `/exhibitions/drift/?entry=descent` in `flight/main.js` / `flight/atlas.js` and `/orbit/?entry=ascent` in `flight/meridian.js` (required by `things-unimagined/tools/build-preview.mjs`).
4. **Content Security Policy ([public/_headers](https://github.com/nativesequence/things-unimagined/blob/main/public/_headers))**: `/orbit/*` and `/exhibitions/drift/*` currently run under strict default CSP (`default-src 'self'`, no external `connect-src`, no `wasm-unsafe-eval`, no `blob:` workers). Any production WebSocket relay, AudioWorklet/blob capture, or WASM dependency requires an explicit, scoped `_headers` update.
5. **Museum Catalogue Truth ([catalogue.json](https://github.com/nativesequence/things-unimagined/blob/main/public/museum/catalogue.json))**:
   - `000` - **MOTE** (`/exhibitions/mote/`, Open) - currently missing from Orbital Atlas; add in Phase 1.
   - `001` - **FROM WITHIN** (`/exhibitions/from-within/`, Open)
   - `002` - **DRIFT MONOLITH** (`/exhibitions/drift/`, Preview)
   - `003` - **MENISCUS** (`/exhibitions/meniscus/`, Preview)
   - `004` - **THE LIVING ENCYCLOPEDIA** (`/exhibitions/living-encyclopedia/`, Live)
   - `005` - **THE SECOND HAND** (`/exhibitions/the-second-hand/`, Open)
   - `006` - Reserved (*The Limits of Reality*, not yet published)
6. **House Brand, Typography & Epistemic Rules**:
   - Never alter or distort the Aperture emblem, wordmark, or `The Aperture` typeface (keep the `@font-face` block in `orbit.css`).
   - Museum palette: Ink `#11110F`, Bone `#F1EEE7`, Signal `#C7DA58`, Stone `#96958C` (plus curated DRIFT metallic/spectral accents).
   - **No em dashes in written copy or UI text**: use plain hyphens (`-`) or colons.
   - **Epistemic honesty**: label facts by how they are known (`measured`, `computed`, `imagined`). Never fabricate community counts or fake multiplayer activity. **Immediate fix required**: replace the hardcoded local `forgeCount = 1042` in `flight/meridian.js` with either an honest personal local echo counter until the live Cloudflare backend is connected, or a verified global counter once live.

---

# 02 - NORTH STAR, EXPERIENCE STANDARD & QUALITY GATES

Act as a unified multidisciplinary studio: creative director, AAA flight/game designer, principal WebGPU/TSL graphics engineer, industrial vessel designer, procedural audio composer, multiplayer architect, and museum curator.

DRIFT is not another browser space shooter, not a generic interactive portfolio, and not a collection of disconnected shader demos. It exists between an explorable universe, a tactile physics playground, a generative musical instrument, an impossible architectural monument, and a living museum destination.

## Reference Quality Bar (Inspiration Only - Never Copy IP)

Aspire to the emotional resonance, tactile craft, and originality of *Journey*, *Outer Wilds*, *Interstellar*, *GRIS*, *No Man's Sky*, *Astro Bot*, *Control*, *Super Mario Galaxy*, *Lusion*, *Active Theory*, and *Bruno Simon*.

## The Two Non-Negotiable Visual Tests

- **The 5-Second Recognizability Test**: A 5-second muted clip of DRIFT should be instantly recognizable as Things Unimagined without seeing its title.
- **The 10-Second Scroll-Stop Test**: Every flagship landmark, spectacle, and signature interaction must be tested as an actual 10-second vertical/horizontal capture and answer: *Would this make someone stop scrolling without explanation?*

## Creative Quality Gates (Apply Before Merging Any Major Feature)

1. Is it visually extraordinary and unmistakable?
2. Does it feel deeply physical and responsive to touch/control?
3. Is it meaningfully original rather than sci-fi cliché?
4. Does it strengthen DRIFT's identity inside Things Unimagined?
5. Does it encourage curiosity, mastery, or creative expression?
6. Would someone voluntarily revisit it or show a friend?
7. Does it hit our mobile + desktop performance budgets on both WebGPU and WebGL2?
8. Does its technical complexity clearly pay off on screen?

Reject mediocre feature bloat. One unforgettable interaction beats twenty forgettable ones.

---

# 03 - TIERED SCOPE: ACTIVE CANONICAL SURFACES VS. FUTURE HORIZON

Do not try to scaffold six spin-offs at once, and do not arbitrarily collapse distinct experiences into one homogenized mode. Separate what we build **now** from the **future horizon**:

## Tier 1 - Active Canonical Surfaces (Build & Elevate Now)

1. **Homepage Live Portal (`#home-orbit`)**: Zero-friction taste of live flight directly inside `thingsunimagined.com`, surfacing subtle real-time social proof (live pilot count / daily alignment) once the Shared Sky is live, and expanding seamlessly into orbit.
2. **DRIFT - ORBITAL ATLAS (`/orbit/`)**: The navigable digital museum. Every active exhibition (`000`-`005`) plus the Scientific Atlas gets an unmistakable architectural station, ambient sound chord, live visual signature, and cross-museum Passport rewards, while keeping accessible conventional links intact.
3. **DRIFT - MONOLITH / MERIDIAN FRONTIER (`/exhibitions/drift/`)**: The flagship tactile zero-G playground. Destructible sculptural typography, playable cosmic music, gravitational slingshots, optical puzzles, creative signal forging, emergent cross-landmark chain reactions, and optional precision arena challenges.
4. **Live Shared Sky Backend (Cloudflare Worker + Durable Object)**: Real spectral pilots, verified global Signal Forge resonance, persistent beacons with flyby counters, and lightweight ghost/challenge sharing.
5. **Standalone Preview Shell (`drift-preview/web/`)**: Clean, accurate standalone micro-site shell (fixing stale Exhibition 003 copy and relative transit paths) suitable for external launches and direct embeds.

## Tier 2 - Future Horizon (Creative North Star - Do Not Scaffold Until Tier 1 Passes All Gates)

- **DRIFT - ODYSSEY**: Multi-system exploration across vast interconnected regions.
- **DRIFT - REVERIE**: Pure meditative mode (zero scoring, zero combat; flight as pure painting, music, and stillness).
- **DRIFT - INFINITE**: Long-term persistent shared cosmos with collaborative outposts and evolving history (investigate thematic ties with VEIL without forced technical merging).
- **DRIFT - BEYOND**: Experimental non-Euclidean spaces, higher-dimensional geometry, inverted horizons, and recursive worlds within worlds.
- **Layer 3 - MERIDIAN SURFACE**: Optional future revival of `flight/surface-vehicle.patch` allowing atmospheric descent onto the ringed giant for low-altitude canyon hover-drifting.

---

# 04 - INCREMENTAL SHARED ARCHITECTURE & FRONTIER TECH GUARDRAILS

## Incremental "DRIFT Engine" (Rule of Three)

Build modular shared systems inside `drift-preview/flight/` only as active surfaces genuinely need them, rather than over-abstracting 24 subsystems upfront:

- `flight/kinematics.js` - Shared 6-DOF flight physics, zero-G drift vectoring, near-miss detection, and boost dynamics.
- `flight/camera.js` - Dynamic chase camera, drift lag/bank, cinematic director framing, and photo/free camera modes.
- `flight/ship.js` - Sculptural spacecraft family, dynamic thrusters, shader-driven contrails, and trim/material personalization.
- `flight/audio.js` - Generative spatial Web Audio (AudioWorklet where justified, clean fallback everywhere), harmonic combo/proximity synthesis, gravitational pitch warp, and intentional silence.
- `flight/hud.js` - Diegetic 3D screen-space target brackets, off-screen directional chevrons, progressive-disclosure overlays, and `tu-window` integration.
- `flight/capture.js` - Tiered photography postcards, 9:16/16:9 clip export, and compact ghost/melody URL codecs.
- `flight/presence.js` - Shared Sky WebSocket client, spectral peer interpolation, persistent beacons, and honest offline fallback.

Individual versions must remain free to define distinct lighting, rules, and emotional atmospheres.

## Frontier Technology Guardrails (2026-2027 Reality)

- **WebGPU-First with Mandatory WebGL2 Visual Parity**: Author shaders in Three.js TSL (`three/tsl`) so they compile cleanly to both WGSL (WebGPU) and GLSL (WebGL2). **Never ship a WebGPU compute-only effect without a clean, verified WebGL2 fallback.**
- **GPU Efficiency Over Raw Polycount**: Favor instanced rendering, procedural TSL materials, analytical lighting, and bounded particle pools. Avoid unbounded particle spawning or per-frame geometry/material allocation (note: refactor per-explosion `new SphereGeometry` / `new MeshBasicMaterial` allocations in `meridian.js` into pooled/shared instances).
- **Defer Premature Complexity**: Current Meridian spans ~2.4 km where 32-bit float precision is sub-millimeter; defer floating-origin coordinate rebasing and world streaming until Odyssey-scale (>20 km) environments begin. Adopt WebAssembly or WebCodecs only where measured benchmarks justify payload and compatibility cost.
- **Bundle & Startup Discipline**: Today `orbit.js` (~1.16 MB) and `meridian.js` (~1.18 MB) bundle `three/webgpu` independently. Avoid adding heavy third-party physics/asset blobs; keep initial interaction near-instant with zero blocking loading walls.

---

# 05 - RADICAL ART DIRECTION, SCALE, SPACECRAFT & TACTILE FLIGHT

## Visual Identity

Move decisively beyond generic dark-space sci-fi. Avoid overreliance on neon grids, muddy excessive bloom, random glowing spheres, noisy holographic clutter, generic fighter jets, and repetitive asteroid soup.

Build an unmistakable Things Unimagined vocabulary:
- **Monumental scale & silhouette clarity**: objects too large for one frame, conveyed through parallax, atmospheric light falloff, traversal time, and small-to-colossal scale contrast rather than merely scaling up meshes.
- **Extraordinary tactile materials**: brushed obsidian, satin champagne brass, matte Bone porcelain, smoked dichroic glass, iridescent mineral stone, and light treated as a physical substance.
- **Composed emptiness & contrast**: let darkness, silence, and negative space frame monumental forms.

## Distinctive Regional Palettes (For Future Expansion & Landmark Accents)

When expanding beyond Meridian Frontier, treat each new region as an independent artistic commission with its own physics, soundscape, and silhouette:
- **The Porcelain Expanse** (ivory ceramic megastructures, soft bone light)
- **The Ink Sea** (living calligraphic fluid motion, high-contrast monochrome)
- **The Living Nebula** (colossal bioluminescent celestial organisms)
- **The Glass Dominion** (crystalline refraction, caustic light architecture)
- **The Recursive Deep** (nested mathematical forms, infinite architectural repetition)
- **The Silent Realm** (minimalist void, immense stark celestial bodies)
- **The Chromatic Ocean** (luminous harmonic wave fields)
- **The Mechanical Cosmos** (colossal kinetic clockwork architecture)

## Iconic Spacecraft & Tactile 6-DOF Flight

Flying with no objective must feel extraordinary for 20 minutes straight:
- **True Zero-G Drift Physics**: Hold a dedicated Drift control (`C` / `Ctrl` / mobile `DRIFT` pill) to decouple nose orientation from velocity vector, whipping sideways around monoliths, asteroids, or the Singularity, then releasing for a **Snap-Out Boost** surge with camera whip, thruster flare, and harmonic whoosh.
- **Near-Miss Adrenaline**: High-speed skims past stations, asteroids, or architectural beams trigger brief sparks, velocity boost, stereo flyby sound, and flow resonance.
- **Optional Camera Modes**: Cinematic third-person (default), tight close-follow, cockpit/first-person, free photo camera, and optional DRIFT Director framing.
- **Vessel Family & Personalization**: Evolve from one obsidian-brass vessel into distinct unlockable sculptural architectures (ceramic/glass glider, architectural interceptor, harmonic resonance hull) with unique contrail shaders, engine synth voices, and lighting accents.

## Mobile-First Excellence

Mobile is a primary experience, never a shrunken desktop port:
- Ergonomic one-thumb drag steering + dedicated Boost and Drift thumb controls, configurable sensitivity, optional iOS/Android gyroscope steering, and tactile Vibration API feedback where supported.
- Strict 390px viewport HUD verification: zero clipped buttons, clean safe-area padding, orientation-aware layout, and reduced-motion/accessibility alternatives.

---

# 06 - LANDMARK TRANSFORMATION & MUSEUM-WIDE FLYWHEEL

## Evolving All Six Meridian Frontier Landmarks

Each landmark must transition from a standalone trigger into a physical, reactive, interconnected system:

1. **DRIFT MONOLITH (Origin)**: Upgrade the 3D letters into a colossal destructible ceramic-and-brass architectural sculpture with pooled GPU-friendly debris shards, internal luminous core passages, gravitational reassembly sequences, and emergent floating compositions.
2. **Chromatic Harp (East)**: Evolve into a monumental spatial instrument with harmonic chords, frequency-colored shockwaves, procedural accompaniment, playable flight-path melody recording (`?melody=`), and multiplayer duets.
3. **Singularity Slingshot (West)**: Add real TSL gravitational lensing distortion around the event horizon, curved orbital trajectories, risk-reward close-skim overdrive (up to 350+ m/s), Doppler/gravitationally bent audio, and hidden high-energy exit vectors.
4. **Prism Observatory (North)**: Upgrade into a monumental optical laboratory with refractive beams, spectral color splitting, hidden geometry revealed only under aligned light, and **sector-wide emergent impact** (aligning the Prism supercharges nearby landmarks, intensifies the sky palette, and awakens dormant harmonic paths).
5. **Signal Forge Citadel (Southeast)**: Replace the local fake counter with a generative sculpture & beacon hearth where pilots forge bespoke luminous light-and-sound signatures that persist for future visitors (with honest local state offline and real global resonance when online).
6. **Sentinel Arena (Southwest)**: Keep conventional combat strictly optional and secondary to DRIFT's artistic identity. Evolve into a dynamic physical skill playground combining kinetic obstacle rings, reactive precision drones, physics chain-reaction cores, and escalating wave/route mastery.

## Cross-Museum Orbital Atlas Flywheel

Make **Orbital Atlas (`/orbit/`)** the living connective tissue of `thingsunimagined.com`:
- Add **Exhibition 000 - MOTE** (`/exhibitions/mote/`) with a bespoke porcelain-and-gold orbital visor station, and sync wall text, JSON-LD, noscript links, and `public/orbit/index.md` for all active exhibitions (`000`-`005`).
- Give every station a **live ambient signature** reflecting its artwork (acoustic standing-wave rings on *Meniscus*, a sheet of water whose light gathers into words on *Living Encyclopedia*, orbiting wet-pigment orbs on *The Second Hand*, cosmic visor halo on *MOTE*).
- Add **Slipstream Boost Rings** linking major stations and **Museum Passport Unlocks**: docking at museum exhibitions organically unlocks bespoke exhibition-inspired trims, contrails, and engine harmonics carried seamlessly across `/orbit/`, `/exhibitions/drift/`, and `#home-orbit`.

---

# 07 - INTRINSIC ENGAGEMENT & CONCRETE REPLAY ANCHORS

Build around **curiosity, autonomy, tactile mastery, creative expression, discovery, and wonder**. Never use dark patterns, loot boxes, punitive daily streaks, mandatory logins, or grindy XP walls.

Core loop: **Explore -> Discover -> Interact -> Transform -> Create -> Record -> Share -> Return.**

## Three Concrete Non-Manipulative Replay Anchors

1. **The 3-Second Tactile Loop**: Decoupled zero-G drift slides, snap-out boosts, near-miss speed surges, physical Monolith shattering, and instant Chromatic Harp notes keep the hands delighted every few seconds.
2. **The 3-Minute Flow & Emergent Loop**:
   - A clean, diegetic **Flow Resonance** state (`x1` -> `x8`, pitch-climbing harmonic audio + intensifying contrails, non-intrusive HUD) connects all six landmarks via Slipstream Boost Rings so skilled pilots can chain the entire frontier in one unbroken run.
   - **Emergent Cross-Landmark Physics**: Redirecting Prism light, slingshotting out of the Singularity, and sweeping the Harp interact physically rather than staying siloed.
   - **Diegetic 3D Navigation**: Screen-space target lock brackets and minimal edge chevrons make 250+ m/s flight effortless without cluttering the viewport.
3. **The Next-Day Return Loop**:
   - **Daily Seeded Celestial Alignment / Meridian Route**: Generated deterministically from `YYYY-MM-DD` (one shared global gate sequence / anomaly configuration each day, with zero streak penalty if missed).
   - **Asynchronous Ghost Flights**: Race your personal best, the daily top run, or a friend's shared spectral trail.
   - **Personal Exploration Archive**: Local-first (`localStorage` / `IndexedDB`) museum journal storing discovered anomalies, personal bests, saved harp melodies, captured postcards, beacons placed, and unlocked vessel configurations.
   - **Long-Arc Mysteries & Collective Creation**: Multi-step secrets and collaborative celestial artifacts that evolve over weeks while remaining revisit-friendly.

## First-Session Pacing Target

- **0-5s**: Unmistakable visual identity, instant responsiveness, zero forced wall of text.
- **5-15s**: Immediate kinetic delight (drift, warp, smash, or chime).
- **15-60s**: First genuine surprise/discovery (landmark reaction or slingshot).
- **1-3m**: Meaningful agency, emergent chaining, or creative expression.
- **3-5m**: Awareness of deeper secrets, other stations, or something worth capturing and sharing.

---

# 08 - PRODUCT-NATIVE VIRALITY, CAPTURE LADDER & LIVE SHARED SKY

Every share should act as a direct playable invitation into DRIFT.

## Browser-Realistic Capture Ladder (Works Everywhere, Including iOS Safari)

1. **Tier 1 - Flight Postcard (PNG, 100% Cross-Browser)**: One-tap high-res snapshot compositing the live canvas with restrained Things Unimagined Aperture typography (location, peak speed, flow/melody signature, daily seed #, deep link) via `navigator.share` or download.
2. **Tier 2 - 9:16 & 16:9 Short Clips + DRIFT Director**: Rolling 8-second capture buffer or deterministic ghost-replay re-render using `canvas.captureStream()` + Web Audio (`MediaRecorder` / WebCodecs where reliably supported), plus optional cinematic camera angles for TikTok, Reels, Shorts, X, Reddit, and Discord.
3. **Tier 3 - Honest Mobile Fallback**: On browsers with restrictive media encoding (such as constrained iOS Safari), provide a one-tap **Clean Cinema / Screen-Record Mode** (hides HUD, frames 9:16/16:9 cleanly, triggers slow-mo or director cam) rather than a broken exporter.

Never auto-publish without explicit user permission.

## Playable Deep Links & Asynchronous Social Loops

- **Ghost Challenges (`?ghost=<id-or-hash>`)**: Compact 10 Hz flight spline + vessel trim lets anyone click a link and immediately fly side-by-side against a friend's spectral trail with live split feedback.
- **Shareable Sky Melodies (`?melody=...`)**: Compact note-and-timing hash from the Chromatic Harp that plays back an aerial musical path or lets friends fly a duet over it.
- **Deterministic Seeds & Routes (`?seed=...`, `?landmark=...`)**: Drop recipients directly into a specific anomaly, alignment, or creative installation.
- **Internal Content Generation Mode**: Built-in clean director presets (9:16 / 16:9, HUD hide, orbit dolly, slow-mo) so Things Unimagined can capture editorial reels directly from live builds.

## Production Shared Sky (Cloudflare Worker + Durable Object)

Promote `drift-preview/server/relay.mjs` to a production Cloudflare Worker + Durable Object (matching Things Unimagined's existing Worker architecture) with explicit CSP whitelisting in `public/_headers`:
- **Live Spectral Pilots**: Interpolated peer vessels with ribbon trails in `/orbit/`, `/exhibitions/drift/`, and visible live inside the `#home-orbit` homepage preview card.
- **Verified Global Signal Forge**: Genuine global counter + live golden shockwaves synchronized across connected pilots when anyone ignites the hearth.
- **Persistent Beacons With Flyby Telemetry**: Optional curated callsign/short transmission and a real flyby chime counter (*"42 pilots passed your beacon"*), with rate-limiting, moderation guardrails, and graceful local-only fallback when offline.
- **Low-Concurrency Resilience**: Every multiplayer feature must feel magical with 1 pilot and extraordinary with 50.

---

# 09 - SIGNATURE SPECTACLES, GENERATIVE AUDIO & EMOTIONAL RANGE

## Signature Spectacles (Introduce Progressively as Vertical Slices)

Design interactive, discoverable set-pieces that pass the 10-Second Test and feel impossible in conventional browser games:
- **The Shattering** - A colossal structure fractures into reactive architectural shards before reassembling into a new geometry.
- **The Cosmic Orchestra** - Giant celestial structures weave flight paths into evolving generative harmony.
- **The Awakening** - Interconnected landmark triggers bring an entire quiet sector to luminous life.
- **The Fold / The Impossible Horizon** - Gravitational lensing and curved space bend distant landmarks into surreal proximity.
- **The Encounter** - A massive living celestial organism drifts through the sector and subtly responds to the pilot's craft.
- **The Universe Within / The Inversion / The Convergence / The Birth of a World** - Reserved for later regions and collective milestones.

## Sound as a Defining Instrument

Treat DRIFT as a musical instrument disguised as a cosmos:
- Velocity shapes harmonic texture and subtle pulse; proximity shifts modal chords per station/landmark; gravitational wells bend pitch and filter warmth; other pilots add gentle harmonic voices; deliberate stillness and silence create emotional contrast.
- Strictly respect browser autoplay policies, mute/Calm preferences, and smooth gain envelopes.

## Emotional Breadth

Design deliberately for wonder, playfulness, precision tension, serenity, curiosity, and quiet awe. Never over-stimulate every square meter of space.

---

# 10 - QUANTITATIVE PERFORMANCE BUDGETS, DISCOVERABILITY & ANALYTICS

## Hard Performance Budgets

| Metric | Desktop Target | Modern Mobile Target | Hard Failure Gate |
| :--- | :--- | :--- | :--- |
| Frame Rate | 60 FPS (120 Hz capable) | 45-60 FPS steady | Sustained < 30 FPS on modern mobile |
| Time to First Interactive Frame | < 1.5s | < 2.5s on 4G | Blocking splash or > 4s cold load |
| Draw Calls (Active Scene) | < 250 | < 120 | Unbounded / growing draw calls |
| Renderer Compatibility | WebGPU + WebGL2 parity | WebGPU + WebGL2 parity | Any WebGPU-only black screen or shader warning |
| Memory / Runtime Stability | Zero unbounded arrays/meshes | Zero thermal runaway / leaks | Any uncaught console error or leak across 10m flight |
| Initial JS Bundle | Keep close to current ~1.2 MB ceiling per entry | Lazy-load heavy optional capture/region modules | Unjustified multi-MB asset/WASM bloat |

## Discoverability & Ethical Measurement

- Keep crawlable wall text, plain Markdown twins (`index.md`), canonical URLs, JSON-LD, OG images, and `<noscript>` navigation accurate on `/orbit/` and `/exhibitions/drift/`.
- Measure experience quality with privacy-respecting telemetry (no invasive fingerprinting): time to first interaction, first discovery, control comprehension, voluntary session length, capture usage, shared-link-to-play conversion, and mobile vs. desktop frame stability. Always record baselines before major changes.

---

# 11 - VERTICAL-SLICE ROADMAP & EXECUTION PROTOCOL

Execute through **5 verifiable vertical slices** rather than an 8-phase waterfall, bringing viral sharing and live presence online early so every milestone can be recorded, shared, and tested by real humans.

## Phase 0 - Time-Boxed Audit & Baseline (Max 1 Session)
- Inspect live `/orbit/`, `/exhibitions/drift/`, `#home-orbit`, standalone `web/*`, git branches, and `surface-vehicle.patch` in a real headless browser (desktop 1440x900 + mobile 390x844, WebGPU + WebGL2).
- Capture baseline screenshots, draw-call/FPS readings, and bug list (including the local `forgeCount = 1042` issue, missing MOTE `000` station, and stale wall text/standalone labels).
- Commit the 4 lean docs (`AGENTS.md`, `PROJECT_DRIFT.md`, `ARCHITECTURE.md`, `HANDOFF.md`) on feature branches and move immediately into Phase 1 code.

## Phase 1 - Tactile Flight, Iconic Cohesion & Museum Sync
- Implement true **Zero-G Decoupled Drift + Snap-Out Boost + Near-Miss Rush** across `/orbit/` and `/exhibitions/drift/`.
- Add **Diegetic 3D Screen-Space HUD** (lock-on target brackets + off-screen directional chevrons, hidden cleanly in `tu-window` mode).
- Add **Flow Resonance Chain (`x1`-`x8`)**, Slipstream Boost Rings, pooled particle/explosion recycling, and harmonic combo audio.
- Add **Exhibition 000 - MOTE** to Orbital Atlas, sync wall text/JSON-LD/`index.md` for `000`-`005`, share `AchievementStore` trims/contrails across Atlas + Meridian, add **Museum Passport** unlocks, and clean up standalone shells.
- Replace hardcoded `forgeCount = 1042` with honest local echo state pending Phase 3's global backend.

## Phase 2 - Showpiece Landmarks & Emergent Interaction (Pass the 10-Second Test)
- Transform **DRIFT MONOLITH** (physical shattering shards, gravitational reassembly, luminous interior passages).
- Transform **Chromatic Harp** (chord synthesis, spatial light waves, playable melody recorder) and **Singularity Slingshot** (TSL gravitational lensing rim, curved high-speed orbits, audio warp).
- Connect landmarks physically (**Prism Observatory** completion triggers sector-wide Resonance Overdrive affecting light, sky, and nearby structures).
- Refine sculptural vessel presentation, additional camera views (close-follow / cockpit / photo cam), and mobile haptics/sensitivity tuning.

## Phase 3 - Viral Infrastructure & Live Shared Sky
- Ship the **Capture Ladder**: PNG Flight Postcards (Aperture typography), 9:16/16:9 clip export + Clean Cinema Mode fallback for iOS Safari, and DRIFT Director framing.
- Ship **Playable Deep Links**: Daily Seeded Meridian Route (`YYYY-MM-DD`), compact URL-encoded **Asynchronous Ghost Flights (`?ghost=`)**, and **Shareable Harp Melodies (`?melody=`)**.
- Deploy the **Cloudflare Worker + Durable Object Shared Sky** (`wss://...` + CSP update in `_headers`): live spectral pilots across `/orbit/`, `/exhibitions/drift/`, and `#home-orbit`, verified global Signal Forge count + live shockwaves, and persistent beacons with flyby counters.

## Phase 4 - Remaining Landmarks, Personal Archive & First New Visual Region
- Upgrade **Signal Forge Citadel** into a generative sculpture/beacon creator and evolve **Sentinel Arena** into a non-generic kinetic physics/precision playground.
- Build the local-first **Personal Exploration Archive** (discoveries, PBs, saved melodies, postcards, passport trims).
- Prototype the first radical Tier-2 visual region commission (**The Porcelain Expanse** or **The Ink Sea**) with its own materials, physical law, and generative soundscape.

## Phase 5 - Validation, Horizon Expansion & Controlled Release
- Real-device testing (iPhone, iPad, Android, desktop WebGPU/WebGL2), accessibility audit, load/cost validation on the Durable Object relay, complexity pruning, and owner-approved promotion to production `main`.

## Per-Milestone Execution Loop

For every milestone:
1. Inspect live rendered state before editing.
2. Implement the highest-value slice cleanly (no partial stubs presented as done).
3. Build via `npm run build:museum` (and check standalone `npm run build`).
4. Visually verify in a real browser across desktop (1440x900) and mobile (390x844) on `/orbit/`, `/exhibitions/drift/`, and homepage `/#home-orbit` (checking WebGL2 fallback and zero console/shader errors).
5. Capture a real 10-second verification clip or multi-frame sequence and measure FPS/draw calls.
6. Update `HANDOFF.md` / `ARCHITECTURE.md` and commit clean checkpoints on feature branches.

---

# 12 - THE ULTIMATE SUCCESS CRITERION

DRIFT succeeds when visitors discover it unexpectedly, feel immediate tactile wonder, return voluntarily, record moments without being prompted, share playable links their friends immediately fly inside, and remember how it made them feel.

**DRIFT**
**An explorable universe of impossible things.**
**Beyond the imaginable.**
