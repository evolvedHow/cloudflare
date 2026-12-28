# ClarityPath on Cloudflare

Home for the Cloudflare Workers that serve ClarityPath as a whole. Each Worker
has its own folder and its own `wrangler.toml`, and deploys on its own. There is
no `wrangler.toml` at the top level, on purpose.

## Workers in this repo

| Folder | Worker | What it does |
|---|---|---|
| `routes/` | `app-claritypath-proxy` | Answers `claritypath.us/*` and proxies each path to its app, using `routes/routes.json` |
| `website/` | `namba-claritypath` | Serves the homepage; `routes/` sends `/` here |

Deploy one Worker from its folder:

```zsh
cd routes            # or website
wrangler deploy --dry-run
wrangler deploy
```

Both configs pin the ClarityPath `account_id`, so a login to another Cloudflare
account fails instead of deploying to the wrong place.

### Add or change a route

Edit `routes/routes.json`, then deploy `routes/`. Each entry has a `main_url`,
and optionally a `backup_url` and a list of `aliases`. Keep `aliases` inside the
entry's own braces.

The worker replaces a 404 from an app with its own text. Set `"pass_404": true` on an
entry whose own 404s must reach the browser, such as an API.

### Add a Worker

Create a folder with its own `wrangler.toml` and add it to the table above. A
Worker that belongs to one app goes in that app's repo and is listed below.

## Workers kept in other repos

Paths are relative to `~/codebox/claritypath`.

| Worker | Code | What it does | Deploy |
|---|---|---|---|
| `kula-vault` | `kula/worker` | Family tree storage for KULA (R2) | `node scripts/vault.mjs`; see `kula/worker/README.md` |
| `luxmily-worker` | `luxmily/worker` | AI advice API for LUXMILY | `npx wrangler deploy` from `luxmily/worker` |
| `civicdna-narrative` | `civicdna/worker` | AI narrative endpoint for CIVICDNA | `npx wrangler deploy` from `civicdna/worker` |
| `surya-vadyaar-bot` | `surya-vadyaar/bot` | Bot for SURYA VADYAAR | `npm run bot:deploy` from `surya-vadyaar` |
| `pong-rooms` | `pong/worker` | Online two-player rooms for PONG | `wrangler deploy` from `pong/worker` |
| `edgevault` | `vault` (code developed in `edgevault`) | Secrets vault | `npm run deploy` from `vault` |

`vault` holds real secrets. Never copy its files into this repo.
