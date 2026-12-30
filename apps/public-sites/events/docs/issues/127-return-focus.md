# 127 - Restore keyboard focus on return

**Status:** Completed

**Journey:** J63 | L1-023 | L2-089 AC2

Escape and Back must restore the original event button after the list remounts, including the featured action.

Escape previously left focus on BODY. Restore the exact card action or featured action by ID after returning to its source list. The browser assertion failed before implementation and passed after the fix. See [requirements](../specs/L2.md) and [design](../detailed-designs/README.md). Existing focus styles apply. No new frames, mock layouts or tokens.
