# Toronto Events verification

Run this application's tests independently with:

```sh
npm run build -- events
node --test apps/public-sites/events/tests/*.test.js
```

- Journeys: J63 (see [journeys.md](journeys.md))
- Specs: [L1](specs/L1.md) · [L2](specs/L2.md)
- Detailed design: [detailed-designs](detailed-designs/README.md)
- Mocks: [mocks](mocks/README.md)
- Build contract: repo-level `docs/public-sites-build.md`
- Visual parity (Issue 125): Verified against Magic Patterns `uwT8UHtBcehYdA5D3TC411` (`k4a2GTP29x8mJ3UXtTp9gB` / `ea2GjajqAHJ33eyiNtwXFP`, revision `4e259703ce87f9f93920bbf6d9177af9bb51868a`) across `home`, `detail`, `saved`, and `about` routes in light and dark themes (`320px`–`1280px`) with `.ev-input::placeholder` regression coverage in `tests/events.test.js`.
- HTML mock accessibility & component parity (Issue 126): All 6 static mocks (`default`, `filtered`, `empty`, `detail`, `saved`, `about`) verified for zero horizontal overflow, WCAG 2.1/2.2 A+AA contrast, and `.ev-input::placeholder` parity at `360px` and `1280px` in light and dark themes via `tests/events.test.js`.

### M5 keyboard regression 127

Escape previously left focus on BODY. Restore the exact card action or featured action by ID after returning to its source list. Run the app test file after building the site. The assertion checks document.activeElement on the remounted control.

### Issue 128 drawer capture regression

L2-089 AC1 uses the 390×844 drawer in light and dark. The full-page PNGs must be byte-identical within each theme. Both independently captured viewports must match the full-page crop exactly. The test uses native caret styling and waits for loaded fonts. Context creation selects the viewport and theme before navigation.

- Red at `6a02560` on Windows. After `npm run build:events`, `node --test --test-name-pattern='repeatable drawer|events HTML mocks' apps/public-sites/events/tests/events.test.js` passed the mocks and light drawer, then failed the dark drawer with `full-page drawer changed`.
- Green and refactor check. Run `node --test --test-name-pattern='repeatable drawer' apps/public-sites/events/tests/events.test.js` independently to exercise both themes on freshly created contexts. The capture helper and application rendering are shared with the baseline.
- Regression gates. Run `npm run build -- events`, `node --test apps/public-sites/events/tests/events.test.js`, `node --test tests/repo-isolation.test.js` and `npm test`.

### Issue 128 archive preflight

Set the EVENTS_AUDIT_DIR environment variable to the extracted audit directory containing frozen.json and references/matched-reference-renders. Run the following command from the repository root before comparing the app.

```sh
node --test --test-name-pattern="drawer archive" apps/public-sites/events/tests/events.test.js
```

The synthetic test covers matching pixels, a one-pixel conflict at the bottom right and reversed dimensions. The archive test checks each recorded SHA-256 and target size and compares the unscaled 390×844 rectangle, including alpha. A conflict requires an internally consistent export from the approved source. Keep the original files for comparison.
Issue 128. M5 Chromium at 390×844 changed 31 pixels in the logo at x=32–47 and y=19–50 between full pages even after image decoding. Two independent runs per theme with --disable-partial-raster had identical header pixels across both full pages and both viewport captures. The exact full-page assertions also passed in the suite. The negative test for an undecodable image failed before the helper change and passed afterward. The original archive still conflicts by 31 pixels per theme. Keep both exports unchanged.
M5 npm test -- --test-concurrency=2 passed 178/178 with no skips after the drawer capture and replay changes.
