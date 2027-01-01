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
