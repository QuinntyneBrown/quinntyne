# 124 — Match the Connect Bike headline

**Status:** Implemented · **Type:** Slice · **Journey:** J62

Match the two-line serif headline on the primary Connect Bike screen. This
traces to [L1-022](../specs/L1.md#l1-022) and
[L2-082](../specs/L2.md#l2-082).

J62 passes its functional acceptance checks. Its initial screen has a visual
discrepancy in both words’ type treatment. The approved
[Spin frame](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY)
draws a regular serif first line and the same family in italic on the second
line. The app's HTML state sheet illustrates the flow with simplified content
and artwork. Magic Patterns governs this comparison.

Use the regular and italic faces of one serif family for this headline and keep
Spin’s existing type scale, accent token, breakpoints, and heading semantics.

The browser regression covers light and dark at phone, tablet, and desktop
widths. At 1280 × 900 in light mode, the native headline crop dropped from
10,069 differing pixels to 6,780 against the approved preview. The remaining
differences include text rasterization, placement, and surrounding layout.
