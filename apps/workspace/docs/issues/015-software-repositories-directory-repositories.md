# 015 — Software repositories directory (`/repositories`)

**Status:** Completed · **Type:** Slice · **Journey:** J13 · **Effort:** 3 days

## Goal

Register a repository, update its local path and find it again. Apply the linked criteria within this scope.

## Requirements

[L1-005](../specs/L1.md#l1-005) · [L2-011 acceptance criteria](../specs/L2.md#l2-011)

## Design

[Detailed design](../detailed-designs/software-projects/track-repositories/README.md)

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

Dependencies — 002. [Parent epic](105-software-projects-repositories-and-issues.md) · Completion rules (`docs/definition-of-done.md`)

tests/repositories.test.js covers required linked URLs, local registration, star selection, recovery and path changes.
