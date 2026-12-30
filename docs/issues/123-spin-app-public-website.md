# 123 — Spin App public website (`public-sites/spin`)

**Status:** Completed · **Type:** Slice · **Journey:** J62 · **Effort:** 3 days

## Goal

Deliver a faithful, functional React 18 + esbuild port of the single-class indoor cycling experience from `QuinntyneBrown/ride-one` (MIT license), supporting real Web Bluetooth FTMS and a local simulator, Class Video or procedural Ibiza Sunset Strip course with optional user-supplied media, interval resistance control, live metrics, safe pause and disconnect handling, finish ease-off, and local results with personal best.

## Requirements

[L1-022](../specs/L1.md#l1-022) · [L2-082](../specs/L2.md#l2-082) · [L2-083](../specs/L2.md#l2-083) · [L2-084](../specs/L2.md#l2-084) · [L2-085](../specs/L2.md#l2-085)

## Design

Interactive design <https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=gxvUKSu1CfGgkvETrVpMXY> · [Detailed design](../detailed-designs/public-sites/spin/README.md) · [HTML mocks](../mocks/spin/index.html)

## Definition of done

- [x] Requirements and acceptance criteria
- [x] Journey baseline
- [x] Magic Patterns states
- [x] Responsive HTML mocks
- [x] Design system
- [x] Detailed design
- [x] Failing acceptance tests, implementation and green npm test
- [x] Evidence and status updates

## Notes

Shared delivery follows the [static build design](../detailed-designs/public-sites/build/README.md). [Parent epic](120-additional-public-web-sites.md) · [Completion rules](../definition-of-done.md)

Source reference and license: Ported from `https://github.com/QuinntyneBrown/ride-one` (Telo Ride 1, Copyright (c) 2026 Quinntyne Brown, MIT License). Preserve MIT attribution and independent non-affiliation notice (not affiliated with or endorsed by Echelon Fitness or GCN). Make zero unverified hardware compatibility claims.

Stack and constraints: React 18 + esbuild with no new npm dependencies (no Three.js, no Angular, no RxJS); real Web Bluetooth FTMS (`0x1826`, `0x2AD2`, `0x2AD9`, `0x2AD6`, levels `1..32`) plus full deterministic simulator usable without hardware; 33-segment / 20:00 `Intervals to the Beat` plan; Class Video mode or procedural 2D Canvas/SVG Ibiza Sunset Strip course; zero fetched or embedded copyrighted music (allow optional local user-supplied video/audio files via `URL.createObjectURL` with clean revocation and `media-src 'self' blob:` CSP); intensity scaling (`0..10`), manual resistance override, live metrics (W, target W / ±10% on target, RPM, resistance, kJ), safe pause/disconnect hold, stepped resistance ease-off to level `4`, and bounded `localStorage` results & personal best with resilient fallback.

## Lifecycle evidence

See [verification](../verification.md#additional-public-sites) and the [acceptance tests](../../tests/spin.test.js).
