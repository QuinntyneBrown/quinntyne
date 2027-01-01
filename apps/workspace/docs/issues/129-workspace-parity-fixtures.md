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
