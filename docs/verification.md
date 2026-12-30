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

## Additional public sites

[Issues 120–124](issues/120-additional-public-web-sites.md) cover J60–J63. Initial remaining estimates were 2, 3, 3 and 3 days. The first static test failed on the absent coaching output. The four sites now render readable HTML before hydration. Check with `npm test` after installing Chromium.

| Journey | Test | What the browser checks |
|---|---|---|
| J60 | `tests/coaching.test.js` | Track selection, session details, validation and draft encoding |
| J61 | `tests/marketplace.test.js` | Catalog filters, sold guard, payment and pickup inquiry |
| J62 | `tests/spin.test.js` | Full simulated ride, mocked Bluetooth control and reconnect, media cleanup and local results |
| J63 | `tests/events.test.js` | Toronto date boundaries, search, saved events, storage failure and external links |

The four landing pages were checked at 390 and 1366 pixels in both themes. Automated checks do not certify full accessibility. The cycling journey is verified with the simulator. Physical Bluetooth equipment and real rider media remain unverified. Email addresses, inventory and coaching rates are examples. Confirm organizer schedules and pricing before release. No live deployment or transaction is performed by these tests.
