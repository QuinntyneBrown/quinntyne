# 008 — Weekly calendar and cross-domain task scheduling (`/calendar`)

**Status:** Completed · **Type:** Slice · **Journey:** J06 · **Effort:** 3 days

## Goal

Choose a day, validate event times and save the event. Apply the linked criteria within this scope.

## Requirements

[L1-002](../specs/L1.md#l1-002) · [L2-004 acceptance criteria](../specs/L2.md#l2-004)

## Design

[Detailed design](../detailed-designs/calendar-scheduling/schedule-weekly-calendar/README.md)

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

Dependencies — 005. [Parent epic](102-calendar-scheduling-and-task-management.md) · Completion rules (`docs/definition-of-done.md`)

tests/calendar.test.js covers all seven days, validation, reload and both destination links. Meeting and shoot details are separate slices.

The Calendar frame `kETijZcrndAQUp57uGTAyq` and [default mock](../mocks/pages/calendar/default.html) show a separate week strip with seven equally sized controls and the date below each weekday. The regression checks the strip at 320, 390, 768 and 1280 px and uses full date labels to select a day by keyboard or pointer. The date input remains available for direct navigation.

The frame and mock place the event action beside the heading. The Calendar regression covers that placement at desktop width, keeps the action above the date input on narrow screens and checks keyboard focus after dismissal.
