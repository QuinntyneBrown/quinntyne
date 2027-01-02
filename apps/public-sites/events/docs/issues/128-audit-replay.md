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

### Full M5 replay after 1a9db84

Replayed all 35 cases and eight component crops on c6f7670 with fresh Chromium contexts, the recorded clocks, reduced motion, fonts loaded and native caret styling on the drawer. All 43 reference files matched the SHA-256 values in the frozen matrix. Both captures matched exactly for 33 cases (including both drawer viewports) and all eight crops.

The first full-page drawer captures matched the retained after images c607e666 and 13d94ad3. Both differed from the archived renders by 31 pixels. The second dark capture changed, even though the isolated light and dark acceptance tests passed. Preserve both sources. The viewport tests alone cannot certify repeatability of the complete matrix.

### M5 replay at 3275007

All 43 archived SHA-256 values verified. All 35 screens and eight crops repeated byte-for-byte in this run, including both full-page drawers. This does not rule out the earlier intermittent change. Both full pages still differ by 31 pixels from their respective archived renders and agree with the retained after hashes. Comparing the archive alone, the first 390×844 pixels of each full page disagree with its standalone viewport at x=32–47, y=19–50. No single rendering can meet both references and the exact viewport-to-full-page crop criterion. Re-export the two pairs together from one approved renderer.

### Drawer reference validation on M5

Added a [repeatable archive check](../verification.md#issue-128-archive-preflight). The acceptance test failed before the comparator existed and passed after implementation. The independent archive test validated all four hashes and dimensions, then reported 31 conflicting pixels in each theme. This failure occurs without loading the application. Keep the issue open for a consistent paired export. No visual design, HTML mock or token changed.

### Independent M5 archive check on 34593b4

Rechecked the SHA-256 of the references archive from the upstream job 5fade91a. In each theme the 390 × 844 viewport and the top of the 390 × 9,748 full page differ at 31 RGBA pixels before application code runs. Retain the independent viewport and full-page checks until an approved replacement pair agrees.

### M5 archive identity

The references.zip used for the independent crop check has SHA-256 57fa0f178a1a0fe4944542e7294d9dcb00e49bd36ef0bb1ea50f5988347ff85e. Reading the four home-mobile-drawer PNGs under matched-reference-renders as RGBA and comparing the first 844 rows without resampling reproduced 31 differences in light and 31 in dark. Require an approved pair for each theme before replacing this evidence.

### M5 full-page readiness

The dark repeat failed again during workspace 129 verification. The harness waits for fonts but never checks decoding of the images below the drawer. Require all image decodes before capture and check both frames without retries. Keep reference conflicts separate. This is test infrastructure only with no changes to the UI, mock or design system.
M5 Chromium at 390×844 changed 31 pixels in the logo at x=32–47 and y=19–50 between full pages even after image decoding. Two independent runs per theme with --disable-partial-raster had identical header pixels across both full pages and both viewport captures. The exact full-page assertions also passed in the suite. The negative test for an undecodable image failed before the helper change and passed afterward. The original archive still conflicts by 31 pixels per theme. Keep both exports unchanged.

### Independent M5 check at f61268c

The rebuilt drawer passed both theme repeat checks. Independently decoded the archived RGBA files from 57fa0f17 and compared the exact 390 × 844 intersection. Both pairs still differ at 31 pixels within x=32–47 and y=19–50. The two targets cannot both be exact in a stable capture. Keep the conflict open until matching approved exports are available.

### M5 verification at 1ee263b

Rechecked the retained b83be240 archive with RGBA comparison. In both themes the top viewport of the open drawer full page still disagrees with the viewport export at 31 pixels. The HTML, CSS and JavaScript served on 4287 matched the build. Keep both targets until a consistent pair is approved.

### M5 archive check at 6ce5c79

Recomputed the SHA-256 of b83references.zip and confirmed 57fa0f17. Decoding both 390 × 9748 full pages and both 390 × 844 viewports independently yielded 31 unequal RGBA pixels in the shared area per theme before any app capture. Matching both exports requires corrected references. The placeholder design decision remains separate in 129.

### b83be240 follow-up on 1346be2

Both repeatability tests passed on M5. Independently decoded archive 57fa0f17 as RGBA and compared the first 844 rows of each full page with the corresponding drawer viewport. Both themes still disagree at 31 pixels before loading the app. Keep both exports intact pending a consistent pair.

At aa0794f the M5 preview served the built HTML, CSS and JavaScript byte for byte. A fresh RGBA comparison of the two drawer pairs from archive 57fa0f17 still found 31 conflicting pixels per theme. Resolve the source discrepancy before using both as simultaneous acceptance criteria.

### M5 verification at a5b9350 (b83be240)

Compared the original drawer viewport with the corresponding top rows of the full export again, before any app rendering. There are 31 unequal RGB pixels per theme. Both repeatability tests passed. Keep both inputs intact until the design supplies consistent pairs.
