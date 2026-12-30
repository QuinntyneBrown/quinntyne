# 009 — Household family overview (`/family`)

**Status:** Completed · **Type:** Slice · **Journey:** J07 · **Effort:** 3 days

## Goal

Create a household profile and review the member’s details. Apply the linked criteria within this scope.

## Requirements

[L1-003](../specs/L1.md#l1-003) · [L2-005 acceptance criteria](../specs/L2.md#l2-005)

## Design

[Detailed design](../detailed-designs/family-personal-records/manage-family-overview/README.md)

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

Dependencies — 002. [Parent epic](103-family-health-and-personal-records.md) · Completion rules (`docs/definition-of-done.md`)

tests/family.test.js covers validation, profile navigation, long names and reload. Shared events are assigned in Calendar.
