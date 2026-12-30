# 043 — Build history, static export and draft restoration (`/history`)

**Status:** Completed · **Type:** Slice · **Journey:** J40 J41 · **Effort:** 3 days

## Goal

Build a static release and export its files locally. Review build history and restore a previous version for editing. Apply the linked criteria within this scope.

## Requirements

[L1-012](../specs/L1.md#l1-012) · [L2-039 acceptance criteria](../specs/L2.md#l2-039)

## Design

[Detailed design](../detailed-designs/publishing/manage-build-history-and-restoration/README.md)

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

Dependencies — 042. [Parent epic](112-website-creation-editing-and-publishing.md) · Completion rules (`docs/definition-of-done.md`)

tests/sites.test.js covers authoring, mobile preview, review, deterministic local ZIP builds, permission denial and restoration.
