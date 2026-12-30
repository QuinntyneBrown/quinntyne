# 128 — Match Marketplace empty-state and guard heading typography

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

After issues 123 and 125 aligned the catalog hero, item detail, inquiry, and no-results headings with the regular serif in the [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67), `src/theme.css` still applied `DM Serif Display` to `body main h1, body main h2`. As a result, the item-not-found empty-state heading (`.mp-empty-state h1`) and the sold/unavailable inquiry guard heading (`main h1`) still rendered in wide `DM Serif Display` instead of `var(--mp-serif)`.

- [L1-021](../specs/L1.md), [L2-080](../specs/L2.md#l2-080), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) govern the empty-state and sold-guard views.
- Apply `var(--mp-serif)` to both `.mp-empty-state h1` and `body main h1, body main h2` in `src/index.css` and `src/theme.css`, preserving the sans-serif overrides on `.mp-card__title`, `.mp-specs h2`, `.mp-payment-box__head h2`, `.mp-bound-item h2`, and `.mp-draft-preview__head h2`.
- Verify computed heading typography for empty-state and closed-inquiry headings, run the Marketplace acceptance, responsive, WCAG AA, and mock suites, and verify repository isolation.

Both `.mp-empty-state h1` (`Item not found`) and closed-inquiry `main h1` (`Inquiries closed for this item` / `Item unavailable`) now resolve to `"Times New Roman", serif` (`var(--mp-serif)`), matching the approved screen's regular serif while keeping secondary card and section headings in `DM Sans`.
