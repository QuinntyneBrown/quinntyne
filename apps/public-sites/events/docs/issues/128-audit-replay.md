# 128 - Reconcile visual audit evidence

**Status:** Open

**Journey:** J63 | L1-023 | L2-089 AC1

Audit b83be240-fba0-4d58-ae50-fab409648378 found 31 varying pixels on mobile drawer full pages and inconsistent archived references. Verify both themes twice and reconcile the frozen sources.

Compared both exact full-page PNGs against their 390 x 844 viewport references. Each pair disagrees on 31 pixels, all inside the brand mark at x=32..47, y=19..50. The recorded baseline hashes c607e666 and 13d94ad3 match the respective viewports exactly over their shared extent. The archived full pages 5ab12988 and caddb80a do not. Fresh Chromium 161 captures at the audit clock reproduced both variants. GPU and raster flags did not remove the variation. A consistent reference export and repeatable rasterization are still required. No tolerance or mask applied.
