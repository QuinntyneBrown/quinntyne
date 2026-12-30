# 133 - Reconcile visual audit evidence

**Status:** Open

**Journey:** J61 | L1-021 | L2-081 AC1

Audit 9192eb88-b73f-4f74-86b8-dfdad8c6df04 found differences in 21 screens and seven crops with six unstable cases. Verify the render and recording sources before replay.

The dark mobile catalog is 4278px instead of 4189px. The dark and draft-ready desktop summaries should fit the selected title on one line. Issues 127, 129 and 130 applied light default measurements across states.

M5 repeated the affected comparisons against SHA-256 checked PNGs from screenshots.zip. Dark mobile catalog differences fell from 1,011,390 to 184,015, dark inquiry from 125,501 to 67,386 and prepared draft from 129,113 to 73,480. The light default inquiry still varied between 51,000 and 60,753 pixels. The layout assertions pass. Full pixel parity, capture stability and provenance remain open.

See [134](134-reference-provenance.md) and [135](135-capture-stability.md) for evidence and stability work.

### M5 desktop follow-up

The light introduction wrapped after "in" instead of "pickup". The keyboard, kettle and shelf titles also ran past the reference breaks. A browser test reproduced the lead failure. Limit the light desktop lead to 39.5em and product titles to 12em. The new test passes in both themes. At 1280px the default light difference fell from 115,543 to 114,380 pixels and Include sold from 135,145 to 133,806. Dark remained at 124,676. All three page dimensions match. Other pixel differences remain open.

### M5 detail follow-up

The first available listing measured 1754px at both 390px and 768px. The regression failed at 390px before the change. With consistent helper and footer line boxes the heights match the three SHA-256 verified references. Against cases 11, 10 and 9 respectively, phone RGB differences fell from 64520 to 57261, tablet from 59389 to 58578, and desktop stayed at 61199. Counts include unmatched rows. Full parity remains open.
