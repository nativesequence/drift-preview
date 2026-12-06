# DRIFT Shared Sky - Cloudflare Worker + Durable Object Relay

Production-ready WebSocket relay for **Things Unimagined - Project DRIFT** (`/orbit/`, `/exhibitions/drift/`, and the `#home-orbit` live portal).

## Architecture

- **SQLite Durable Objects (`new_sqlite_classes = ["SharedSkyRoom"]`)**: Compatible with the Cloudflare Workers **Free** plan.
- **WebSocket Hibernation API (`ctx.acceptWebSocket`, `webSocketMessage`, `webSocketClose`)**: Idle connected pilots incur zero wall-clock compute cost.
- **Sector & Private Room Partitioning**: Routes cleanly by `?sector=orbit|meridian` and optional `?room=<slug>` (defaults to `public`).
- **Verified Global Signal Forge Resonance**: Persists `forge_state.echo_count` in Durable Object SQLite storage and broadcasts live `forge_echo` golden shockwaves across connected Meridian pilots.
- **ADR-011 Compliant**: Zero user-dropped beacons; focuses strictly on live spectral pilots (with synced vessel trim tints) and verified Signal Forge resonance.
- **Guardrails**: Strict `Origin` validation via `ALLOWED_ORIGINS`, payload clamping, 1 KB max frame cap, per-socket rate limiting (25 msgs/sec), and 2.5s Signal Forge cooldown.

## Endpoints

- `GET /health` - Service health and protocol metadata.
- `GET /stats` - Live pilot counts per sector (`orbit`, `meridian`) and verified global Signal Forge `forgeCount` (for `#home-orbit` social proof when enabled).
- `GET /ws?sector=meridian&room=public` - WebSocket upgrade into the corresponding `SharedSkyRoom` Durable Object.

## Local Development

```bash
cd worker
npm install
npm run dev
```

Or test end-to-end with the zero-dependency Node relay speaking the exact same Phase 3 protocol from the repository root:

```bash
npm run dev
# Then open /exhibitions/drift/?relay=ws://localhost:8000/ws or /orbit/?relay=ws://localhost:8000/ws
```

## Deploying to Production

1. Deploy the Worker:

```bash
cd worker
npm install
npm run deploy
```

Note your deployed Worker host (for example `drift-shared-sky.<your-subdomain>.workers.dev`).

2. Flip `DEFAULT_RELAY_URL` in `flight/presence.js` from `null` to your deployed `wss://` endpoint:

```js
export const DEFAULT_RELAY_URL = 'wss://drift-shared-sky.<your-subdomain>.workers.dev/ws'
```

3. Rebuild the museum bundles (`npm run build:museum`) and add the scoped CSP `connect-src` allowance in `nativesequence/things-unimagined/public/_headers` for `/orbit/*`, `/exhibitions/drift/*`, and `/` (if `#home-orbit` uses the live relay):

```
/orbit/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' wss://drift-shared-sky.<your-subdomain>.workers.dev https://drift-shared-sky.<your-subdomain>.workers.dev https://cloudflareinsights.com; worker-src 'self'; media-src 'self' blob:; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'none'; object-src 'none'; upgrade-insecure-requests

/exhibitions/drift/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' wss://drift-shared-sky.<your-subdomain>.workers.dev https://drift-shared-sky.<your-subdomain>.workers.dev https://cloudflareinsights.com; worker-src 'self'; media-src 'self' blob:; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'none'; object-src 'none'; upgrade-insecure-requests
```

4. Keep `DEFAULT_RELAY_URL = null` until the Worker is deployed so production builds never emit failed WebSocket console errors.
