# 131 — Match Marketplace mobile detail payment heading measure

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

In the [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67) at `390 × 844` (mobile item detail), the `Accepted in-person CAD payment` heading inside `.mp-payment-box__head` wraps onto two lines, positioning the payment pills, `Contact seller` button, `Specifications` section, and footer 22px lower (`1752px` full-page height) than the single-line local render (`1730px`).

- [L1-021](../specs/L1.md), [L2-080](../specs/L2.md#l2-080), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) govern the mobile item detail presentation.
- Apply `max-width: 21ch` to `.mp-payment-box__head h2` inside `@media (max-width: 680px)` in `src/index.css` so the mobile detail payment heading wraps onto two lines while leaving tablet and desktop single-line headings and the inquiry sidebar `h3` unchanged.
- Verify native full-page mobile detail captures against the approved preview and run the Marketplace acceptance, responsive, WCAG AA, and mock suites.

At `390 × 844`, mobile detail full-page height moved from `1730px` to `1754px` (within `2px` of the approved `1752px`), and native full-page differences dropped from 121,388 (17.77%) to 64,520 pixels (9.44%, -46.8%).
