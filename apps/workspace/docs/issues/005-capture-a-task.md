# 005 — Capture a task

**Status:** Completed · **Type:** Slice · **Journey:** J05 · **Effort:** 2 days

## Goal

Add a task, reject blank input and persist completion after restart. Verify criterion 2 and the task list.

## Requirements

[L1-001](../specs/L1.md#l1-001) · [L2-003 acceptance criteria](../specs/L2.md#l2-003)

## Design

[Detailed design](../detailed-designs/workspace-navigation/view-daily-dashboard/README.md)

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

Dependencies — 004. [Parent epic](101-workspace-navigation-and-daily-dashboard.md) · Completion rules (`docs/definition-of-done.md`)

tests/tasks.test.js verifies validation, failed save recovery, checkbox persistence and service restart.
