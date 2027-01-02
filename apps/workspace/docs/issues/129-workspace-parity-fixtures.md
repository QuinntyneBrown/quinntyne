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

### M5 repeat coverage for 5be6737a

Only four of 39 executable cases produce a second capture. Require both captures for each case, including early exits. This covers L1-025, L2-091 AC3 and J65. No UI, mock or design token changes apply to the test harness.
The coverage assertion failed with four compared IDs instead of 39. After the change all six targeted tests passed on M5 with 39 byte-identical PNG pairs. This verifies repeatability only. The approved reference gaps remain open.

### M5 browser startup and capture

The full run timed out at eight seconds while Chromium took a full-page screenshot after fonts loaded. A serial run hit the same limit in the initial Today navigation before the greeting assertion. The isolated greeting check passed. Keep interaction deadlines and exact comparisons unchanged. Allow Playwright’s normal startup budget for the initial navigation and full-page rasterization on busy M5 workers.

### Archived reference recovery

For each native case match ID, state, route, theme and viewport to verification.json from 5be6737a. Eight have named reference pairs in the previews directory of references.zip from dd5af3b6. Check both hashes against the audit and require identical bytes before using the A image. Set referenceSha256 on those rows and copy each image to references/<sha256>.png beside the generated matrix.

| Case | Preview | SHA-256 |
| --- | --- | --- |
| today-native-390x844-light | design-mobile-a.png | 7d3508eef1674f24ca25f82626f91a947b05d5c02cd1674d85b977e8c60799ba |
| today-add-task-default-1280x900-light | design-dialog-a.png | 704f6d1a868c0e8f8f120547afd6a00eac8e2620ee84d3596a853f2f2fdc17f7 |
| calendar-default-1280x900-light | design-calendar-a.png | 2bcfb1ab15196331b1018a453e64f960ef1b6be647f45e2b82f2b2cae5779232 |
| today-native-768x1024-light | design-tablet-a.png | abd9d57b6330c3788f0d6040855277c825c358820cf6ea468785fdc241db1fd2 |
| today-tab-hover-1280x900-light | design-hover-a.png | a241424b8b4f5cb8ac0a84afba427a2b546f01c2794bba336de7e95845f2bd43 |
| today-tab-focus-1280x900-light | design-focus-a.png | b20e21797e620003ddd55e6b0ca04de415db658396536856d76ac70146a525c2 |

The checker reported six ready for comparison and 33 gaps. The two default light desktop rows share design-a.png and design-b.png, which disagree by 3,126 pixels. Neither was selected. The remaining 31 lack named pairs. The hover image also matches design-b.png, so check the recorded pointer position when resolving the default exports. All six stable targets still differ from the app.

### M5 preview import for 5be6737a

Run node apps/workspace/tools/native-cases.mjs OUTPUT PREVIEWS with the extracted dd5af3b6 previews directory. Save stdout as OUTPUT/matrix.json and run node apps/workspace/tools/check-replay.mjs OUTPUT/matrix.json. Both copies and the fixture must match the reviewed digests. The new regression failed before implementation and passed afterward. This tooling change has no UI, mock or token changes.

The six digests occur in the audit. The checker returned six ready and 33 gaps as expected. All 39 capture pairs repeated exactly and npm test -- --test-concurrency=2 passed 185/185. RGB differences in table order were 168894, 234051, 170032, 209932, 177001 and 177318. The phone also lacked 780 pixels in two rows. Keep visual sign-off open.

### M5 replay at 6ce5c79

All 39 generated cases repeated exactly, including the four unstable Today checks in 5be6737a. The replay checker accepted six pairs and reported 33 gaps. All six page dimensions now agree. In table order the unequal RGB counts are 156573, 234051, 170032, 209932, 177001 and 177318. The approved phone example has seven photographs and identifies Shutter on both approvals. The fixture has six photos and no review authors. Keep production counts and attribution truthful. Obtain matching data before certifying those regions.

### M5 replay after the 007 agenda correction

Both mobile references matched 7d3508ee. All 39 pairs repeated byte for byte. The 390 × 1481 Today page improved from 156,573 to 156,041 unequal RGB pixels. The other five counts at 6ce5c79 were unchanged. Six pairs are comparable and 33 remain unbound. No approved image or fixture was changed. The repository suite passed 191/191 with PostgreSQL 16 and OpenSSL using npm test -- --test-concurrency=2.

### 5be6737a follow-up on 1346be2

The M5 check-replay run accepted six retained pairs. All 33 other supplemental cases lack referenceSha256. The populated Today and pinned preview tests passed in the 191-test run, as did concurrent database initialization (126). These checks establish repeatability and input integrity only. Supply the matching approved images before scoring those 33 cases.

### Today agenda markers on M5 (007, 5be6737a)

All 39 pairs repeated byte for byte before and after. Comparing decoded RGB against the six hash-verified previews, phone fell from 156041 to 155990 unequal pixels, task dialog from 234051 to 233995, hover from 177001 to 176950 and focus from 177318 to 177267. Calendar stayed at 170032. Tablet rose from 209932 to 209959. Its first marker starts at x=109 versus x=97 in the reference. Investigate tablet card positioning separately. The 33 missing bindings remain open. No reference or fixture changed.

### Tablet follow-up for 5be6737a

At 8b31206 the tablet had 209959 unequal pixels. The mock and both pinned tablet captures place the rail at x=101. Correcting the Today page and card insets brought the tablet difference down to 151033 pixels at 768 x 1024. All 39 pairs repeated byte for byte. The other five pinned RGB counts were unchanged. Keep the unbound cases and remaining pixel differences open.

### M5 collection cover at aa0794f and after the correction

Ran dashboard.test.js and visual-parity.test.js with TODAY_CAPTURE_DIR. All 12 tests passed. All 39 PNG pairs repeated byte for byte before and after. Verified the six reference hashes in native-previews.json and compared equal-size decoded RGB arrays without masks.

| View | Before | After |
| --- | ---: | ---: |
| Phone | 155990 | 149835 |
| Tablet | 151033 | 145136 |
| Task dialog | 233995 | 221280 |
| Hover | 176950 | 171124 |
| Focus | 177267 | 171441 |
| Calendar | 170032 | 170032 |

The cover correction removed 36419 unequal pixels. No fixture or reference changed. All six still differ and 33 other replay cases lack a bound reference.
On M5, npm test -- --test-concurrency=2 passed 191/191 with an isolated PostgreSQL 16 cluster and OpenSSL.

### M5 link indicators against a5b9350

All 39 pairs repeated byte for byte. After issue 007, unequal RGB pixels fell from 149835 to 149703 on phone, 145136 to 145032 on tablet, 221280 to 221224 in the dialog, 171124 to 170984 on hover and 171441 to 171301 on focus. Calendar stayed at 170032. All six reference hashes matched. Remaining differences include the meeting label and collection caption. The app has event categories and photo counts, and the preview shows participants and review status. Preserve real data until the fixtures can represent both.
On M5 npm test -- --test-concurrency=2 passed 191/191 with PostgreSQL 16.16 and OpenSSL.
