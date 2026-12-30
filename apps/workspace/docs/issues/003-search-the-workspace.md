# 003 — Search the workspace

**Status:** Completed · **Type:** Slice · **Journey:** J02 · **Effort:** 3 days

## Goal

Find pages and persisted records with the keyboard. Verify criteria 2 and 3.

## Requirements

[L1-001](../specs/L1.md#l1-001) · [L2-001 acceptance criteria](../specs/L2.md#l2-001)

## Design

[Detailed design](../detailed-designs/workspace-navigation/navigate-workspace/README.md)

## Definition of done

- [x] Requirements and acceptance criteria
- [x] Journey baseline
- [x] Magic Patterns states
- [x] Responsive HTML mocks
- [x] Design system
- [x] Detailed design
- [x] Failing acceptance tests, implementation and green npm test
- [x] Evidence and status updates

## Notes

Dependencies — 002. [Parent epic](101-workspace-navigation-and-daily-dashboard.md) · Completion rules (`docs/definition-of-done.md`)

tests/search.test.js verifies keyboard access, dismissal, validation, no matches and saved task and event destinations. Extend the index as domains ship.

The search dialog preserves focus on a page result when the asynchronous record results refresh the list. The delayed-response regression in `tests/identity.test.js` exercises this path.
