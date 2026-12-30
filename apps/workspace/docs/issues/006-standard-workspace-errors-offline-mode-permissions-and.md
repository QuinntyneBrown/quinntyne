# 006 — Standard workspace errors, offline mode, permissions and recovery

**Status:** Completed · **Type:** Slice · **Journey:** J01 J47 · **Effort:** 3 days

## Goal

Open workspace pages using menus or keyboard shortcuts. View permitted records and recover from denied access. Apply the linked criteria within this scope.

## Requirements

[L1-001](../specs/L1.md#l1-001) · [L2-002 acceptance criteria](../specs/L2.md#l2-002)

## Design

[Detailed design](../detailed-designs/workspace-navigation/recover-workspace-state/README.md)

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

Offline and recovery browser checks pass in tests/offline.test.js.
