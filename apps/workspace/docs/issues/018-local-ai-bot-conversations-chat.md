# 018 — Local AI bot conversations (`/chat`)

**Status:** Completed · **Type:** Slice · **Journey:** J16 · **Effort:** 3 days

## Goal

Ask questions privately using attached documents or video references. Apply the linked criteria within this scope.

## Requirements

[L1-006](../specs/L1.md#l1-006) · [L2-014 acceptance criteria](../specs/L2.md#l2-014)

## Design

[Detailed design](../detailed-designs/ai-bots/converse-with-bots/README.md)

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

Dependencies — 019, 020, 063. [Parent epic](106-ai-bots-conversations-and-automation.md) · Completion rules (`docs/definition-of-done.md`)

tests/bots.test.js verifies retrieval from explicit document and video transcript references, paused controls and separate conversations. This is extractive local search with no generative model.
