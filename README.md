# Motion Studio

Motion Studio is an original, mobile-first portfolio AI media studio built with React, Vite, TypeScript, Tailwind CSS, and a single Cloudflare Worker serving both static assets and `/api` routes.

> **Current milestone:** App shell only (dark studio theme, original artwork, tool registry, navigation, and `GET /api/health`). AI generation bindings (Workers AI, D1 usage limits) are deferred to later approved milestones.

## Routes & Tool Registry

All navigation and gallery cards render from [`src/tools/registry.ts`](src/tools/registry.ts):

| Route | Title | Status | Notes |
| --- | --- | --- | --- |
| `/` | Home | `live` | Hero stage and large studio gallery |
| `/image` | Image | `preview` | Still frame studio shell |
| `/motion` | Motion | `preview` | Camera arc & kinetic motion shell |
| `/voice` | Voice | `preview` | Booth narration shell |
| `/video` | Video | `needs-key` | Cinema sequence shell (external key or free-tier fallback needed) |
| `/about` | About | `live` | Project guardrails, route status list, and live `/api/health` check |

## Worker API

Handled by [`worker/index.ts`](worker/index.ts) via `run_worker_first: ["/api/*"]` in [`wrangler.jsonc`](wrangler.jsonc):

- `GET /api/health` — returns `200 OK` JSON (`{ ok, service, status, timestamp }`) with `Cache-Control: no-store`.
- Other methods on `/api/health` — returns `405 Method Not Allowed`.
- Unknown `/api/*` paths — returns `404 Not Found` JSON.

## Deploy on Cloudflare Workers Builds (Phone Browser)

No local terminal commands are required. Deploy straight from GitHub in the Cloudflare dashboard:

1. Open [dash.cloudflare.com](https://dash.cloudflare.com/) in your phone browser and sign in.
2. Open the menu and go to **Workers & Pages**.
3. Tap **Create application**.
4. Choose **GitHub** (authorize Cloudflare to access GitHub if prompted).
5. Select the repository **`mortalmaruf/motion-studio`**.
6. Enter these build settings:
   - **Worker name:** `motion-studio` *(must match `"name"` in `wrangler.jsonc`)*
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/` *(leave default)*
7. Tap **Save and Deploy**.
8. Wait for the first build log to complete, then open your provided `https://motion-studio.<your-subdomain>.workers.dev` URL.
9. Verify the Worker API by opening `https://motion-studio.<your-subdomain>.workers.dev/api/health` — you should see:
   ```json
   {
     "ok": true,
     "service": "motion-studio",
     "status": "healthy",
     "timestamp": "..."
   }
   ```

Every future push to `main` automatically triggers a new build and deploy.

## Free-Tier Notes

- **Workers Static Assets:** Requests matching static files (HTML, CSS, JS, images) are free and unlimited.
- **Workers Script (`/api/*`):** Only requests matching `/api/*` invoke the Worker script, keeping usage well within the Workers Free tier.
- **Workers Builds:** Free CI/CD from GitHub with no credit card required for this app shell.
- **Bindings:** No unprovisioned D1 or Workers AI bindings are configured yet so the initial deploy succeeds without extra setup.

## Project Rules

See [`AGENTS.md`](AGENTS.md) for the full project rules.