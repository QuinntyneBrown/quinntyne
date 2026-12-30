# 075 — Standardized Degraded, Offline, Error, and Form-Resilience States

**Status:** Completed · **Type:** Slice · **Journey:** J44 · **Effort:** 3 days

## Goal

Check service health, inspect diagnostics and retry unavailable operations. Apply the linked criteria within this scope.

## Requirements

[L1-019](../specs/L1.md#l1-019) · [L2-071 acceptance criteria](../specs/L2.md#l2-071)

## Design

[Detailed design](../detailed-designs/performance-reliability-and-observability/handle-degraded-and-resilient-states/README.md)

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

Tests cover disconnection, reconnection, retained input and access denial.
