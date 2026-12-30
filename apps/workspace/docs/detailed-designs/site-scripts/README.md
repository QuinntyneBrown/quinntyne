# Site build, start scripts, and browser verification

[Issue 125](../../../issues/125-site-build-start-scripts-and-browser-screenshots.md) implements [L1-024](../../../specs/L1.md#l1-024) / [L2-090](../../../specs/L2.md#l2-090) for journey `J64`. Zero new npm dependencies are introduced.

## Script matrix (`package.json`)

| Script | Action | Default loopback URL(s) |
|---|---|---|
| `npm run build` / `npm run build:all` | Check workspace ESM syntax/assets and build all 6 public sites | — |
| `npm run build:workspace` | Check `server/*.js` and `frontend/*.js` syntax and required workspace assets | — |
| `npm run build:sites` | Build all 6 public sites (`personal`, `portfolio`, `coaching`, `marketplace`, `spin`, `events`) | — |
| `npm run build:personal` .. `npm run build:events` | Build the named public site plus shared fonts (and cached images when needed) | — |
| `npm start` / `npm run start:workspace` | Start the Life OS workspace (`server/main.js`) | `http://127.0.0.1:4280/today` |
| `npm run start:sites` | Build and serve all 6 public sites with a launcher hub at `/` | `http://127.0.0.1:4281/` |
| `npm run start:personal` | Build and serve only `personal` (+ shared assets) | `http://127.0.0.1:4282/personal/` |
| `npm run start:portfolio` | Build and serve only `portfolio` (+ shared assets) | `http://127.0.0.1:4283/portfolio/` |
| `npm run start:coaching` | Build and serve only `coaching` (+ shared assets) | `http://127.0.0.1:4284/coaching/` |
| `npm run start:marketplace` | Build and serve only `marketplace` (+ shared assets) | `http://127.0.0.1:4285/marketplace/` |
| `npm run start:spin` | Build and serve only `spin` (+ shared assets) | `http://127.0.0.1:4286/spin/` |
| `npm run start:events` | Build and serve only `events` (+ shared assets) | `http://127.0.0.1:4287/events/` |
| `npm run start:all` | Build all code and start workspace + all 6 public sites together | `4280/today` and `4281/` |
| `npm run screenshots` | Capture Playwright CLI screenshots of all 7 running sites into `docs/screenshots/` | Ephemeral (`port 0`) |

## Components

### Selective static builder (`public-sites/build.js`)
- Exports `SITES` and `buildSites(targets = SITES)`.
- Accepts optional CLI site names (`node public-sites/build.js personal`) and exits non-zero on unknown names.
- Always copies the 5 shared `.woff2` font files into `dist/fonts/`.
- Generates WebP image derivatives (`400`, `960`, `2000`) into `dist/images/` only when an image-using site (`personal`, `portfolio`, `events`) is targeted, skipping derivatives whose `mtimeMs` is already up to date relative to the source JPEG.
- Zero-argument invocation builds all 6 public sites, keeping `pretest` and existing tests backward-compatible.

### Workspace entry point (`server/main.js`)
- Adds optional `--port <n>` (fallback `process.env.PORT`, default `4280`) and `--db <path>` (supports `:memory:` without touching `~/.life-os`).
- Preserves `--enroll`, `--remote`, `--read-only`, and `--viewer`.
- Closes the server cleanly on `SIGINT` and `SIGTERM`.

### Loopback orchestrator (`scripts/dev.js`)
- `buildWorkspace()` validates syntax (`node --check`) across `server/*.js` and `frontend/*.js` and verifies required static assets exist.
- `serveSites({ sites, port, build })` binds strictly to `127.0.0.1`, allows only `GET`/`HEAD` (`405` otherwise), decodes URIs safely (`400` on malformed input), rejects `\0` and `..` segments, confines resolved paths to `dist/`, never serves `_headers` files directly (`404`), and parses/applies the matched site's `_headers` security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Content-Security-Policy`).
- Single-site mode redirects `/` and `/<site>` to `/<site>/`, serves only `/<site>/*`, `/fonts/*`, and `/images/*`, and returns `404` for all other sites.
- Multi-site mode renders a minimal HTML hub page at `/` linking all 6 sites and redirects `/<site>` to `/<site>/`.
- `startAll({ workspacePort, sitesPort, dbFile, build })` runs the workspace and all 6 public sites together in one process with clean `SIGINT`/`SIGTERM` shutdown.

### Playwright CLI screenshot driver (`scripts/screenshots.js`)
- Calls `startAll({ workspacePort: 0, sitesPort: 0, dbFile: ":memory:", build: true })` so captures never collide with active ports or touch `~/.life-os/workspace.sqlite`.
- Runs `npx --no-install playwright screenshot --browser chromium --viewport-size 1280,800 --wait-for-selector main --wait-for-timeout 500 <url> <out>` for all 7 targets.
- Writes `docs/screenshots/{workspace,personal,portfolio,coaching,marketplace,spin,events}.png` and `docs/screenshots/README.md`, then shuts down both servers in a `finally` block.

## Verification

- `tests/scripts.test.js` verifies script declarations, selective/invalid builds, single-site isolation, redirects, `_headers` application, path-traversal blocking, combined startup, workspace CLI flags, and PNG validity for all 7 screenshots.
- `npm run screenshots` re-captures all 7 running sites using the Playwright CLI.
- `npm test` verifies all acceptance suites across the repository.

[Visual parity on external workers](visual-parity/README.md)
