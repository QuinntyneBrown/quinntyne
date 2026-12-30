# 022 — Scheduled automations (`/automations`)

**Status:** Completed · **Type:** Slice · **Journey:** J19 · **Effort:** 3 days

## Goal

Schedule recurring jobs, pause schedules or start a manual run. Apply the linked criteria within this scope.

## Requirements

[L1-006](../specs/L1.md#l1-006) · [L2-018 acceptance criteria](../specs/L2.md#l2-018)

## Design

[Detailed design](../detailed-designs/ai-bots/schedule-bot-automations/README.md)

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

Dependencies — 020, 024. [Parent epic](106-ai-bots-conversations-and-automation.md) · Completion rules (`docs/definition-of-done.md`)

tests/jobs.test.js verifies Toronto dispatch, pause, manual runs, cancellation, retry and confirmed decisions.
