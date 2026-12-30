# 136 - Verify Marketplace setup commands

**Status:** Completed · **Type:** Documentation · **Journey:** J61 · **Effort:** 0 days

## Goal

Run the Marketplace build, browser tests and mock checker from a clean checkout using the commands in the application guides.

## Requirements

L1-021 and L2-078 through L2-081 describe the existing Marketplace behavior covered by these commands. The change applies to setup and navigation between documentation pages.

## Verification

- [Application setup and tests](../verification.md)
- [Mock checker and coverage](../mocks/README.md)
- [Detailed design](../detailed-designs/README.md)
- The prior build command forwarded Marketplace to the all-app build. The prior mock command exited with code 2 because its directory was missing.
- Verify the scoped build and app tests, mock checker, repository isolation and the full repository suite.
