# 017 — Unified issue tracking and task promotion (`/issues`)

**Status:** Completed · **Type:** Slice · **Journey:** J15 · **Effort:** 3 days

## Goal

Filter issues across repositories and turn selected issues into tasks. Apply the linked criteria within this scope.

## Requirements

[L1-005](../specs/L1.md#l1-005) · [L2-013 acceptance criteria](../specs/L2.md#l2-013)

## Design

[Detailed design](../detailed-designs/software-projects/triage-unified-issues/README.md)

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

Dependencies — 015, 005. [Parent epic](105-software-projects-repositories-and-issues.md) · Completion rules (`docs/definition-of-done.md`)

tests/issues.test.js verifies Markdown ingestion, filters, read-only details and promotion into Today. GitHub reads use anonymous access, with pagination tested in tests/integrity.test.js.
