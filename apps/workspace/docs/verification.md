# Local implementation verification

The [journey table](journeys.md) measures whether each described user flow can be completed in the local implementation. The [requirements](specs/L2.md) include additional proposed production targets. The runs below are reproducible development checks. They do not certify every mock state, deployment environment, device or production workload.

## Reproduce

Use Windows with Node 22.23.2, run `npm ci`, install the Playwright Chromium build with `npx playwright install chromium`, then run `npm test`. The build writes the personal and portfolio sites under `dist`. The acceptance suite starts temporary services and browsers. The credential check creates and removes a test provider entry keyed to a unique temporary workspace. Public GitHub pagination uses a simulated transport. No live account, deployment or email delivery is required.

| Check | Evidence from a local run | Scope |
| --- | --- | --- |
| `tests/scale.test.js` | 8.8 ms p95 and 13.1 ms p99 filtering 50,000 events, 3.3 ms p95 offline navigation | In-memory browser fixtures, forced layout. Offline navigation loads a reconnect screen for unavailable routes. |
| `node benchmarks/scroll.js` | 16.7 ms p95 for activity and collection. JavaScript heap below 13 MB in each | 50,000 events and 10,000 image records, 50 visible per page. Uses a repeated 400 px derivative. An earlier run with lower-resolution timestamps measured 16.8 ms for activity. |
| `node benchmarks/mobile.js` | LCP 704 / 468 / 620 ms, longest observed interaction 88 / 104 / 120 ms, zero CLS | Personal home, portfolio home, lightbox. Chromium 390 × 844, 4× CPU slowdown, 80 ms latency, 4 Mbps download. Sample interactions cannot establish field INP. |
| `tests/scale.test.js` | 56,226 and 56,596 bytes compressed JS and CSS | Personal and portfolio entry bundles, excluding media and fonts. |
| `tests/scale.test.js` | Active proof cancellation within two seconds, no partial package, one concurrent archive producer | One actual proof and 99 queued callbacks, plus 100 local bot jobs. Does not measure 100 simultaneous full-size exports or enforce an OS memory ceiling. |
| `tests/integrity.test.js`, `tests/recovery.test.js` | Killed process retained the committed task and previous archive. Interrupted work became retryable. Damaged backup rejected. | Temporary database, Windows account protection, isolated credential, rotated structured logs, health and recovery controls. |
| `node benchmarks/restore.js` | 991,154,176 byte encrypted snapshot restored in 23.7 seconds | Synthetic SQLite data. Run separately with at least 6 GB free. |
| `tests/workspace-access.test.js`, public and navigation tests | Automated axe checks, keyboard flows, device widths and theme changes | Browser automation is only part of an accessibility review. |

## Operating limits

- Use the local workspace on a trusted single-user Windows account. Life entries, studio ledgers, private records and chats use authenticated field encryption. Tasks, events, filesystem metadata, photographs and generated archives can remain readable to someone who can access the database. Backups require the original Windows account.
- Local chat retrieves passages from attached text, descriptions and supplied transcripts. It does not infer speech from video. Media imports accept JPEG, WebP and PNG. Video chapters divide playback into thirds.
- GitHub fetches publicly readable metadata on explicit request. GitHub permissions, rate limits and connection timeouts apply. No private GitHub sign-in is configured.
- The local review process records decisions. It does not send correspondence or publish websites. The public designs include sample photography and a contact address that require owner verification. Deployments must serve the generated headers or their equivalent.
- Builds and proofs stage in memory and commit into SQLite transactions. Image content per archive is capped at 96 MB. Use smaller selections for larger collections. Cancellation is cooperative between proof frames. Synchronous finalization and backups can delay other requests.
- Tests exercise the supported journeys and representative recovery states. Production limits for every route and dialog, exact visual parity, hard worker memory isolation, real-device timings and independent security and accessibility assessments remain unverified.

## Site build and start scripts

[Issue 125](issues/125-site-build-start-scripts-and-browser-screenshots.md) covers `J64` ([L2-090](specs/L2.md#l2-090)). `tests/scripts.test.js` verifies all `package.json` build/start/screenshot scripts, selective and invalid builds, loopback redirects, single-site isolation, `_headers` security header enforcement, path-traversal confinement, `start:all` startup, `apps/workspace/server/main.js` `--port`/`--db` flags, and PNG validity for all seven Playwright CLI captures in `docs/screenshots/README.md`.

## PostgreSQL 16 and local `.local` deployment

[Issue 126](issues/126-postgres-database-and-local-deployment.md) migrated `apps/workspace/server/` from `node:sqlite` to PostgreSQL 16 (`pg`), replaced Windows-only DPAPI with cross-platform OS Keychain KEK wrapping via `@napi-rs/keyring`, and added `scripts/local-gateway.js` and `scripts/deploy-local.js` to serve all seven applications over HTTPS/HTTP `.local` hostnames declared in each app's manifest (`workspace.json` / `site.json`).

- `npm run db:setup` initializes `quinntyne_workspace` and `quinntyne_workspace_test` schemas.
- `npm test` (111 tests, 0 failures, 0 skipped) exercises isolated per-test PostgreSQL schemas, append-only audit triggers, immutable photo masters, encrypted `.life` backups/restore, crash recovery, all six public sites, `tests/local-deploy.test.js`, and `tests/repo-isolation.test.js`.
- `node scripts/deploy-local.js deploy --no-sudo` starts both macOS LaunchAgents (`local.quinntyne.workspace` on `:4280` and `local.quinntyne.gateway` on `:4290`/`:4291`); run `npm run deploy:local` interactively once to apply `/etc/hosts`, `lo0` (`127.0.0.72` / `fd71:7569:6e6e::1`), and `pf` forwarding.

## Issue 127 · External visual parity

Run `node --test apps/workspace/tests/visual-parity.test.js` to check the Tutti definition. Both tests failed on revision 3 and passed on revision 4. The checks cover worker placement, mandatory MCP instructions, per-app coverage, artifact dependencies and verification policy. They do not certify rendered pages.

Revision 5 updated only the setup wizard and design discovery default. The [saved template](https://tutti.local/api/workflows/templates/a26c3ffb-de75-49ba-8871-8ed67c87d7fd) matched [the versioned definition](../tools/visual-parity.json) on readback after normalizing Tutti's omitted false flag. Supply the Git URL and commit, one relative app directory and its approved Magic Patterns link. Check the worker's checkpoint and matrix before accepting comparison results. A live preview and source read succeeded for the Events entry frame. Seven external runs were accepted against 5e2dc5f. The external worker logs for Marketplace and Portfolio recorded magic_patterns.list_files, magic_patterns.preview_design and magic_patterns.read_file. Final parity remains a per-run result.

## Issue 128 · Direct publication

Revision 6 supersedes the earlier patch workflow. Supply the authorized GitHub HTTPS repository URL, the application directory and the approved Magic Patterns project or frame URL. The implementation job targets main. The independent audit consumes the same references and checks commit ancestry. Tutti's separate job branch option stays off because the GitHub checkpoint prompt selects direct publication.

All three tests in `apps/workspace/tests/visual-parity.test.js` failed against the previous definition and passed against revision 6. The stored template matched the versioned definition after normalizing the omitted false localOnly field. Confirm git:publish in the submitted implementation job and inspect the remote commit before counting a visual fix.

Issue 126. On M5 four concurrent clients reproduced PostgreSQL 23505 on pg_database_datname_index before the fix. With the catalog recheck the regression passed and npm test -- --test-concurrency=2 passed 177/177 on a fresh PostgreSQL 16 cluster with OpenSSL. This fixes the parallel initializer race. An unavailable service still requires provisioning.
Issue 129. The regression found 11 of 39 setups before the change. On M5, the new browser replay passed. The generated IDs, states, routes, viewport dimensions, DPR and themes all match the pinned a202be9a matrix. The checker verified all 39 fixture files and identified referenceSha256 as the remaining input gap for every row. This supplement does not resolve the 1,065 inventory-only rows.
M5 npm test -- --test-concurrency=2 passed 178/178 with no skips after the drawer capture and replay changes.

Issue 129. The M5 replay writes both captures per state when TODAY_CAPTURE_DIR is set. The fresh-load regression reproduced the archived eight-pixel dialog variation. The targeted suite passed 6/6 after rendering full tiles and waiting for fonts. No new approved references were supplied.

Issues 005 and 129. On M5, set TODAY_CAPTURE_DIR and run node --test apps/workspace/tests/visual-parity.test.js. Compare each pair across fresh navigations. All 39 pairs agreed byte for byte. Against the two pinned desktop light dialog PNGs in the issue 129 handoff the count fell from 1,076,873 to 234,051 unequal pixels at 1280 × 904 without resizing or masking. Run node --test apps/workspace/tests/tasks.test.js for focus, layout, validation, retry and persistence. The approved frame and production validation behavior still differ.
Issue 003. Run node --test apps/workspace/tests/search.test.js. The fixed date and reload ensure the agenda entry exists before keyboard search opens. Verify the two links navigate to the correct targets.
