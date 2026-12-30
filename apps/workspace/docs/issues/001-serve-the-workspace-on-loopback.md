# 001 — Serve the workspace on loopback

**Status:** Completed · **Type:** Slice · **Journey:** J01 · **Effort:** 1 days

## Goal

Accept local requests on IPv4 and IPv6 loopback. Reject untrusted hosts and origins before routing. Keep remote access disabled.

## Requirements

[L1-017](../specs/L1.md#l1-017) · [L2-058 acceptance criteria](../specs/L2.md#l2-058)

## Design

[Detailed design](../detailed-designs/security-authorization-and-privacy/isolate-workspace-and-public-runtimes/README.md)

## Definition of done

- [x] Requirements and acceptance criteria
- [x] Journey baseline
- [x] Magic Patterns states N/A — local HTTP service only
- [x] Responsive HTML mocks N/A — local HTTP service only
- [x] Design system N/A — local HTTP service only
- [x] Detailed design
- [x] Failing acceptance tests, implementation and green npm test
- [x] Evidence and status updates

## Notes

Dependencies — none. [Parent epic](117-security-authorization-and-privacy.md) · Completion rules (`docs/definition-of-done.md`)

Verified with tests/host.test.js on both loopback addresses.
