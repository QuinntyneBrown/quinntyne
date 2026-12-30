# 031 — Single-frame review and non-destructive editing (`/photograph`)

**Status:** Completed · **Type:** Slice · **Journey:** J27 J28 · **Effort:** 3 days

## Goal

Compare frames, zoom into details and mark preferred shots. Update descriptions and save edited copies without overwriting originals. Apply the linked criteria within this scope.

## Requirements

[L1-009](../specs/L1.md#l1-009) · [L2-027 acceptance criteria](../specs/L2.md#l2-027)

## Design

[Detailed design](../detailed-designs/photography-collections-and-media-management/review-photograph/README.md)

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

Dependencies — 030. [Parent epic](109-photography-collections-and-media-management.md) · Completion rules (`docs/definition-of-done.md`)

tests/photos.test.js verifies byte preservation, pick filtering, keyboard navigation, comparison, saved derivatives and gallery drafts.
