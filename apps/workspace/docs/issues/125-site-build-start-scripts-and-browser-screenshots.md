# 125 — Add site build and start scripts with Playwright CLI screenshots

**Status:** Completed · **Type:** Slice · **Journey:** J64 · **Effort:** 1 days

## Goal

Ensure `package.json` provides scripts to build and start each site individually (`workspace`, `personal`, `portfolio`, `coaching`, `marketplace`, `spin`, `events`) and all code together, verify them end-to-end with automated tests and Playwright CLI, and save browser screenshots of all 7 running sites under `docs/screenshots/`.

## Requirements

[L1-024](../specs/L1.md#l1-024) · [L2-090](../specs/L2.md#l2-090)

## Design

[Detailed design](../detailed-designs/site-scripts/README.md)

## Definition of done

- [x] Requirements and acceptance criteria
- [x] Journey baseline
- [x] Magic Patterns states — N/A: developer CLI scripts, loopback static runner, and documentation screenshots only
- [x] Responsive HTML mocks — N/A: no UI screen, dialog, or notification changes
- [x] Design system — N/A: no new or changed design tokens or UI components
- [x] Detailed design
- [x] Failing acceptance tests, implementation and green npm test
- [x] Evidence and status updates

## Notes

Dependencies — none. Completion rules (`docs/definition-of-done.md`)

Covers all 7 runnable properties: the Life OS local workspace (`server/main.js` + `frontend/`) and the 6 static public sites (`personal`, `portfolio`, `coaching`, `marketplace`, `spin`, `events`). Zero new npm dependencies.

## Lifecycle evidence

Verified via `tests/scripts.test.js`, individual and combined `npm run build:*` commands, Playwright CLI screenshot capture (`npm run screenshots`), and full `npm test`. Captured screenshots are indexed in `docs/screenshots/README.md`.
