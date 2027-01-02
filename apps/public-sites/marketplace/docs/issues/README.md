# Local CAD Marketplace backlog

Independent issue backlog for `apps/public-sites/marketplace`. New issues use this app's own numbering and never touch other apps' backlogs.

See [journeys](../journeys.md) and repo-level completion rules (`docs/definition-of-done.md`).

From the repository root, run `node apps/public-sites/marketplace/tools/issues-viewer/server.mjs` and open <http://127.0.0.1:4321>. Set `PORT` to use a different loopback port. The viewer reads this index and the numbered Marketplace issues.

Create new issues from the [template](TEMPLATE.md). In Notes, link prerequisite issues using their relative Markdown filenames. Mark a slice `Completed` after verification. The viewer keeps `Implemented` issues in the open filter and excludes epics from slice and checklist totals.

- Completed · [122 — Marketplace public website (`public-sites/marketplace`)](122-marketplace-public-website.md)
- Implemented · [123 — Match the Marketplace catalog heading](123-catalog-hero-typography.md)
- Implemented · [124 — Match Marketplace catalog filter text size](124-marketplace-control-typography.md)
- Implemented · [125 — Match Marketplace detail, inquiry and no-results headings](125-secondary-heading-typography.md)
- Implemented · [126 — Keep the Marketplace tablet filter controls in one row](126-tablet-filter-row.md)
- Implemented · [127 — Match Marketplace catalog stat card width and mobile wrapping](127-mobile-catalog-stat-wrapping.md)
- Implemented · [128 — Match Marketplace empty-state and guard heading typography](128-empty-and-guard-heading-typography.md)
- Implemented · [129 — Match Marketplace desktop inquiry sidebar item-title measure](129-inquiry-sidebar-title-measure.md)
- Implemented · [130 — Match Marketplace tablet and mobile card title measure and full-page height](130-narrow-card-title-measure.md)
- Implemented · [131 — Match Marketplace mobile detail payment heading measure](131-mobile-detail-payment-heading-measure.md)

- Completed · [132 - Restore keyboard focus on return](132-return-focus.md)

- Open · [133 - Reconcile visual audit evidence](133-audit-replay.md) · Five exact screens, desktop no-results guidance, footer, introduction, result count, filters including search, Sort and Include sold, inventory summary, card prices, card title weight, descriptions and metadata, Include sold spacing, draft inputs and buyer field typography verified. Sixteen screens and seven crops remain open.
- Open · [134 - Verify archived render provenance](134-reference-provenance.md)
- Completed · [135 - Stabilize repeated Marketplace captures](135-capture-stability.md)
- Completed · [136 - Verify Marketplace setup commands](136-verify-marketplace-setup.md)
- Completed · [137 — Verify the local Marketplace issue viewer](137-local-issue-viewer.md)
