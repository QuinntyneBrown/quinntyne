# 124 — Toronto Events public website (`public-sites/events`)

**Status:** Completed · **Type:** Slice · **Journey:** J63 · **Effort:** 3 days

## Goal

Provide an original-branded Toronto event discovery storefront featuring real, organizer-verified Toronto events with featured highlights, live search, category, `America/Toronto`-timezone date, and CAD price filters, detailed event views with external official booking links, and client-side saved events.

## Requirements

[L1-023](../specs/L1.md#l1-023) · [L2-086](../specs/L2.md#l2-086) · [L2-087](../specs/L2.md#l2-087) · [L2-088](../specs/L2.md#l2-088) · [L2-089](../specs/L2.md#l2-089)

## Design

Interactive design <https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=k4a2GTP29x8mJ3UXtTp9gB> · [Detailed design](../detailed-designs/public-sites/events/README.md) · [HTML mocks](../mocks/public-sites/events/default.html)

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

Stack and constraints: React 18 + esbuild with no new npm dependencies; original Quinntyne-aligned Toronto discovery branding (never copy Fever marks, name, copy, or scraped assets); curated verifiable real Toronto events checked directly against official organizers' public pages (`rom.on.ca`, `ago.ca`, `masseyhall.mhrth.com`, `harbourfrontcentre.com`, `tso.ca`, `tiff.net`, `secondcity.com`, `national.ballet.ca`) with validated `https://` external booking links (`target="_blank" rel="noopener noreferrer"`); all dates and filters evaluated strictly in `America/Toronto`; CAD pricing and Free tiers; Featured showcase, search, category/date/price filters, details view, and client-side `localStorage` Saved Events with graceful fallback; zero on-site checkout and zero runtime external network requests.

## Lifecycle evidence

See [verification](../verification.md#additional-public-sites) and the [acceptance tests](../../tests/events.test.js).

The shared [accessibility test](../../tests/public-access.test.js) checks every generated page across the six sites immediately after a theme change. It reproduced a 1.51:1 contrast ratio on the events navigation. The public stylesheet and mock components now switch colours together.
