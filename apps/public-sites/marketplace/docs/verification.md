# Local CAD Marketplace verification

Run this application's tests independently with:

```sh
npm run build -- marketplace
node --test apps/public-sites/marketplace/tests/*.test.js
```

- Journeys: J61 (see [journeys.md](journeys.md))
- Specs: [L1](specs/L1.md) · [L2](specs/L2.md)
- Detailed design: [detailed-designs](detailed-designs/README.md)
- Mocks: [mocks](mocks/README.md)
- Build contract: repo-level `docs/public-sites-build.md`

### M5 keyboard regression 132

Both Back actions left focus on BODY. Restore Contact seller and then the card matching the selected item ID. Run the app test file after building the site. The assertion checks document.activeElement on the remounted control.

See [133](issues/133-audit-replay.md) for native screenshot measurements. The 390px dark catalog and 1280px dark and prepared summaries now have browser assertions. The earlier HTML mocks cover a different catalog.
