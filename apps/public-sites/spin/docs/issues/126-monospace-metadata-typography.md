# 126 — Match Spin’s monospace metadata typography

**Status:** Implemented · **Type:** Slice · **Journey:** J62

Match the monospace metadata labels across Connect Bike, The Class, Class Ride,
and Class Done to the approved
[Spin frame](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY).
This traces to [L1-022](../specs/L1.md#l1-022) and
[L2-082](../specs/L2.md#l2-082)–[L2-085](../specs/L2.md#l2-085).

## Goal

Eliminate the horizontal label shift and badge expansion caused by loading the
wider local `DM Mono` face where the approved Magic Patterns frame renders
system `monospace` for header status (`INDOOR CYCLING` / `SIMULATOR`), step
counters (`01 / 04`–`04 / 04`, which previously shifted `<h1>` right by 4.9 px
at desktop width), poster coordinates (`38°58′ N / IBIZA`, previously 13.4 px
wider), ride cue, timer, and metrics units.

## Requirements

[L1-022](../specs/L1.md#l1-022) · [L2-082](../specs/L2.md#l2-082) · [L2-083](../specs/L2.md#l2-083) · [L2-084](../specs/L2.md#l2-084) · [L2-085](../specs/L2.md#l2-085)

## Design

Approved frame:
<https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY>
(`m6vYDNZvkeJ7dky2kM69ph`). Set `--mono: monospace;` in
`apps/public-sites/spin/src/index.css` so all monospace metadata matches the
approved frame without affecting accessibility, behavior, or the illustrative
HTML state sheet.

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

- Added the `L2-082–085 monospace metadata matches the approved Spin frame`
  regression test in [spin.test.js](../../tests/spin.test.js), observed it fail
  before the fix and pass after.
- Matched-browser measurements (1280×900 & 390×844, light):
  - `Connect Bike` (1280×900): `14,897` → `10,585` differing pixels (`header`
    `938` → `0`, `.step` `1,899` → `0`, `.poster` `1,475` → `0`).
  - `Connect Bike` (390×844): `8,291` → `4,309` differing pixels (`header`
    `669` → `0`, `.step` `1,828` → `0`, `.poster` `1,485` → `0`).
  - `Class Ride` (1280×900): `9,347` → `645` differing pixels (`header`
    `624` → `0`, `.step` `1,683` → `0`).
  - `Class Done` (1280×900): `11,012` → `6,902` differing pixels.
