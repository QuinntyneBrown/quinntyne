# 071 — WCAG 2.2 AA Contrast, Alternative Text, Typography Scaling, and Reduced Motion

**Status:** Completed · **Type:** Slice · **Journey:** J01 J48 J54 · **Effort:** 3 days

## Goal

Open workspace pages using menus or keyboard shortcuts. Discover Quinntyne’s work and choose a section to explore. Browse featured work on the photography portfolio homepage. Apply the linked criteria within this scope.

## Requirements

[L1-018](../specs/L1.md#l1-018) · [L2-067 acceptance criteria](../specs/L2.md#l2-067)

## Design

[Detailed design](../detailed-designs/responsive-design-and-accessibility/enforce-visual-accessibility/README.md)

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

Dependencies — 002. [Parent epic](118-responsive-design-and-accessibility.md) · Completion rules (`docs/definition-of-done.md`)

tests/identity.test.js, tests/navigation.test.js, tests/workspace-access.test.js and public browser suites cover the board, routes, keyboard behavior and responsive layouts. Shared contrast audit passed 158 pairs. Automated checks cover representative dialogs and do not certify WCAG conformance.
