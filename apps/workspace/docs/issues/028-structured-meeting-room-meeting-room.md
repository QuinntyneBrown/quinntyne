# 028 — Structured meeting room (`/meeting-room`)

**Status:** Completed · **Type:** Slice · **Journey:** J24 · **Effort:** 3 days

## Goal

Guide bot discussions, save minutes and convert decisions into tasks. Apply the linked criteria within this scope.

## Requirements

[L1-008](../specs/L1.md#l1-008) · [L2-024 acceptance criteria](../specs/L2.md#l2-024)

## Design

[Detailed design](../detailed-designs/meetings-and-minutes/run-meeting-room/README.md)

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

Dependencies — 027, 005. [Parent epic](108-meetings-and-minutes.md) · Completion rules (`docs/definition-of-done.md`)

tests/meetings.test.js exercises scheduling, participant validation, local reference discussion, minutes and task handoff.
