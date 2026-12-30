# 020 — Bot profile, capability limits, pause/resume and deletion (`/bot-profile`)

**Status:** Completed · **Type:** Slice · **Journey:** J18 · **Effort:** 3 days

## Goal

Adjust limits, pause activity or delete the bot. Apply the linked criteria within this scope.

## Requirements

[L1-006](../specs/L1.md#l1-006) · [L2-016 acceptance criteria](../specs/L2.md#l2-016)

## Design

[Detailed design](../detailed-designs/ai-bots/manage-bot-profile/README.md)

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

Dependencies — 002. [Parent epic](106-ai-bots-conversations-and-automation.md) · Completion rules (`docs/definition-of-done.md`)

tests/bots.test.js and tests/jobs.test.js cover profile updates, pause, deletion and automatic review for unsupported commands.
