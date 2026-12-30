# 137 — Verify the local Marketplace issue viewer

**Status:** Completed · **Type:** Slice · **Journey:** n/a

## Goal

Give Marketplace contributors a loopback viewer for the app-local backlog.

## Acceptance criteria

See [L1-022](../specs/L1.md#l1-022-local-marketplace-issue-tracking) and [L2-082](../specs/L2.md#l2-082).

## Design and verification

Use the repository's `creating-issues-viewer` assets with Marketplace's local design tokens. The viewer reads Marketplace documentation and is outside the site's public build. This contributor tool has no visitor journey or public design frame.

Run `node --test apps/public-sites/marketplace/tests/issues-viewer.test.js` to check the index, template, dependency navigation, empty state and completion with disposable fixtures.

The two HTTP checks and the Playwright fixture passed on Windows.
