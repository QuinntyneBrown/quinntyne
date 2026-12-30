# Spin App verification

Run this application's tests independently with:

```sh
npm run build -- spin
node --test apps/public-sites/spin/tests/*.test.js
```

- Journeys: J62 (see [journeys.md](journeys.md))
- Specs: [L1](specs/L1.md) · [L2](specs/L2.md)
- Detailed design: [detailed-designs](detailed-designs/README.md)
- Connect Bike headline: [issue 124](issues/124-connect-bike-headline.md) and the L2-082 browser regression.
- Class and results typography: [issue 125](issues/125-class-screen-typography.md) and the L2-083/L2-085 browser regression.
- Monospace metadata typography: [issue 126](issues/126-monospace-metadata-typography.md) and the L2-082–085 monospace regression.
- Form control layout parity: [issue 127](issues/127-form-control-layout-parity.md) and the L2-083/L2-084 file selector & slider regression.
- Mocks: [mocks](mocks/README.md)
- Build contract: repo-level `docs/public-sites-build.md`
