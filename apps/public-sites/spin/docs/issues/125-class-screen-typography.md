# 125 — Match Spin’s class and results typography

**Status:** Implemented · **Type:** Slice · **Journey:** J62

The [approved Spin frame](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY)
shows “Intervals to the Beat” on one line at 1280 × 900. The previous
build wraps the title and shifts the controls and artwork down. This
traces to [L1-022](../specs/L1.md#l1-022),
[L2-083](../specs/L2.md#l2-083), and [L2-085](../specs/L2.md#l2-085).

Use the Connect Bike serif for the class title and the result value. Use
the preview’s sans-serif appearance for interface text to recover the
step heading height and vertical alignment at the desktop width.
Retain the existing responsive type scale, wrap behavior, and control
semantics. The illustrative HTML state sheet is checked separately.

The browser regression checks one desktop title line and the shared serif
on the result value in both themes. The desktop cloud comparison still
shows pixel differences. See the visual comparison evidence for the
before and after captures.
