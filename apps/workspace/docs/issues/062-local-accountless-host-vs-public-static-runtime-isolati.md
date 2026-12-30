# 062 — Local Accountless Host vs. Public Static Runtime Isolation

**Status:** Completed · **Type:** Slice · **Journey:** J46 · **Effort:** 3 days

## Goal

Verify public bundle isolation and implement authenticated remote opt-in. Local hosting is covered by 001. Apply the linked criteria within this scope.

## Requirements

[L1-017](../specs/L1.md#l1-017) · [L2-058 acceptance criteria](../specs/L2.md#l2-058)

## Design

[Detailed design](../detailed-designs/security-authorization-and-privacy/isolate-workspace-and-public-runtimes/README.md)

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

Dependencies — 001, 061. [Parent epic](117-security-authorization-and-privacy.md) · Completion rules (`docs/definition-of-done.md`)

tests/access.test.js exercises TLS 1.3, MFA, session cookies and lockout on loopback. Public builds are tested separately. The remote sign-in form is a server-only addition outside the 39 design frames.
