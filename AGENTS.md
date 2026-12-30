# Repository rules

## Application independence (non-negotiable)

Every distinct application in this repository is **completely independent**. A change in one application must very rarely (ideally never) cause a merge conflict with work in another application.

The distinct applications live under:

- `apps/workspace/` — Local Life OS workspace (`server/`, `frontend/`, `benchmarks/`, `docs/`, `tests/`)
- `apps/public-sites/<slug>/` — One self-contained directory per public site (`site.json`, `src/`, optional `assets/`, `docs/`, `tests/`)

Every application owns its own isolated copy of:

- `docs/specs/L1.md` and `docs/specs/L2.md`
- `docs/design-system/` (tokens, fonts, licenses, component CSS, `index.html`, `README.md`)
- `docs/detailed-designs/` (`README.md`, feature slices, PlantUML diagrams)
- `docs/issues/` (`README.md`, `TEMPLATE.md`, app-local numbered issue files)
- `docs/mocks/` (`README.md`, `index.html`, `manifest.json`, local `assets/`, responsive light/dark HTML mock pages)
- `docs/journeys.md` and `docs/verification.md`
- Source code, components, styles, brand mark, and images
- E2E, static/CSP, WCAG, mock, and unit tests under `tests/*.test.js`

### Prohibited cross-app coupling

- Do **not** import source code, components, styles, fonts, images, or mock assets from another application.
- Do **not** put public-site components or stylesheets inside `apps/workspace/frontend/`.
- Do **not** add shared registries, shared mutable epics, shared issue/requirement/journey counters, or cross-app `docs/issues/README.md` entries.
- Do **not** hardcode site names in `scripts/build-public-sites.js`, `scripts/dev.js`, `scripts/screenshots.js`, or `tests/repo-isolation.test.js`.
- Do **not** emit shared `dist/fonts/` or `dist/images/` directories; every site builds to a self-contained `dist/<slug>/`.
- Do **not** edit another application's files to implement or document a change in your target application.

## Adding a new public site

Going forward, every new public site follows this exact drop-in pattern — with **zero edits** to `package.json`, `scripts/build-public-sites.js`, `scripts/dev.js`, `scripts/screenshots.js`, `AGENTS.md`, or any existing app:

1. Create `apps/public-sites/<slug>/` matching this layout:

   ```text
   apps/public-sites/<slug>/
   ├── site.json
   ├── src/
   │   ├── index.tsx                 # exports default React component + pages { [name]: start }
   │   ├── index.css
   │   ├── base.css                  # local reset & @font-face (./fonts/...)
   │   ├── theme.css                 # local light/dark tokens & skip-link
   │   ├── Brand.tsx                 # local brand mark (if used)
   │   └── components/               # site-owned components and CSS
   ├── assets/
   │   └── images/                   # optional .jpg sources -> dist/<slug>/images/*-{400,960,2000}.webp
   ├── docs/
   │   ├── specs/{L1.md,L2.md}       # start independently at L1-001 / L2-001
   │   ├── design-system/            # tokens/tokens.css, tokens.json, assets/, index.html, README.md
   │   ├── detailed-designs/         # README.md + feature slices & diagrams
   │   ├── issues/                   # README.md, TEMPLATE.md, start independently at 001-<slug>.md
   │   ├── mocks/                    # README.md, index.html, manifest.json, assets/, HTML mock pages
   │   ├── journeys.md               # start independently at J01
   │   └── verification.md           # app-local verification evidence & commands
   └── tests/
       └── <slug>.test.js            # E2E, pre-hydration HTML/CSP, responsive light/dark, WCAG AA, mock checks
   ```

2. Add `site.json` following the contract in [`docs/public-sites-build.md`](docs/public-sites-build.md).
3. Start numbering independently inside the new app: `001-<slug>.md`, `L1-001`, `L2-001`, `J01`.
4. Build and test the new site directly:
   - `npm run build -- <slug>`
   - `node scripts/dev.js start <slug>`
   - `node --test apps/public-sites/<slug>/tests/*.test.js`
5. Run `node --test tests/repo-isolation.test.js` and `npm test` to verify full isolation and auto-discovery.

## Working on an existing application

- Resolve every step in `docs/definition-of-done.md` inside the target app's own `<app>/docs/` and `<app>/tests/` directories.
- Existing migrated apps preserve their historical IDs (`L1-*`, `L2-*`, `J*`, issue numbers) for traceability; increment IDs independently within that app only.
- Issue tracking is file-based inside `<app>/docs/issues/`. Never use GitHub Issues.

## Commands

| Command | Purpose |
| --- | --- |
| `npm start` / `npm run start:workspace` | Start the local Life OS workspace (`apps/workspace/server/main.js`) |
| `npm run build` / `npm run build:all` | Check workspace and auto-discover + build all public sites |
| `npm run build -- <slug>` | Build a single public site via `scripts/build-public-sites.js` |
| `npm run build:workspace` | Syntax-check workspace server/frontend and required assets |
| `npm run start:sites` | Serve all discovered public sites on loopback with a hub index |
| `npm run start:all` | Build and serve workspace + all discovered public sites |
| `npm run screenshots` | Capture Playwright CLI screenshots of all running apps |
| `npm test` | Build all apps and auto-discover + run every `**/*.test.js` (including `tests/repo-isolation.test.js`) |
| `node --test <app>/tests/*.test.js` | Run one application's test suite in isolation |
