# Local CAD Marketplace verification

From the repository root, use Node.js 22.13 or later and install the locked dependencies and Playwright Chromium.

```sh
npm ci
npx playwright install chromium
```

Build and test Marketplace independently.

```sh
npm run build:marketplace
node --test apps/public-sites/marketplace/tests/*.test.js
```

Run `npm run start:marketplace` to build and serve the site locally at `http://127.0.0.1:4285/marketplace/`. The Marketplace build and app tests run without PostgreSQL. For the full repository suite, follow the [repository prerequisites](../../../../README.md#prerequisites) and make `openssl` available on PATH for the gateway tests.

- Journeys: J61 (see [journeys.md](journeys.md))
- Specs: [L1](specs/L1.md) · [L2](specs/L2.md)
- Detailed design: [detailed-designs](detailed-designs/README.md)
- Mocks: [mocks](mocks/README.md)
- [Public-site build contract](../../../../docs/public-sites-build.md)

### Local issue viewer 137

Run `node --test apps/public-sites/marketplace/tests/issues-viewer.test.js`. The tests check the actual index and IDs, then use disposable Markdown fixtures to check template exclusion, checklist counts, dependency links, the empty state and the completion filter.

### M5 keyboard regression 132

Both Back actions left focus on BODY. Restore Contact seller and then the card matching the selected item ID. Run the app test file after building the site. The assertion checks document.activeElement on the remounted control.

See [133](issues/133-audit-replay.md) for native screenshot measurements. The 390px dark catalog and 1280px dark and prepared summaries now have browser assertions. The earlier HTML mocks cover a different catalog.

For issue 133 compare cases 1, 4 and 18 from audit 9192eb88 at 1280 by 900 after document.fonts.ready. Check the SHA-256 of each archived reference against the recorded case, then compare native full-page RGB pixels without tolerance. Toggle Include sold in case 4 and use dark mode in case 18. See the issue for measurements.

For issue 135 run node --test --test-name-pattern=repeatable apps/public-sites/marketplace/tests/marketplace.test.js after building. Use tests/capture-preview.js for the tested states where no text caret is active. Wait for fonts and finite animations. Compare consecutive native PNGs without moving the pointer, resetting focus or masking pixels.

Issue 133. Build Marketplace and run node --test --test-name-pattern='mobile catalog' apps/public-sites/marketplace/tests/marketplace.test.js. All four checks passed on M5. See [mobile comparisons](issues/133-audit-replay.md) for residual differences.

Issue 133. Run node --test --test-name-pattern=compact apps/public-sites/marketplace/tests/marketplace.test.js after building. At 390×844, capture the light drawer viewport and both closed catalog full pages with native caret styling after fonts load. Verify the archived SHA-256 values from audit 9192eb88 before comparing RGB channels at native size. See [compact mobile results](issues/133-audit-replay.md).

Issue 133 dark desktop. At 1280×900 in dark mode, capture the full catalog, open the first item, then open Contact seller. Compare each full page against the matching desktop-default-dark PNG at native size. The three dark desktop checks passed including line breaks and inquiry wrapping.

Issue 133 light alignment. After the Marketplace build run node --test --test-name-pattern='light specifications|dark desktop catalog' apps/public-sites/marketplace/tests/marketplace.test.js. Compare the first available detail full page and Contact seller viewport to the archived light references at 390×844, 768×1024 and 1280×900. See [measurements](issues/133-audit-replay.md).

Issue 133. After building, run node --test --test-name-pattern='Include sold preserves|tablet catalog' apps/public-sites/marketplace/tests/marketplace.test.js. Verify the gap, padding, target height and checkbox margin at 390, 768 and 1280px in light and dark modes. Compare both repeated native captures against the original 9192eb88 matrix.
Issue 133. Run node --test --test-name-pattern="prepared desktop draft" apps/public-sites/marketplace/tests/marketplace.test.js after building. Follow the first catalog item into the inquiry and select Interac e-Transfer before submitting. Match the test buyer, message and pickup window exactly when capturing the full-page light success reference.
Issue 133. After building Marketplace run node --test --test-name-pattern="light inquiry keeps" apps/public-sites/marketplace/tests/marketplace.test.js. Check the first line through CAD payment at 768 and 1280px and all four buyer fields at those widths and 390px. Compare both captures of each light inquiry with the original audit PNGs.
Issue 133. Run the tests matching "titles stay bold|catalog line breaks" after building. Use the 9192eb88 matrix at 1280 × 900, en-CA and America/Toronto. Check full pages for Available, Include sold and dark Available. Compare the viewport for empty search results, first card hover and search focus. Preserve the native caret for hover.
Issue 133. After building, run the catalog inventory test and compare all 21 PNGs with their 9192eb88 SHA-256 pins. For comparison with the earlier full matrix, move the pointer to the origin and blur the active element except for hover and focus. For active filter comparisons retain the pointer and focus after typing or checking Include sold. Report the two setups separately.
