# Motion Studio

Motion Studio is an original, mobile-first portfolio AI media studio built with React, Vite, TypeScript, Tailwind CSS, and a single Cloudflare Worker serving static assets and `/api` routes.

> **Current milestone:** Phase 2 — live **Image** tool powered by Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`), D1 daily usage limits, and Cloudflare Turnstile bot protection.

## Routes & Tool Registry

All navigation and gallery cards render from [`src/tools/registry.ts`](src/tools/registry.ts):

| Route | Title | Status | Notes |
| --- | --- | --- | --- |
| `/` | Home | `live` | Hero stage and large studio gallery |
| `/image` | Image | `live` | FLUX.1 schnell text-to-image, style chips, Turnstile, PNG/JPG download, Send to Motion |
| `/motion` | Motion | `preview` | Receives handed-off frames from `/image` via `sessionStorage` |
| `/voice` | Voice | `preview` | Booth narration shell |
| `/video` | Video | `needs-key` | Cinema sequence shell (external key or free-tier fallback needed) |
| `/about` | About | `live` | Project guardrails, route status list, and live `/api/health` check |

## Worker API

Handled by [`worker/index.ts`](worker/index.ts) and [`worker/imageHandler.ts`](worker/imageHandler.ts) via `run_worker_first: ["/api/*"]` in [`wrangler.jsonc`](wrangler.jsonc):

- `GET /api/health` — returns `200 OK` JSON (`{ ok, service, status, timestamp }`) with `Cache-Control: no-store`.
- `GET /api/config` — returns `200 OK` JSON (`{ ok, turnstileSiteKey }`) with `Cache-Control: no-store`. Never exposes secrets.
- `POST /api/image` — accepts `{ prompt, style, turnstileToken }`:
  - Validates `prompt` (3–300 chars), `style` (allowlist in `src/tools/imageStyles.ts`), and `turnstileToken`. Rejects invalid input with `400` JSON.
  - Verifies Turnstile token server-side via `https://challenges.cloudflare.com/turnstile/v0/siteverify` using `TURNSTILE_SECRET_KEY`. Rejects invalid/expired tokens with `403` JSON.
  - Enforces daily UTC limits in D1 (`motion-studio-db`): **5 images per visitor per day** and **100 images site-wide per day**, resetting at `00:00 UTC`. Visitors are stored only as a salted SHA-256 hash (`SHA-256(salt + ":" + dayUtc + ":" + ip)`), never raw IP addresses. Returns `429` JSON when a limit is hit.
  - Calls `@cf/black-forest-labs/flux-1-schnell` (`steps: 4`) via the `AI` binding and returns native binary `image/jpeg` with `Cache-Control: no-store`.
  - Never logs prompts, Turnstile tokens, secrets, or raw IP addresses.
  - On Workers AI failure, rolls back the reserved quota count and returns `502` JSON.

## Cloudflare Dashboard Setup (Phone Browser)

No local terminal commands are required.

### 1. Deploy the Worker from GitHub (if not already connected)
1. Open [dash.cloudflare.com](https://dash.cloudflare.com/) in your phone browser and sign in.
2. Open the menu → **Workers & Pages** → **Create application**.
3. Choose **GitHub** and select **`mortalmaruf/motion-studio`**.
4. Configure:
   - **Worker name:** `motion-studio` *(must match `"name"` in `wrangler.jsonc`)*
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/` *(leave default)*
5. Tap **Save and Deploy**.

### 2. Create the D1 Table Schema
*(The D1 database `motion-studio-db` with ID `33679168-db44-4c9b-970e-cad2e822ab8b` is already wired into `wrangler.jsonc`.)*

1. Open [dash.cloudflare.com](https://dash.cloudflare.com/) → menu → **Storage & Databases** → **D1 SQL database**.
2. Tap **`motion-studio-db`** → **Console**.
3. Paste the contents of [`migrations/0001_image_usage.sql`](migrations/0001_image_usage.sql):
   ```sql
   CREATE TABLE IF NOT EXISTS image_usage_visitor (
     day_utc TEXT NOT NULL,
     visitor_hash TEXT NOT NULL,
     count INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (day_utc, visitor_hash)
   );

   CREATE TABLE IF NOT EXISTS image_usage_daily (
     day_utc TEXT NOT NULL PRIMARY KEY,
     count INTEGER NOT NULL DEFAULT 0
   );
   ```
4. Tap **Execute**.

### 3. Create a Turnstile Widget
1. Cloudflare Dashboard → menu → **Turnstile** → tap **Add widget**.
2. Enter:
   - **Widget name:** `Motion Studio`
   - **Region:** `Rest of World`
   - **Hostname:** your `motion-studio.<your-subdomain>.workers.dev` hostname
   - **Widget mode:** `Managed`
3. Tap **Create**.
4. Copy both the **Site Key** (public) and **Secret Key** (private — never paste into GitHub or chat).

### 4. Add Secrets, Site Key & Confirm Bindings
1. Cloudflare Dashboard → **Workers & Pages** → **`motion-studio`** → **Settings**.
2. Under **Variables and Secrets**, tap **Add** for each:
   - Type: **Secret** | Name: `TURNSTILE_SECRET_KEY` | Value: your Turnstile Secret Key
   - Type: **Secret** | Name: `IP_HASH_SALT` | Value: a long random passphrase you invent
   - Type: **Text** | Name: `TURNSTILE_SITE_KEY` | Value: your Turnstile Site Key
3. Tap **Deploy / Save**.
4. Under **Bindings**, confirm both bindings are present (auto-synced from `wrangler.jsonc` on deploy, or add manually if missing):
   - **Workers AI** → variable name `AI`
   - **D1 database** → variable name `DB` → database `motion-studio-db`

### 5. Verify Live
1. Open `https://motion-studio.<your-subdomain>.workers.dev/api/health` → confirm `"ok": true`.
2. Open `/image` on your phone, complete the Turnstile check, enter a prompt, pick a style, and generate one real image.

## Free-Tier Notes

- **Workers AI Free:** 10,000 Neurons/day (resets `00:00 UTC`). `@cf/black-forest-labs/flux-1-schnell` costs `4.80` neurons per `512×512` tile + `9.60` neurons per step (`steps: 4`), so 100 images/day (~5,760 neurons) fits inside the Free daily allocation.
- **Image Format:** FLUX.1 schnell returns native JPEG (`image/jpeg`). PNG and JPG downloads both happen in the browser with no paid image transformation service.
- **Workers Static Assets:** Static file requests are free and unlimited.
- **Turnstile Free:** Free for up to 20 widgets per account.

## Project Rules

See [`AGENTS.md`](AGENTS.md) for the full project rules.