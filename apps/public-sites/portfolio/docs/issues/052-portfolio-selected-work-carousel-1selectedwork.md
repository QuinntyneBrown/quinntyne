# 052 — Portfolio Selected Work Carousel (`1SelectedWork`)

**Status:** Completed · **Type:** Slice · **Journey:** J54 · **Effort:** 3 days

## Goal

Browse featured work on the photography portfolio homepage. Apply the linked criteria within this scope.

## Requirements

[L1-014](../specs/L1.md#l1-014) · [L2-048 acceptance criteria](../specs/L2.md#l2-048)

## Design

[Detailed design](../detailed-designs/browse-selected-work/README.md)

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

Dependencies — none. [Parent epic](114-photography-portfolio-and-inquiries.md) · Completion rules (`docs/definition-of-done.md`)

Verified the Magic Patterns frame and generated static HTML with tests/portfolio.test.js and tests/public-access.test.js. Browser coverage includes five widths and both themes.

The approved Selected Work frame uses a warm accent on hovered actions. The published dark theme applies the frame's light hover color to dark paper, which makes the navigation and collection action hard to read. Use the portfolio's dark accent token for these actions and verify L2-054. The standalone `home.html` mock is a placeholder. Magic Patterns governs the light reference, and the app's dark-theme requirement governs contrast.

The [approved Selected Work frame](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=pSQ9a5c1yD5CZacvXx9bPr) exposed a detail loss in the lead photograph at 1280 × 900. The Selected Work hero uses the largest available local WebP derivative from 1200 px viewport width. The responsive source below that breakpoint still serves smaller derivatives. The L2-048 regression checks both desktop photographs and the mobile source. Differences in image encoding and text rasterization remain in the external preview comparison.

The same frame loads its opening photographs at 1200 pixels wide. The second local source now uses the matching 1200-pixel photograph through the existing responsive WebP pipeline. The desktop regression checks decoded width because the derivative filename alone does not establish the resolution.
