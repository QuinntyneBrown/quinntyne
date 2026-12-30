# 129 — Match Marketplace desktop inquiry sidebar item-title measure

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

In the [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67) at `1280 × 900`, the selected item title inside the inquiry sidebar (`.mp-bound-item h2`, `Fujifilm X100V Silver Rangefinder`) wraps onto two lines, positioning the `In-person CAD pickup` box and the direct seller email fallback card 21px lower than the single-line local render.

- [L1-021](../specs/L1.md), [L2-080](../specs/L2.md#l2-080), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) govern the item-bound seller inquiry layout.
- Apply `max-width: 22ch` to `.mp-bound-item h2` inside `@media (min-width: 1021px)` in `src/index.css` so the desktop sidebar title wraps onto two lines while leaving the single-column tablet and mobile layouts untouched.
- Verify the approved inquiry default and invalid viewport stills and run the Marketplace acceptance, responsive, WCAG AA, and mock suites.

At `1280 × 900`, the native inquiry sidebar crop improved from 72,198 to 15,458 differing pixels on default (full viewport 107,740 to 51,000) and from 71,572 to 15,218 on invalid (full viewport 118,082 to 61,342). Remaining differences are limited to cross-platform font rasterization between bundled `DM Sans`/`DM Mono` and the preview container's fallback fonts.
