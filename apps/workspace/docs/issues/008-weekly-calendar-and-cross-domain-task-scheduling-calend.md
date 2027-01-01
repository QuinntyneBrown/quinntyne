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

The Calendar frame and mock label the agenda with the selected weekday and place the time, timeline marker, event title and category in each populated row. The implementation reuses Today's timeline presentation while retaining the direct date input, personal event deep links, and meeting and shoot destinations. The J06 test covers the selected day's heading and timeline at phone and desktop sizes in both themes.

### M5 audit 5be6737a

Back returned before the asynchronous agenda loaded. A delayed events response reproduced the failure (zero rows instead of two). The test now waits for the original URL and named event before checking the exact count. Both handoffs passed, Calendar passed 3/3 and npm test passed 173/173 with PostgreSQL 16. No UI, mock, token or design change was required.
