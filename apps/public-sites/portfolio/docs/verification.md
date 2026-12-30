# Photography Portfolio verification

Run this application's tests independently with:

```sh
npm run build -- portfolio
node --test apps/public-sites/portfolio/tests/*.test.js
```

- Journeys: J54, J55, J56, J57, J58, J59 (see [journeys.md](journeys.md))
- Specs: [L1](specs/L1.md) · [L2](specs/L2.md)
- Detailed design: [detailed-designs](detailed-designs/README.md)
- Mocks: [mocks](mocks/README.md)
- Build contract: repo-level `docs/public-sites-build.md`
- L2-054 and J54: the hover regression checks Selected work, Inquire and View collection in both themes. The dark theme uses its existing accent token for these controls.
- L2-048 and J54: the Selected Work source regression checks that the 390 px phone uses the 400 px derivative and that both photographs at 1280 px use the largest derivative. See [issue 052](issues/052-portfolio-selected-work-carousel-1selectedwork.md).
- L2-048 and J54: both opening photographs decode to at least 1200 pixels wide at the desktop test viewport. The prior monochrome source decoded to 950 pixels.
- L2-051 and J57: the viewer selection outline and keyboard focus use distinct colors in both themes.
- L2-054 and J59: the inquiry input and textarea placeholders use the appropriate light and dark theme colors.
