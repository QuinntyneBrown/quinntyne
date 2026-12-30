# 126 — Fix events HTML mock pill contrast and search placeholder parity

**Status:** Completed · **Type:** Bug · **Journey:** J63 · **Effort:** 0.5 days

## Goal

Bring the shared events component stylesheet (`src/components/events.css`, consumed by `docs/mocks/*.html`) into parity with the production stylesheet (`src/index.css`) and Magic Patterns design (`k4a2GTP29x8mJ3UXtTp9gB`) by fixing the WCAG 2.2 AA contrast violation on `.ev-pill__count` inside active category pills and adding `.ev-input::placeholder` theme-adaptive styling, backed by automated HTML mock regression coverage.

## Requirements

[L1-023](../specs/L1.md#l1-023) · [L2-087](../specs/L2.md#l2-087) · [L2-089](../specs/L2.md#l2-089)

## Design

Interactive design <https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=k4a2GTP29x8mJ3UXtTp9gB> (screen `ea2GjajqAHJ33eyiNtwXFP`) · [Detailed design](../detailed-designs/README.md) · [HTML mocks](../mocks/default.html)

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

- Automated WCAG 2.1/2.2 AA audit of `apps/public-sites/events/docs/mocks/default.html` at `360px` and `1280px` in light theme failed on `.ev-pill:nth-child(1) > .ev-pill__count` because `opacity: 0.85` lowered `#ffffff` on `--ev-accent` (`#bd381b`) below 4.5:1.
- Removed `opacity: 0.85` and aligned `.ev-pill__count` with `font-weight: var(--font-weight-semibold)` and added `.ev-input::placeholder` (`opacity: 1; color: color-mix(in oklab, currentcolor 50%, transparent);`) in `apps/public-sites/events/src/components/events.css`.
- Added automated responsive, WCAG AA, and placeholder parity checks for all 6 HTML mocks (`default`, `filtered`, `empty`, `detail`, `saved`, `about`) in `apps/public-sites/events/tests/events.test.js`.
