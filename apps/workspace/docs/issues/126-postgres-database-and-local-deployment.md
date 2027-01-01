# 126 — Migrate workspace to PostgreSQL and deploy all apps locally over HTTPS `.local` domains

**Status:** Completed
**Type:** Infrastructure / Enhancement
**Effort:** L

## Summary

Switch the `apps/workspace` backend cleanly from `node:sqlite` to local PostgreSQL 16 (`pg`), replace Windows-only DPAPI key wrapping with cross-platform OS Keychain wrapping via `@napi-rs/keyring`, deploy all seven applications locally over HTTPS/HTTP `.local` hostnames via a dedicated loopback alias (`127.0.0.72` / `fd71:7569:6e6e::1`), `pf` port forwarding, trusted local CA, and macOS LaunchAgents, and update `npm` scripts to manage the full lifecycle.

## Local hostnames

| Hostname | App |
| --- | --- |
| `https://quinntyne.local` | Personal public site |
| `https://coaching.quinntyne.local` | Coaching public site |
| `https://events.quinntyne.local` | Events public site |
| `https://marketplace.quinntyne.local` | Marketplace public site |
| `https://photography.quinntyne.local` | Portfolio public site |
| `https://spin.quinntyne.local` | Spin app |
| `https://os.quinntyne.local` | Life OS workspace |

## Verification

- [x] `apps/workspace/server/` uses PostgreSQL (`pg`) with zero `node:sqlite` remnants.
- [x] Workspace field encryption, append-only audit triggers, immutable photo masters, encrypted `.life` backups, and crash recovery pass on macOS against PostgreSQL 16.
- [x] Each app declares its own `localHost` manifest (`workspace.json` or `site.json`) with zero hardcoded site slugs in gateway or deploy scripts.
- [x] `npm run test:isolation`, `npm run test:workspace`, `npm run test:sites`, `node --test tests/local-deploy.test.js`, and `npm test` pass.
- [x] `npm run deploy:local` and `npm run status:local` deploy and verify the local gateway and background services.

### M5 test prerequisites

Marketplace audit 9192eb88 reported 59 PostgreSQL refusals and a startup failure. Verify with TEST_DATABASE_URL pointing at a running disposable PostgreSQL 16 database and OpenSSL on PATH.

### Parallel test startup on M5

Follow-up to 9192eb88 and the concurrent creation error on a subsequent run. Test simultaneous initializers on an empty PostgreSQL 16 instance. Keep connection refusals visible when the service is offline. Traces to L1-025, L2-091 AC3 and J65. No UI changes, so designs, mocks and tokens are unaffected.
On M5 four concurrent clients reproduced PostgreSQL 23505 on pg_database_datname_index before the fix. With the catalog recheck the regression passed and npm test -- --test-concurrency=2 passed 177/177 on a fresh PostgreSQL 16 cluster with OpenSSL. This fixes the parallel initializer race. An unavailable service still requires provisioning.
