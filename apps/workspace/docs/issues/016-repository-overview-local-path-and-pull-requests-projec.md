# 016 — Repository overview, local path and pull requests (`/project`)

**Status:** Completed · **Type:** Slice · **Journey:** J14 · **Effort:** 3 days

## Goal

Review repository activity, issues and pull requests. Apply the linked criteria within this scope.

## Requirements

[L1-005](../specs/L1.md#l1-005) · [L2-012 acceptance criteria](../specs/L2.md#l2-012)

## Design

[Detailed design](../detailed-designs/software-projects/inspect-repository-project/README.md)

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

tests/project.test.js uses controlled metadata responses for offline recovery, inspection and Escape. The adapter supports anonymous GitHub reads only.
