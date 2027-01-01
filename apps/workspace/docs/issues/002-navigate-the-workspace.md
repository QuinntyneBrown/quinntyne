# 002 — Navigate the workspace

**Status:** Completed · **Type:** Slice · **Journey:** J01 · **Effort:** 3 days

## Goal

Reach all 39 destinations, switch themes and skip to main content. Verify criteria 1 and 4.

## Requirements

[L1-001](../specs/L1.md#l1-001) · [L2-001 acceptance criteria](../specs/L2.md#l2-001)

## Design

[Detailed design](../detailed-designs/workspace-navigation/navigate-workspace/README.md)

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

Dependencies — 001. [Parent epic](101-workspace-navigation-and-daily-dashboard.md) · Completion rules (`docs/definition-of-done.md`)

Verified the Life OS frame, existing mock inventory and tests/navigation.test.js across 39 routes at five widths. Domain content is tracked separately.

The workspace frame and Calendar and Family mocks use a 220 px desktop navigation rail. Apply that width to the workspace shell and verify it in both themes at the existing desktop breakpoint. The mobile drawer keeps its own dimensions.

The Today, Calendar and Family frames reuse the workspace mark and outlined wordmark. The shared workspace template uses those approved paths. The L2-001 regression verifies the single-line mark and wordmark geometry on Calendar and Family at desktop widths in both themes and checks the accessible Today home link.

The shared lockup uses the exact approved light ink, `#1d211e`, over the existing sidebar surface. In dark mode the wordmark uses the workspace's light primary ink. The same regression verifies both rendered colors.

### M5 Today rail

The 1280 × 900 light reference starts the Personal shortcut at y=88. The default mock reserves an 88 px brand block, with a 2 px margin only between ordinary navigation links. At 390 px the mock hides the rail in both themes. On the app the brand inherited the ordinary link margin, moving Personal to y=90. The regression failed at that position before the CSS correction and passed at y=88 in light and dark at 992 and 1280 px. It also preserves the 41 px spacing between shortcuts.

An M5 browser trial reduced differing RGB pixels in the first shortcut group (x=0–218, y=85–258) from 4,799 to 2,633 against the archived Today frame. The three one-channel-level wordmark differences in the original audit did not reproduce on the local empty workspace. No logo path or token changed. See 129 for missing reference and data coverage.
