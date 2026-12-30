# 027 — Meeting scheduler (`/schedule`)

**Status:** Completed · **Type:** Slice · **Journey:** J23 · **Effort:** 3 days

## Goal

Review upcoming meetings and schedule recurring sessions with active bots. Apply the linked criteria within this scope.

## Requirements

[L1-008](../specs/L1.md#l1-008) · [L2-023 acceptance criteria](../specs/L2.md#l2-023)

## Design

[Detailed design](../detailed-designs/meetings-and-minutes/schedule-meeting/README.md)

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

Dependencies — 002. [Parent epic](108-meetings-and-minutes.md) · Completion rules (`docs/definition-of-done.md`)

tests/meetings.test.js exercises scheduling, participant validation, local reference discussion, minutes and task handoff.
