# 077 — Subsystem Health Check SLAs and Privacy-Preserving Structured Observability (`/health`)

**Status:** Completed · **Type:** Slice · **Journey:** J44 · **Effort:** 3 days

## Goal

Check service health, inspect diagnostics and retry unavailable operations. Apply the linked criteria within this scope.

## Requirements

[L1-019](../specs/L1.md#l1-019) · [L2-073 acceptance criteria](../specs/L2.md#l2-073)

## Design

[Detailed design](../detailed-designs/performance-reliability-and-observability/monitor-service-health/README.md)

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

Dependencies — 002. [Parent epic](119-performance-reliability-and-observability.md) · Completion rules (`docs/definition-of-done.md`)

See tests/integrity.test.js and tests/recovery.test.js for probe refresh, rotation and allowlisted diagnostics.
