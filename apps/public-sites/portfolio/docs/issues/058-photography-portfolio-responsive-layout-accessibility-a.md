# 058 — Photography Portfolio Responsive Layout, Accessibility and Performance (`h4TRcp6wwoWg5vNibS1813`)

**Status:** Completed · **Type:** Slice · **Journey:** J54 J55 J56 J57 J58 J59 · **Effort:** 3 days

## Goal

Browse featured work on the photography portfolio homepage. Compare portfolio collections and select a series to explore. Explore photographs in a series and select a frame. Zoom, swipe between frames and return to the gallery. Read the photographer’s biography and follow the enquiry link. Validate project details and open a prefilled email draft. Apply the linked criteria within this scope.

## Requirements

[L1-014](../specs/L1.md#l1-014) · [L2-054 acceptance criteria](../specs/L2.md#l2-054)

## Design

[Detailed design](../detailed-designs/build-photography-inquiry/README.md)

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

Dependencies — none. [Parent epic](114-photography-portfolio-and-inquiries.md) · Completion rules (`docs/definition-of-done.md`)

Verified the Magic Patterns frame and generated static HTML with tests/portfolio.test.js and tests/public-access.test.js. Browser coverage includes five widths and both themes.

The dark inquiry form uses its theme's muted text token for placeholders. The approved light frame's placeholder color yields 3.49:1 on the app's dark paper. The dark muted token yields 10.39:1, satisfying L2-054. The light form retains the approved color. [Approved Inquiry frame](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411?file=xcq9paTZXXRP9R1G1AGQs2)
