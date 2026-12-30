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

For issue 128 run node --test --test-name-pattern=repeatable apps/public-sites/events/tests/events.test.js after building. Use tests/capture-preview.js for unfocused drawer captures. Keep the native caret style, compare full PNGs in sequence and compare the visible rectangle to the viewport without tolerance. Do not replace the archived images.
