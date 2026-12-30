# 127 — Match Marketplace catalog stat card width and mobile wrapping

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

The [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67) gives the three catalog highlight stat cards enough width that desktop aligns the first card at `x=851` and mobile (`390 × 844`) wraps the third card (`CAD / In-person only`) cleanly onto a second row. With `min-width: 108px`, all three cards squeezed onto one row at `390px` by 1 pixel, shifting the entire mobile catalog up by 77px.

- [L1-021](../specs/L1.md), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) govern the responsive catalog hero and highlight cards.
- Increase `.mp-stat` `min-width` from `108px` to `111px` using the existing highlight card styles, preserving single-row alignment at tablet (`768px`) and desktop (`1280px`) and zero overflow at `320px`.
- Verify native desktop, tablet, and mobile captures against the approved preview and run the app's responsive, accessibility, and mock checks.

At `390 × 844`, the third stat card now wraps onto the second row and full-page native differences dropped from 1,015,374 (60.86%) to 143,313 pixels (8.59%), with the mobile hero crop improving from 31,948 to 17,121 pixels. Desktop hero-stats improved from 2,767 to 2,388 pixels (full page 115,922 to 115,543), and tablet hero improved from 18,393 to 17,628 pixels (full page 180,726 to 179,961). Both local captures of each revision were bit-identical.
