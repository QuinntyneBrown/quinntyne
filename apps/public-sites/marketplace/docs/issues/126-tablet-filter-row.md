# 126 — Keep the Marketplace tablet filter controls in one row

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

The [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67) keeps Category, CAD price tier, Sort by, and Include sold together at the 768 × 1024 tablet viewport. The typography repair exposed a width overflow in that row, moving Include sold below the selects and increasing the page height.

- [L1-021](../specs/L1.md), [L2-079](../specs/L2.md#l2-079), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) govern the responsive catalog controls.
- Match the compact checkbox spacing in the approved frame using the existing toggle styles. Preserve the 44px target height and the narrow catalog layout.
- Compare native tablet captures and run the catalog interaction, responsive, accessibility, and mock checks.

The toggle now shares the select row at 768px and retains a 44px minimum target. Native differences dropped from 32,119 to 15,892 pixels in the filter crop and from 325,495 to 50,562 in the tablet viewport. The full-page heights still differ from the approved render.
