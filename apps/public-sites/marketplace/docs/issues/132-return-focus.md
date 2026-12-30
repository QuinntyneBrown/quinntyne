# 132 - Restore keyboard focus on return

**Status:** Completed

**Journey:** J61 | L1-021 | L2-081 AC2

Inquiry Back must restore Contact seller. Detail Back must restore the selected card even after sorting.

Both Back actions left focus on BODY. Restore Contact seller and then the card matching the selected item ID. The browser assertion failed before implementation and passed after the fix. See [requirements](../specs/L2.md) and [design](../detailed-designs/README.md). Existing focus styles apply. No new frames, mock layouts or tokens.
