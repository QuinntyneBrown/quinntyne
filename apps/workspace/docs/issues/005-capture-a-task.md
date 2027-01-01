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

### M5 task dialog, audit 5be6737a

The restored desktop fixture differs from both matching dialog previews at 1,076,873 pixels. Align the panel, hint and light overlay with the frozen Today frame while retaining focus and required empty submission feedback. See issue 129 for independent repeat checks.

The browser regression failed at 512 px versus the expected 475. After the change the panel measures 475 px at 1280 and 358 px at 390. All three task tests passed. The 16 mock checks covered default, busy, invalid and failed states in light and dark at both widths. The desktop light dialog now differs at 234,051 of 1,157,120 RGB pixels against each hash-verified preview, down from 1,076,873. The native focus outline, Cancel action, enabled blank validation, dashboard content and typography still differ. Keep visual sign-off open in 129.
