# DRIFT Shared Sky - Cloudflare Worker + Durable Object Relay

Production-ready WebSocket relay for **Things Unimagined - Project DRIFT** (`/orbit/`, `/exhibitions/drift/`, and the `#home-orbit` live portal).

## Architecture

- **SQLite Durable Objects (`new_sqlite_classes = ["SharedSkyRoom"]`)**: Compatible with the Cloudflare Workers **Free** plan.
- **WebSocket Hibernation API (`ctx.acceptWebSocket`, `webSocketMessage`, `webSocketClose`)**: Idle connected pilots incur zero wall-clock compute cost.
- **Sector & Private Room Partitioning**: Routes cleanly by `?sector=orbit|meridian|porcelain` and optional `?room=<slug>` (defaults to `public`). Entering *The Porcelain Expanse* switches cleanly to `sector=porcelain` so Meridian and Porcelain pilots stay spatially isolated.
- **Verified Global Signal Forge Resonance (Protocol v4)**: Persists `forge_state.echo_count` in Durable Object SQLite storage and broadcasts live `forge_echo` golden shockwaves with optional sanitized generative sculpture signatures (`sig: { form, chord, palette }`) across connected Meridian pilots (100% backward compatible with Phase 3 clients).
- **ADR-011 Compliant**: Zero user-dropped beacons; focuses strictly on live spectral pilots (with synced vessel trim tints) and verified Signal Forge resonance.
- **Guardrails**: Strict `Origin` validation via `ALLOWED_ORIGINS`, payload clamping, 1 KB max frame cap, per-socket rate limiting (25 msgs/sec), and 2.5s Signal Forge cooldown.

## Endpoints

- `GET /health` - Service health and protocol metadata (`protocol: 4`).
- `GET /stats` - Live pilot counts per sector (`orbit`, `meridian`, `porcelain`) and verified global Signal Forge `forgeCount` (for `#home-orbit` social proof when enabled).
- `GET /ws?sector=meridian&room=public` - WebSocket upgrade into the corresponding `SharedSkyRoom` Durable Object.

## Local Development

```bash
cd worker
npm install
npm run dev
```

Or test end-to-end with the zero-dependency Node relay speaking the exact same Phase 4 protocol from the repository root:

```bash
npm run dev
# Then open /exhibitions/drift/?relay=ws://localhost:8000/ws or /orbit/?relay=ws://localhost:8000/ws
```

## Production Deployment (Live)

- **Worker Name**: `drift-shared-sky` (`worker/wrangler.toml`)
- **Live Custom Domain**: `https://drift.thingsunimagined.com`
  - WebSocket endpoint: `wss://drift.thingsunimagined.com/ws` (`DEFAULT_RELAY_URL` in `flight/presence.js`)
  - Health probe: `https://drift.thingsunimagined.com/health`
  - Live stats: `https://drift.thingsunimagined.com/stats`
  - Browser visit to `https://drift.thingsunimagined.com/` redirects (`302`) to `https://thingsunimagined.com/exhibitions/drift/`.
- **Cloudflare Workers Builds Settings**:
  - Root directory: `worker`
  - Build command: *(blank)*
  - Deploy command: `npx wrangler deploy`
  - Build variable: `SKIP_DEPENDENCY_INSTALL=true` (pure zero-dep Worker module)
- **Scoped CSP**: `things-unimagined/public/_headers` permits `wss://drift.thingsunimagined.com` and `https://drift.thingsunimagined.com` in `connect-src` (plus `media-src 'self' blob:`) for `/orbit/*` and `/exhibitions/drift/*`.
- **Offline / Local Override**: Pass `?relay=ws://localhost:8000/ws` for local `server/relay.mjs` testing, or `?relay=off` to run cleanly solo without opening a socket.

