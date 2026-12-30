# 063 — Permissions, `forbidden` and `read-only` Enforcement, and Bot Capability Limits

**Status:** Completed · **Type:** Slice · **Journey:** J47 · **Effort:** 3 days

## Goal

View permitted records and recover from denied access. Apply the linked criteria within this scope.

## Requirements

[L1-017](../specs/L1.md#l1-017) · [L2-059 acceptance criteria](../specs/L2.md#l2-059)

## Design

[Detailed design](../detailed-designs/security-authorization-and-privacy/enforce-permissions-and-bot-limits/README.md)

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

Dependencies — 002. [Parent epic](117-security-authorization-and-privacy.md) · Completion rules (`docs/definition-of-done.md`)

tests/access.test.js verifies the limited viewer and denied writes. tests/jobs.test.js verifies paused and out-of-scope work.
