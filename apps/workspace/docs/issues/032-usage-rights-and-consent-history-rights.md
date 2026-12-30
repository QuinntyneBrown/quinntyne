# 032 — Usage rights and consent history (`/rights`)

**Status:** Completed · **Type:** Slice · **Journey:** J29 · **Effort:** 3 days

## Goal

Record consent evidence or revoke permission to use photographs. Apply the linked criteria within this scope.

## Requirements

[L1-010](../specs/L1.md#l1-010) · [L2-028 acceptance criteria](../specs/L2.md#l2-028)

## Design

[Detailed design](../detailed-designs/rights-management-and-asset-delivery/manage-usage-rights/README.md)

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

Dependencies — 029. [Parent epic](110-rights-management-and-asset-delivery.md) · Completion rules (`docs/definition-of-done.md`)

tests/delivery.test.js verifies evidence, scope and confirmed revocation.
