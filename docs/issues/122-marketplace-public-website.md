# 122 — Marketplace public website (`public-sites/marketplace`)

**Status:** Completed · **Type:** Slice · **Journey:** J61 · **Effort:** 3 days

## Goal

Let visitors browse, search, filter, sort, and inspect new and used items priced in Canadian dollars (CAD) from an owner-editable catalog, enforce a strict sold-item guard, and contact the seller by prefilled email to coordinate CAD payment and local pickup with no online checkout.

## Requirements

[L1-021](../specs/L1.md#l1-021) · [L2-078](../specs/L2.md#l2-078) · [L2-079](../specs/L2.md#l2-079) · [L2-080](../specs/L2.md#l2-080) · [L2-081](../specs/L2.md#l2-081)

## Design

Interactive design <https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=t4WWLeLP3GZjxgbgmtssxk> · [Detailed design](../detailed-designs/public-sites/marketplace/README.md) · [HTML mocks](../mocks/marketplace/index.html)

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

Stack and constraints: React 18 + esbuild with no new npm dependencies; standalone schema-validated editable catalog data file (`catalog.json` or `catalog.ts`) decoupled from UI components; explicit CAD pricing and New vs Used condition grades; search, condition/category/CAD-price/availability filters, sorting, item details, and defense-in-depth sold guard in both UI and inquiry builder; item-bound `mailto:` contact-seller form for Cash (CAD) or Interac e-Transfer (CAD) and local pickup; zero checkout, zero shopping cart, zero payment card fields, zero storage, zero external network calls.

## Lifecycle evidence

See [verification](../verification.md#additional-public-sites) and the [acceptance tests](../../tests/marketplace.test.js).
