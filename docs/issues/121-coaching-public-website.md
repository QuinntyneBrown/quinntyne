# 121 — Coaching public website (`public-sites/coaching`)

**Status:** Completed · **Type:** Slice · **Journey:** J60 · **Effort:** 2 days

## Goal

Present software developer and product engineering coaching tracks, realistic outcomes, and session formats on a standalone static public site, allowing prospective mentees to prepare a validated, tailored `mailto:` email inquiry with zero server storage or checkout.

## Requirements

[L1-020](../specs/L1.md#l1-020) · [L2-074](../specs/L2.md#l2-074) · [L2-075](../specs/L2.md#l2-075) · [L2-076](../specs/L2.md#l2-076) · [L2-077](../specs/L2.md#l2-077)

## Design

Interactive design <https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=bd9BZtGxqUzKg5GS9AmUzs> · [Detailed design](../detailed-designs/public-sites/coaching/README.md) · [HTML mocks](../mocks/public-sites/coaching/default.html)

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

Stack and constraints: React 18 + esbuild with no new npm dependencies; reuse shared Quinntyne public-site tokens and brand mark (`public-sites/shared/`); client-side validated `mailto:` inquiry with strict percent-encoding, visible fallback address, and clipboard copy with `2500ms` reset timer (`L2-046` / `L2-061`); zero storage, zero checkout, zero unrequested external network calls; XS–XL (`320`–`1280px`) responsive in light and dark themes with WCAG 2.2 AA compliance.

## Lifecycle evidence

See [verification](../verification.md#additional-public-sites) and the [acceptance tests](../../tests/coaching.test.js).
