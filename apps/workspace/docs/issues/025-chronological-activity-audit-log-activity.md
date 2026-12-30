# 025 — Chronological activity audit log (`/activity`)

**Status:** Completed · **Type:** Slice · **Journey:** J22 · **Effort:** 3 days

## Goal

Filter the audit log and inspect individual event details. Apply the linked criteria within this scope.

## Requirements

[L1-007](../specs/L1.md#l1-007) · [L2-021 acceptance criteria](../specs/L2.md#l2-021)

## Design

[Detailed design](../detailed-designs/work-queues-and-approvals/inspect-activity-log/README.md)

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

tests/activity.test.js verifies read-only filtering, metadata privacy, mutation rejection and chain validation.
