# 061 — Workspace settings, policy, credentials and trusted folders (`/settings`)

**Status:** Completed · **Type:** Slice · **Journey:** J42 · **Effort:** 3 days

## Goal

Update workspace preferences, policies and protected credentials. Apply the linked criteria within this scope.

## Requirements

[L1-016](../specs/L1.md#l1-016) · [L2-057 acceptance criteria](../specs/L2.md#l2-057)

## Design

[Detailed design](../detailed-designs/settings-and-preferences/configure-workspace-settings/README.md)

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

Dependencies — 002. [Parent epic](116-settings-and-preferences.md) · Completion rules (`docs/definition-of-done.md`)

tests/recovery.test.js and tests/roots.test.js cover settings, storage and recovery. Credentials use the operating system keyring.
