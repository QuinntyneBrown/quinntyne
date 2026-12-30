# 127 — Match Spin’s file selector button and intensity slider layout

**Status:** Implemented · **Type:** Slice · **Journey:** J62

Match the file selector button height and range slider margin on The Class and
Class Ride to the approved
[Spin frame](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY).
This traces to [L1-022](../specs/L1.md#l1-022),
[L2-083](../specs/L2.md#l2-083), and [L2-084](../specs/L2.md#l2-084).

## Goal

Restore the `41 px` height of the `Choose File` selector button (`font: inherit`
on `::file-selector-button`, fixing the 5 px vertical shift and `390 × 960`
mobile document height on The Class) and remove Chromium’s default `2 px` range
input margin (`.spin input { margin: 0; }`) so the Intensity slider aligns
identically on The Class and Class Ride across all viewports and both themes.

## Requirements

[L1-022](../specs/L1.md#l1-022) · [L2-083](../specs/L2.md#l2-083) · [L2-084](../specs/L2.md#l2-084)

## Design

Approved frame:
<https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY>
(`gxvUKSu1CfGgkvETrVpMXY` / `m6vYDNZvkeJ7dky2kM69ph`). Add `margin: 0;` to
`.spin input` and `font: inherit;` to `.file input::file-selector-button` in
`apps/public-sites/spin/src/index.css`.

## Definition of done

- [x] Requirements and acceptance criteria
- [x] Journey baseline
- [x] Magic Patterns states
- [x] Responsive HTML mocks
- [x] Design system
- [x] Detailed design
- [x] Failing acceptance tests, implementation and green npm test
- [x] Evidence and status updates

## Verification

- Added the
  `L2-083 and L2-084 file input button and intensity slider match approved layout`
  regression test in [spin.test.js](../../tests/spin.test.js), observed it fail
  (`fileHeight: 36`, `sliderMargins: ["2px", "2px", "2px", "2px"]`) and pass
  (`fileHeight: 41`, `sliderMargins: ["0px", "0px", "0px", "0px"]`).
- Matched-browser measurements (light):
  - `Class Ride` (1280×900): `9,347` → `0` differing pixels (`header` `0`,
    `.step` `0`, `.stage` `0`, `.metrics` `0`, `.controls` `0`).
  - `Class Ride` (390×844): `6,413` → `0` differing pixels.
  - `The Class` (390×844): `27,715` (`390×960` vs `390×955`) → `5,496`
    (`390×960` vs `390×960`, `.file` `2,839` → `0`, `.slider` `76` → `0`).
