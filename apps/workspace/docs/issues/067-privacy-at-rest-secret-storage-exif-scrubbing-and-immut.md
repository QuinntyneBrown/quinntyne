# 067 — Privacy at Rest, Secret Storage, EXIF Scrubbing, and Immutable Masters & Audit Log

**Status:** Completed · **Type:** Slice · **Journey:** J25 J42 · **Effort:** 3 days

## Goal

Add local photographs to collections while preserving original files. Update workspace preferences, policies and protected credentials. Apply the linked criteria within this scope.

## Requirements

[L1-017](../specs/L1.md#l1-017) · [L2-063 acceptance criteria](../specs/L2.md#l2-063)

## Design

[Detailed design](../detailed-designs/security-authorization-and-privacy/protect-data-at-rest-and-scrub-exports/README.md)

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

Dependencies — 002. [Parent epic](117-security-authorization-and-privacy.md) · Completion rules (`docs/definition-of-done.md`)

Verified credential isolation, metadata removal, immutable image bytes and chained activity in tests/integrity.test.js and the activity suite.
