# Local CAD Marketplace design system

Independent design system for `apps/public-sites/marketplace`. All tokens, fonts, licenses, and component styles live inside this folder so changes never conflict with other applications.

- Tokens: [tokens/tokens.css](tokens/tokens.css) · [tokens/tokens.json](tokens/tokens.json)
- Component stylesheet: [assets/components.css](assets/components.css)
- Visual index: [index.html](index.html)
- Typography: `DM Serif Display` (headings), `DM Sans` (UI/body), `Instrument Serif` (accents), `DM Mono` (metadata/labels)
- Theme support: light and dark (`data-theme="dark"` and `prefers-color-scheme: dark`)

The compact phone catalog uses the system fallbacks in the type stacks (system-ui, Georgia and Consolas) and 15px filter controls. This applies in dark mode and with navigation expanded.

Dark desktop catalog, detail and inquiry reuse the compact system type stack. Keep the specifications list semantic while omitting markers, and align payment controls with the form grid.

Light detail and inquiry use the same marker-free list and payment alignment at every width. Keep the 20px list indent and 3px radio top margin.
