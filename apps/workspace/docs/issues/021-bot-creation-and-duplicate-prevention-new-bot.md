# 021 — Bot creation and duplicate prevention (`/new-bot`)

**Status:** Completed · **Type:** Slice · **Journey:** J17 · **Effort:** 3 days

## Goal

Choose a unique identity and configure the bot’s initial permissions. Apply the linked criteria within this scope.

## Requirements

[L1-006](../specs/L1.md#l1-006) · [L2-017 acceptance criteria](../specs/L2.md#l2-017)

## Design

[Detailed design](../detailed-designs/ai-bots/create-bot/README.md)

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

tests/bots.test.js verifies creation and duplicate prevention. Permissions default to local search only.
