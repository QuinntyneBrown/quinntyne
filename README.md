# Quinntyne Life OS

This repository hosts independent applications under `apps/`: the local Life OS workspace (`apps/workspace/`) and standalone static public sites (`apps/public-sites/<slug>/`).

Each application owns completely independent specs, design system, detailed designs, issues, mocks, journeys, verification docs, components, assets, and E2E tests. See [`AGENTS.md`](AGENTS.md) for the independence rules and the drop-in pattern for adding a new public site.

## Run locally

Use Node.js 22.13 or later. Run `npm ci` and `npx playwright install chromium` once, then:

| Command | Purpose | Default URL(s) |
| --- | --- | --- |
| `npm start` / `npm run start:workspace` | Start the local Life OS workspace | `http://127.0.0.1:4280/today` |
| `npm run start:sites` | Serve all discovered public sites with a hub index | `http://127.0.0.1:4281/` |
| `npm run start:all` | Build and run the workspace and all public sites together | `4280/today` and `4281/` |
| `npm run build` / `npm run build:all` | Check workspace and build all discovered public sites into `dist/<slug>/` | — |
| `npm run build -- <slug>` | Build a single public site | — |
| `npm run build:workspace` | Syntax-check workspace server/frontend and required assets | — |
| `npm run screenshots` | Capture Playwright CLI screenshots of all running apps | Saved in `docs/screenshots/` |
| `npm test` | Build all apps and run every app's tests plus the repo isolation guard | — |

Run one application's tests in isolation with `node --test <app>/tests/*.test.js`.

## Explore the workspace

The workspace binds to loopback and stores SQLite records in `~/.life-os/workspace.sqlite`. Pass `-- --read-only` to block API writes or `-- --viewer` for a limited read-only session.

- Offline HTML prototype: open [`apps/workspace/docs/mocks/pages/today/default.html`](apps/workspace/docs/mocks/pages/today/default.html) or [`apps/workspace/docs/mocks/index.html`](apps/workspace/docs/mocks/index.html) directly in a browser.
- Design system: open [`apps/workspace/docs/design-system/index.html`](apps/workspace/docs/design-system/index.html).
- Verification and operating limits: see [`apps/workspace/docs/verification.md`](apps/workspace/docs/verification.md).

## Public sites

Static public sites are auto-discovered from `apps/public-sites/*/site.json`. Each builds to a self-contained `dist/<slug>/` directory with its own fonts, images, styles, script bundle, and `_headers` security policy. See [`docs/public-sites-build.md`](docs/public-sites-build.md) and [`docs/screenshots/README.md`](docs/screenshots/README.md).
