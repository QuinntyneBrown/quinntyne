# 123 — Match the Marketplace catalog heading

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

The [approved Marketplace design](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=t4WWLeLP3GZjxgbgmtssxk) renders the catalog heading in a regular serif with a narrower measure. At 1280 × 900 the existing headline extends about 50 pixels farther right.

- [L1-021](../specs/L1.md) and [L2-081](../specs/L2.md#l2-081) govern the catalog’s responsive and accessible presentation.
- [J61](../journeys.md) starts on the populated catalog. Scope this repair to its hero title and retain the current scale, weight, and spacing.
- The Marketplace screen `dWn5LbmswyENLf6G5yek67` supplies the typography target. The [catalog mock](../mocks/pages/marketplace-catalog/default.html) presents a different catalog and remains a separate reference.
- Check the catalog heading in the browser and run the app’s existing responsive, accessibility and mock tests.

At 1280 × 900, the native 600 × 65 headline crop improved from 10,340 differing pixels to 4,877 against the approved preview. Two local captures of each revision were identical. Font rasterization and the remaining page typography still differ from the preview.
