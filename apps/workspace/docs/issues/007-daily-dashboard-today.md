# 007 — Daily dashboard (`/today`)

**Status:** Completed · **Type:** Slice · **Journey:** J04 · **Effort:** 3 days

## Goal

Review the daily agenda, collection, approvals and health. Verify criteria 1 and 3. Apply the linked criteria within this scope.

## Requirements

[L1-001](../specs/L1.md#l1-001) · [L2-003 acceptance criteria](../specs/L2.md#l2-003)

## Design

[Detailed design](../detailed-designs/workspace-navigation/view-daily-dashboard/README.md)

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

Dependencies — 005, 008, 023, 030, 072. [Parent epic](101-workspace-navigation-and-daily-dashboard.md) · Completion rules (`docs/definition-of-done.md`)

tests/dashboard.test.js verifies empty recovery and populated dashboard navigation.

The Today frame `sfRFouruLXRFqXPJZNrUL3` and [default mock](../mocks/pages/today/default.html) place the agenda and tasks in the wider planning column, with the collection, approvals and health in the second column. Both columns stack in reading order at 660 px and below. The dashboard layout regression test covers the desktop, tablet and phone widths and both sides of the 660 px and 1020 px boundaries. This layout change covers J04 and preserves the existing J05 task controls.

The Today date is removed on in-app navigation. Calendar frame `kETijZcrndAQUp57uGTAyq` and its [default mock](../mocks/pages/calendar/default.html) show the Calendar heading without Today's date. The J01 regression visits both routes twice and checks that Today renders a single date each time.

The populated Today frame and its default mock agree on the personal tabs, top-level Add task action, calendar timeline, full-bleed collection cover, approvals and health strip. The dashboard uses the existing workspace fonts and theme tokens, task dialog and live feeds for these surfaces. The browser regression covers the photo overlay and selected Today tab alongside empty recovery. The shared navigation and remaining pixel differences are tracked separately from these dashboard changes.

Today uses a compact branded rail above 850 px and the workspace menu at narrower widths, as in the approved frame. All pages remain available through the rail disclosure and the menu. The header retains the theme switch and adds the Personal breadcrumb and the approvals shortcut. The dashboard test exercises navigation and search on either side of the rail breakpoint.

Populated agenda rows display the event category and link to the related route or the dated calendar entry. The feature cover shows the photo count from the current collection and retains the Shutter shortcut. Pending approvals use the inbox icon, a secondary status line and a chevron.

The Today frame and [default mock](../mocks/pages/today/default.html) align each 17 px task checkbox to the card content edge and use a 14 px label gap above 660 px and 10 px on narrower screens. The J04 regression covers this populated L2-003 state in both themes against a synthetic task.

The planning cards use the approved screen's body line height. Agenda rows size to the title and category, with a 55 px minimum that accommodates wrapping. The task list starts 10 px below its header in both themes. Dashboard browser tests check these dimensions with populated records.

### M5 capture instability

Audit 5be6737a reported repeat differences in Today desktop populated, native, add-task and tab hover cases. Repeat with a fixed clock, identical task and profile data, decoded images, loaded fonts and explicit pointer and focus state. Check the two app captures against each other before comparing to the design. Retain both runs. See issue 129 for fixture gaps.

M5 replay under 129 reproduced eight differing pixels on the task dialog at x=1232–1233 and y=122–151. The first run was stable. The second failed on the exact region reported by the audit. Rendering whole tiles and waiting for fonts stabilized all four pairs in the targeted check. The reference and fixture gaps remain open in 129.

### M5 single-column spacing for 5be6737a

The L2-003 regression measured 16 px within the stacks instead of 18 px. The 390 and 660 px assertions now pass. Both themes of the default mock showed 18 px at 390 and 1280. With a 60 px bottom inset the phone page matches the pinned 1481 px height. Unequal RGB pixels fell from 168894 to 156573 and missing pixels from 780 to zero. The other five verified comparisons were unchanged. All 39 pairs repeated and npm test -- --test-concurrency=2 passed 185/185 on M5. Keep 129 open for remaining content, typography, image and reference differences.

### Compact agenda spacing for 5be6737a

The L2-003 test measured 14 px at 390 px before the fix. The mock uses 10 px at 390 and 14 px at 1280 in light and dark. The populated agenda now passes both themes at 390, 660, 661 and 1280 px. The change moves the phone title from x=116 to x=112. See [129](129-workspace-parity-fixtures.md) for the remaining visual differences.

### Today event times (5be6737a)

The mock weight of 550 increased unequal pixels in every comparable Today case. Retain the existing weight and check the marker geometry separately.

L2-003 AC1 failed with an 8 px marker at (-4, 5) without a ring. The 9 px marker at (-5, 6) matches the phone image and the mock in both themes. Only the light mock clears the rail around the dot. All 12 dashboard and parity checks passed on M5.

### Today tablet insets (007, 129)

Check the 768 px agenda alignment discrepancy identified in 129 across the full intermediate range.

The L2-003 regression failed at 1020 px with 35 px above and 36.72 px on each side. The new 28 px and 22 px insets and 16 px card padding passed across the tablet range. All 12 targeted tests passed.

### Collection cover (129, 5be6737a)

Check L2-003 AC1 against the Today mock and the pinned phone and tablet images. The production overlay darkens the middle of the photograph.

The L2-003 browser assertion failed at 390 px with a 48% stop. The mock gradient passed in light and dark at 390, 660, 661, 768 and 1280 px. See issue 129 for the pixel counts.

### Today link indicators (129, 5be6737a)

L2-003 AC1 failed on the missing agenda SVGs. The default mock measured 15 px for events and 16 px for approvals in both themes at 390, 768 and 1280 px. Replaced the trailing font glyphs with the existing design system shape. The 12 dashboard and parity tests passed.
