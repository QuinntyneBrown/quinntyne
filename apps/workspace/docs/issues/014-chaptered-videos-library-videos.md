# 014 — Chaptered videos library (`/videos`)

**Status:** Completed · **Type:** Slice · **Journey:** J12 · **Effort:** 3 days

## Goal

Add a local video and jump to relevant chapters. Apply the linked criteria within this scope.

## Requirements

[L1-004](../specs/L1.md#l1-004) · [L2-010 acceptance criteria](../specs/L2.md#l2-010)

## Design

[Detailed design](../detailed-designs/documents-knowledge/browse-chaptered-videos/README.md)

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

Dependencies — 002. [Parent epic](104-documents-and-knowledge-management.md) · Completion rules (`docs/definition-of-done.md`)

tests/video.test.js verifies approved local WebM playback, seeking and the Chat reference. Initial chapters divide duration into thirds.
