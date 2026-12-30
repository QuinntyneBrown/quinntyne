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
