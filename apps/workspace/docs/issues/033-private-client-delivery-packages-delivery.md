# 033 — Private client delivery packages (`/delivery`)

**Status:** Completed · **Type:** Slice · **Journey:** J30 · **Effort:** 3 days

## Goal

Select permitted photographs, prepare a private package and record delivery. Apply the linked criteria within this scope.

## Requirements

[L1-010](../specs/L1.md#l1-010) · [L2-029 acceptance criteria](../specs/L2.md#l2-029)

## Design

[Detailed design](../detailed-designs/rights-management-and-asset-delivery/deliver-client-package/README.md)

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

Dependencies — 032. [Parent epic](110-rights-management-and-asset-delivery.md) · Completion rules (`docs/definition-of-done.md`)

tests/delivery.test.js verifies proof removal, local ZIP contents, handoff and denied downloads after revocation.
