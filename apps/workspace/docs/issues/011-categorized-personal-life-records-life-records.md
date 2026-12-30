# 011 — Categorized personal life records (`/life-records`)

**Status:** Completed · **Type:** Slice · **Journey:** J09 · **Effort:** 3 days

## Goal

Browse categories and add or edit private records. Apply the linked criteria within this scope.

## Requirements

[L1-003](../specs/L1.md#l1-003) · [L2-007 acceptance criteria](../specs/L2.md#l2-007)

## Design

[Detailed design](../detailed-designs/family-personal-records/manage-life-records/README.md)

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

tests/life.test.js verifies seven categories, failed edits, retry and Windows protected persistence.
