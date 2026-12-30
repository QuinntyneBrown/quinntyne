# 041 — Responsive website preview (`/preview`)

**Status:** Completed · **Type:** Slice · **Journey:** J39 · **Effort:** 3 days

## Goal

Check draft pages at different screen sizes. Apply the linked criteria within this scope.

## Requirements

[L1-012](../specs/L1.md#l1-012) · [L2-037 acceptance criteria](../specs/L2.md#l2-037)

## Design

[Detailed design](../detailed-designs/publishing/preview-website-viewports/README.md)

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

Dependencies — 040. [Parent epic](112-website-creation-editing-and-publishing.md) · Completion rules (`docs/definition-of-done.md`)

tests/sites.test.js covers authoring, mobile preview, review, deterministic local ZIP builds, permission denial and restoration.
