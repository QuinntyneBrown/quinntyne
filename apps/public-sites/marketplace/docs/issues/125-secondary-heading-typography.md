# 125 — Match Marketplace detail, inquiry and no-results headings

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

The [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67) uses the same regular serif for the catalog hero, item detail title, inquiry title and no-results heading. After issue 123 aligned the catalog hero, the other headings still rendered with wider, heavier glyphs.

- [L1-021](../specs/L1.md), [L2-079](../specs/L2.md#l2-079), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) cover discovery, detail, and the seller inquiry.
- Apply the catalog heading family through the existing Marketplace serif token and reuse it for the catalog no-results heading. Retain the heading sizes and semantics from the [detailed design](../detailed-designs/README.md).
- Verify the approved detail still and the native last viewport frames of the inquiry and no-results recordings. The [HTML mocks](../mocks/index.html) have differing layouts and are rendered separately.

At 1280 × 900 the heading crops improved from 12,123 to 5,933 differing pixels for detail, 4,659 to 2,242 for inquiry, and 2,626 to 1,565 for no-results. The native full detail page improved from 67,389 to 61,199 differing pixels. Inquiry and no-results measurements use viewport stills from the approved state recordings.
