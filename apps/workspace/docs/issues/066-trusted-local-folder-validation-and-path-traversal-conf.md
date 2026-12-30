# 066 — Trusted Local Folder Validation and Path-Traversal Confinement

**Status:** Completed · **Type:** Slice · **Journey:** J43 · **Effort:** 3 days

## Goal

Validate folder paths and restrict access to trusted locations. Apply the linked criteria within this scope.

## Requirements

[L1-017](../specs/L1.md#l1-017) · [L2-062 acceptance criteria](../specs/L2.md#l2-062)

## Design

[Detailed design](../detailed-designs/security-authorization-and-privacy/validate-and-confine-trusted-folders/README.md)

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

tests/roots.test.js verifies staging, approval, denial logging, traversal and junction confinement.
