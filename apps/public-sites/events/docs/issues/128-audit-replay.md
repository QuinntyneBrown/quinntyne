# 128 - Reconcile visual audit evidence

**Status:** Open

**Journey:** [J63](../journeys.md) | [L1-023](../specs/L1.md#l1-023) | [L2-089 AC1](../specs/L2.md#l2-089)

Audit b83be240-fba0-4d58-ae50-fab409648378 found 31 varying pixels on mobile drawer full pages and inconsistent archived references. Verify both themes twice and reconcile the frozen sources.

Compared both exact full-page PNGs against their 390 x 844 viewport references. Each pair disagrees on 31 pixels, all inside the brand mark at x=32..47, y=19..50. The recorded baseline hashes c607e666 and 13d94ad3 match the respective viewports exactly over their shared extent. The archived full pages 5ab12988 and caddb80a do not. Fresh Chromium 161 captures at the audit clock reproduced both variants. GPU and raster flags did not remove the variation. A consistent reference export and repeatable rasterization are still required. No tolerance or mask applied.

### M5 replay

Playwright Chromium 161 with default caret hiding produced c607e666 then 5ab12988 in light and 13d94ad3 then caddb80a in dark. Preserving the native caret produced four consecutive baseline matches in each theme. This accounts for the two archived variants without changing the logo. Both viewport comparisons pass. The app-local capture helper covers these states only. Keep the issue open pending a consistent full reference archive and complete matrix rerun.

### Chromium host regression

The existing L2-089 AC1 test failed on the second dark full-page capture at `6a02560` on macOS and Windows. On macOS, 47,224 changed pixels appeared below the viewport after setting the mobile size and theme after navigation. Two macOS diagnostic runs with the viewport and theme configured at context creation reported zero differences. The Events test now uses that setup, keeps the font readiness wait and native caret, and verifies two independent viewport captures against the exact full-page crop. The first Windows run with this setup passed in both themes.

The repair covers the capture harness. See [verification](../verification.md#issue-128-drawer-capture-regression) for the replay commands. Full archive reconciliation remains open.
