# 124 — Match Marketplace catalog filter text size

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

The [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67) shows larger search and select text in the catalog filter panel. The previous 15px inputs made the select row narrower and the text visibly smaller.

- [L1-021](../specs/L1.md), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) cover the responsive catalog.
- Apply the site’s 16px body text size to the catalog search and selects using the existing control styles and sans-serif token.
- Verify the approved catalog preview and render the [catalog mock](../mocks/pages/marketplace-catalog/default.html) separately. Its fixture and presentation differ from the approved screen.

At 1280 × 900 the native filter panel crop improved from 17,171 to 16,132 differing pixels. The whole page improved from 117,373 to 116,334 differing pixels. A separate 16px inquiry experiment increased pixel differences in its control crop, so the catalog repair is scoped to search and selects.
