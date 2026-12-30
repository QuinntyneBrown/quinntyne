# 036 — Client contacts and local email outbox (`/clients`)

**Status:** Completed · **Type:** Slice · **Journey:** J33 J34 · **Effort:** 3 days

## Goal

Find a client and update their contact information. Draft client emails and queue them locally for review. Apply the linked criteria within this scope.

## Requirements

[L1-011](../specs/L1.md#l1-011) · [L2-032 acceptance criteria](../specs/L2.md#l2-032)

## Design

[Detailed design](../detailed-designs/studio/manage-client-contacts-and-outbox/README.md)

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

Dependencies — 002. [Parent epic](111-studio-clients-shoots-and-estimates.md) · Completion rules (`docs/definition-of-done.md`)

tests/clients.test.js verifies contact filtering, edits, draft persistence and queueing without transmission.
