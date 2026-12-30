# 023 — Owner approval inbox (`/review`)

**Status:** Completed · **Type:** Slice · **Journey:** J20 · **Effort:** 3 days

## Goal

Inspect a proposed action and approve or decline it. Apply the linked criteria within this scope.

## Requirements

[L1-007](../specs/L1.md#l1-007) · [L2-019 acceptance criteria](../specs/L2.md#l2-019)

## Design

[Detailed design](../detailed-designs/work-queues-and-approvals/review-owner-approvals/README.md)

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

Dependencies — 002. [Parent epic](107-work-queues-approvals-and-activity-history.md) · Completion rules (`docs/definition-of-done.md`)

tests/jobs.test.js verifies Toronto dispatch, pause, manual runs, cancellation, retry and confirmed decisions.
