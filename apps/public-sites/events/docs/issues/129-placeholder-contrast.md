# 129 - Resolve light placeholder contrast

**Status:** Open

**Journey:** J63 | L1-023 | L2-089 AC2

The audit measured 3.34:1. Reconcile WCAG AA with the pinned 50% design color in issues 125 and 126.

Issue 125 and the mock test explicitly require the 50% mix in both themes. The pinned design conflicts with the light contrast target. Verify an updated accessible color in the design, app and mock together.

### M5 light-mode measurement

At 1280×900 on the Events preview the input background is #faf9f6. The darkest interior placeholder text pixels at the pinned 50% were #888986 (3.34:1). In a browser-only trial, 65% produced #6b6d6a (4.96:1). This is a candidate for a revised light design. The app and mocks still require 50% under 125 and 126. Changing it would invalidate the approved reference and both parity tests.
