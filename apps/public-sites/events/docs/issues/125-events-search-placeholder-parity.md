# 125 — Match search input placeholder styling to Magic Patterns design

**Status:** Completed · **Type:** Bug · **Journey:** J63 · **Effort:** 0.5 days

## Goal

Achieve exact pixel parity on the Toronto Events primary discovery screen (`home`) by styling `.ev-input::placeholder` to match the approved Magic Patterns design (`color-mix(in oklab, currentcolor 50%, transparent)` with `opacity: 1`), eliminating browser-default static `#757575` placeholder rendering across light and dark themes and all responsive breakpoints.

## Requirements

[L1-023](../specs/L1.md#l1-023) · [L2-087](../specs/L2.md#l2-087) · [L2-089](../specs/L2.md#l2-089)

## Design

Interactive design <https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=k4a2GTP29x8mJ3UXtTp9gB> (screen `ea2GjajqAHJ33eyiNtwXFP`, design revision `4e259703ce87f9f93920bbf6d9177af9bb51868a`) · [Detailed design](../detailed-designs/README.md) · [HTML mocks](../mocks/default.html)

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

- Zero-tolerance matched-browser pixel comparison between Magic Patterns design `k4a2GTP29x8mJ3UXtTp9gB` and `dist/events/home.html` identified 2,091 differing pixels (`maxDelta=29`) in light mode and 2,158 differing pixels (`maxDelta=41`) in dark mode at `1280x900` inside `#ev-search::placeholder` (`bbox=[105,837..463,851]`), as well as matching placeholder defects across `320px`–`1024px` viewports and interactive states where the search input is empty.
- Added `.ev-input::placeholder` in `apps/public-sites/events/src/index.css` (`opacity: 1; color: color-mix(in oklab, currentcolor 50%, transparent);`) and added regression coverage in `apps/public-sites/events/tests/events.test.js`.
- Verified WCAG 2.1/2.2 A and AA axe-core checks pass in both light and dark themes and zero-tolerance visual diff drops to `0` differing pixels across all tested cases.
