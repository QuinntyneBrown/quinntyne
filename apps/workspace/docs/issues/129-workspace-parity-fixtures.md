# 129 — Reproduce the workspace visual audit with approved state fixtures

**Status:** Open · **Type:** Slice · **Journey:** J65 · **Effort:** Unestimated pending reference coverage

## Goal

Give each supported state a reproducible app setup and a matching approved reference. Identify unsupported combinations separately. Keep visual sign-off separate from the completed workflow implementation in [127](127-visual-parity-mcp.md).

## Requirements

[L1-025](../specs/L1.md#l1-025) and [L2-091](../specs/L2.md#l2-091) require traceable, repeatable comparisons.

## Design

[Visual parity](../detailed-designs/site-scripts/visual-parity/README.md)

- [x] Requirements and acceptance criteria
- [x] Journey baseline
- [ ] Pin approved Magic Patterns states, theme, viewport, DPR and source revision
- [ ] Record responsive mock coverage separately from app captures
- [ ] Compare design tokens and component states
- [ ] Specify the clock, data, interaction sequence and renderer for each state
- [ ] Reproduce failing comparisons, implement verified corrections and run npm test
- [ ] Verify independent repeat captures, publish evidence and update status

## Notes

M5 job 5be6737a-bfd3-4b7c-9e23-eb6b8c2222f9 audited 38b6230. The hash-verified report contains 1,237 rows. Of these, 1,065 are inventory only and 36 are reference only. Among 136 app checks, 84 lack a matching reference and 41 lack the matching fixture. Of the remaining eleven, two wordmark crops matched, five comparisons differed consistently and four varied between captures. No full page matched.

Use the original 39 frame identities to request missing state exports. For populated states, compare the same records, date and user preferences. The desktop light fallback used for HTML inventory cannot certify app states. Keep original evidence immutable. See issues 002, 007 and 008 for independently verifiable corrections.

### M5 replay input validation

The original matrix has 1,065 cases without a theme. No row includes all the new explicit replay fields. This measures the handoff format, not the number of renders available. Both workflow stages now check each ID and preserve the distinction between missing inputs and measured differences. Run node apps/workspace/tools/check-replay.mjs matrix.json from the root. Exit 1 with a JSON report indicates incomplete cases. Continue checks for the remaining IDs. The L2-091 AC3 regression failed before the workflow change and passed afterwards. No changes to UI, mocks, tokens or worker placement.

In the archived Today light desktop populated comparison, the ten varying pixels fall inside x=1232–1233, y=122–151 on the rounded Add task button edge. Nine fresh empty-dashboard captures on the default M5 browser matched. This does not establish repeatability for the populated fixture. Keep the original comparison open.

### M5 evidence integrity

The CLI returned success for an absent fixture and a changed reference with well-formed hashes. The L2-091 AC3 test reproduced that false positive. Both stages now stage the fixture and reference directories beside matrix.json as described in the detailed design. The checker verifies bytes, reports both failures by ID and keeps the intact row runnable. All five workflow tests passed. The historical matrix still reports 1,237 incomplete rows. This change does not supply missing approvals or change the interface, mocks, design tokens or placement.

### M5 recovery of the populated Today setup

The SHA-256 of the implementation handoff harness.zip from dd5af3b6-b25c-4e48-809b-273c5fedbbee is 0eff2bb9cb2e55a7b33f840ce3e8dcfed937b023f199b104ae67b132d444ba49. The original matrix.json is a202be9a6f17a5d03eeaca549fe30a6895e99850129450fac5d491e803baddd3. Treat the archive as data. The [fixture](../../tools/today-populated.json) records the responses from fixtures.mjs and the 2026-12-29T14:00:00Z clock from capture.test.mjs. The local photo has not changed since 38b6230.

The L2-091 AC3 test failed for the absent fixture, then passed at all nine recorded widths in both themes. Run node --test apps/workspace/tests/visual-parity.test.js with the test database configured. For the 18 today-populated rows only, use fixture key today-populated, the JSON clock and the SHA-256 of the exact staged JSON bytes. In a separate matrix copy these rows now lack only referenceSha256. No approved image or parity result was inferred. The synthetic setup is distinct from the design's own records.

The checker also accepted truncated JSON and PNG files with matching hashes. The failing regression now passes with a separate gap for each invalid file and the intact row still ready. Both workflow stages require decoding. UI, design, mocks and tokens are unchanged. Keep this issue open for the remaining setups and approved references.

M5 verification on Node 24.24.0 with isolated PostgreSQL 16 and OpenSSL passed all six focused tests. npm test passed 175 of 176 initially. The Activity reload timed out and passed on the native failed-test retry, giving 176 of 176 with no skips or timeout changes.

### Native replay on M5

Extend the synthetic setup to the five native dashboard rows, four blank task dialogs and two Calendar cases of the original handoff. L1-025, L2-091 AC3, J65. This changes replay data and tests only. The UI, mocks and tokens stay unchanged.

Run node apps/workspace/tools/native-cases.mjs <output-directory> and save stdout as matrix.json inside that directory. Run check-replay.mjs against that file. Keep this supplement separate from the archived matrix. Each fixture records the synthetic data and clock plus the route, viewport, theme and button sequence. The dialog action changes pointer and focus from their initial state.

The regression failed before the generator existed. After two navigation timeouts, waiting for DOM readiness followed by the agenda links, task inputs and decoded photo passed all six focused tests. All 11 IDs and settings match the archived matrix. All 11 files verified and each row still lacks referenceSha256. No normalized image was promoted to an approved reference.

Both stages now point to the optional native recovery command after the workflow assertion failed. The verified capture-states source uses /calendar?day=2026-12-29. The browser regression checks that date and resets the pointer before each case. M5 npm test with two workers passed 174/176. Both Events timeouts passed on targeted rerun without timeout changes.

### Recover Today interactions from the frozen handoff

The verified archive includes 18 populated breakpoint cases, three tab interactions, four dialog or connectivity cases and three feed conditions missing from the generator. Recover their inputs without changing approved output or the interface. UI design, mock and token changes are inapplicable.
The regression found 11 of 39 setups before the change. On M5, the new browser replay passed. The generated IDs, states, routes, viewport dimensions, DPR and themes all match the pinned a202be9a matrix. The checker verified all 39 fixture files and identified referenceSha256 as the remaining input gap for every row. This supplement does not resolve the 1,065 inventory-only rows.

### Repeat Today captures on M5

Issue 007 records four unstable desktop cases. Check two fresh loads per case with identical data. This verification change leaves the UI, mocks and tokens unchanged.

Set TODAY_CAPTURE_DIR to an empty evidence directory and run node --test apps/workspace/tests/visual-parity.test.js with PostgreSQL configured. Compare the a and b full-page PNGs for each state. On M5 the regression detected eight changed pixels in the dialog before the fix. All six targeted tests passed with full-tile rendering. The four pairs agreed byte for byte. This measures app stability only.
The M5 pre-push npm test -- --test-concurrency=2 run passed 178/178 on PostgreSQL 16 with OpenSSL. Each of the four states had the same SHA-256 across all four captures from the targeted and full runs.
