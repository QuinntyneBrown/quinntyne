# 037 — Client estimates, versions, acceptance and payment ledger (`/estimates`)

**Status:** Completed · **Type:** Slice · **Journey:** J35 J36 · **Effort:** 3 days

## Goal

Create a quote, compare revisions and record client acceptance. Log a manual payment against a client estimate. Apply the linked criteria within this scope.

## Requirements

[L1-011](../specs/L1.md#l1-011) · [L2-033 acceptance criteria](../specs/L2.md#l2-033)

## Design

[Detailed design](../detailed-designs/studio/manage-client-estimates-and-payments/README.md)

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

tests/estimate.test.js exercises revisions, acceptance, partial payment, overpayment rejection and local-only requests.
