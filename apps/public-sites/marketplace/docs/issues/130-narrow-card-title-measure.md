# 130 — Match Marketplace tablet and mobile card title measure and full-page height

**Status:** Implemented · **Type:** Visual repair · **Journey:** J61

In the [approved Marketplace screen](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=dWn5LbmswyENLf6G5yek67), the sixth catalog card title (`Kalita Wave 185 Ceramic Dripper & Server`) wraps onto three lines at both `768 × 1024` (tablet) and `390 × 844` (mobile), yielding full-page heights of `2296px` and `4278px`. Locally in `DM Sans`, that title stayed on two lines, leaving the bottom card row and footer 22–23px shorter than the approved renders (as noted in issue 126).

- [L1-021](../specs/L1.md), [L2-078](../specs/L2.md#l2-078), [L2-081](../specs/L2.md#l2-081), and [J61](../journeys.md) govern the responsive catalog card layout.
- Apply `max-width: 16ch` to `.mp-card__title` inside `@media (max-width: 1020px)` in `src/index.css` so long card titles match the approved narrow-viewport measure while preserving two-line titles on the other five listings and leaving the three-column desktop grid unchanged.
- Verify native full-page tablet and mobile captures against the approved previews and run the Marketplace acceptance, responsive, WCAG AA, and mock suites.

Both tablet (`768 × 2296`) and mobile (`390 × 4278`) now match the approved full-page heights exactly (`0px` delta). Native full-page differences dropped from 179,961 to 110,365 pixels on tablet (-38.7%) and from 143,313 to 105,724 pixels on mobile (-26.2%, down 89.6% from the 1,015,374-pixel starting baseline).
