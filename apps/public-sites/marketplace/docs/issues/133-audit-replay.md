# 133 - Reconcile visual audit evidence

**Status:** Open

**Journey:** J61 | L1-021 | L2-081 AC1

Audit 9192eb88-b73f-4f74-86b8-dfdad8c6df04 found differences in 21 screens and seven crops with six unstable cases. Verify the render and recording sources before replay.

The dark mobile catalog is 4278px instead of 4189px. The dark and draft-ready desktop summaries should fit the selected title on one line. Issues 127, 129 and 130 applied light default measurements across states.

M5 repeated the affected comparisons against SHA-256 checked PNGs from screenshots.zip. Dark mobile catalog differences fell from 1,011,390 to 184,015, dark inquiry from 125,501 to 67,386 and prepared draft from 129,113 to 73,480. The light default inquiry still varied between 51,000 and 60,753 pixels. The layout assertions pass. Full pixel parity, capture stability and provenance remain open.

See [134](134-reference-provenance.md) and [135](135-capture-stability.md) for evidence and stability work.
