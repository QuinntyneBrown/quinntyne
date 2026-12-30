# Quinntyne Life OS

This repository hosts independent applications under `apps/`: the local Life OS workspace (`apps/workspace/`) and standalone static public sites (`apps/public-sites/<slug>/`).

Each application owns completely independent specs, design system, detailed designs, issues, mocks, journeys, verification docs, components, assets, and E2E tests. See [`AGENTS.md`](AGENTS.md) for the independence rules and the drop-in pattern for adding a new public site.

## Prerequisites

- Node.js 22.13 or later
- Local PostgreSQL 16 (e.g. `brew services start postgresql@16`)
- `npm ci` and `npx playwright install chromium` once

## Run & deploy locally

All applications declare their own `"localHost"` in `apps/workspace/workspace.json` or `apps/public-sites/<slug>/site.json`.

| URL | Application |
| --- | --- |
| `https://quinntyne.local` | Personal public site |
| `https://coaching.quinntyne.local` | Coaching public site |
| `https://events.quinntyne.local` | Events public site |
| `https://marketplace.quinntyne.local` | Marketplace public site |
| `https://photography.quinntyne.local` | Photography portfolio |
| `https://spin.quinntyne.local` | Spin app |
| `https://os.quinntyne.local` | Life OS workspace |

### Commands

| Command | Purpose |
| --- | --- |
| `npm run db:setup` | Create `quinntyne_workspace` and `quinntyne_workspace_test` databases and initialize schema |
| `npm run db:reset` | Drop and recreate `quinntyne_workspace` |
| `npm run deploy:local` | Build all apps, configure PostgreSQL, local CA/TLS, `/etc/hosts`, `pf` forwarding, and LaunchAgents |
| `npm run redeploy:local` | Rebuild, refresh DB/TLS if needed, and restart LaunchAgents (no `sudo` required) |
| `npm run status:local` | Check PostgreSQL, LaunchAgents, network config, TLS trust, and live HTTPS status for all 7 apps |
| `npm run logs:local` | Show recent workspace and gateway logs |
| `npm run undeploy:local` | Stop/remove LaunchAgents, `pf` daemon, loopback alias, and managed `/etc/hosts` block |
| `npm start` / `npm run start:workspace` | Start the workspace in the foreground (`http://127.0.0.1:4280/today`) |
| `npm run start:gateway` | Start the local HTTPS/HTTP host-routing gateway in the foreground (`:4290` / `:4291`) |
| `npm run start:sites` | Serve all discovered public sites with a hub index (`http://127.0.0.1:4281/`) |
| `npm run start:all` | Build and run the workspace and all public sites together |
| `npm run build` / `npm run build:all` | Check workspace and build all discovered public sites into `dist/<slug>/` |
| `npm run build -- <slug>` | Build a single public site |
| `npm run build:workspace` | Syntax-check workspace server/frontend and required assets |
| `npm run screenshots` | Capture Playwright CLI screenshots of all running apps (`docs/screenshots/`) |
| `npm test` | Build all apps and run every app's tests, local-deploy tests, and the repo isolation guard |
| `npm run test:workspace` | Run workspace acceptance tests against isolated PostgreSQL schemas |
| `npm run test:sites` | Run all public-site acceptance test suites |
| `npm run test:isolation` | Run repository isolation guard |

## Explore the workspace

The workspace stores data in PostgreSQL (`DATABASE_URL`, defaulting to `postgres://127.0.0.1:5432/quinntyne_workspace`), with encrypted `.life` backups and logs stored in `~/.life-os/`. Pass `-- --read-only` to block API writes or `-- --viewer` for a limited read-only session.

- Offline HTML prototype: open [`apps/workspace/docs/mocks/pages/today/default.html`](apps/workspace/docs/mocks/pages/today/default.html) or [`apps/workspace/docs/mocks/index.html`](apps/workspace/docs/mocks/index.html) directly in a browser.
- Design system: open [`apps/workspace/docs/design-system/index.html`](apps/workspace/docs/design-system/index.html).
- Verification and operating limits: see [`apps/workspace/docs/verification.md`](apps/workspace/docs/verification.md).

## Public sites

Static public sites are auto-discovered from `apps/public-sites/*/site.json`. Each builds to a self-contained `dist/<slug>/` directory with its own fonts, images, styles, script bundle, and `_headers` security policy. See [`docs/public-sites-build.md`](docs/public-sites-build.md) and [`docs/screenshots/README.md`](docs/screenshots/README.md).
