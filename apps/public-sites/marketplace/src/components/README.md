# Marketplace Component Primitives

Token-driven component styles for slice `122` (`public-sites/marketplace`, `L1-021`, `L2-078`–`L2-081`, `J61`).

All colours, typography, spacing, radii, shadows, and durations resolve exclusively through `docs/design-system/tokens/tokens.css` with zero raw colour or duration literals.

## Primitives

| Component | Class | States | Purpose |
|---|---|---|---|
| Listing Card | `.mp-listing-card` | `default`, `hover`, `data-status="sold"` | Displays item thumbnail (4:3), title, CAD price, condition, pickup area, and sold overlay. |
| CAD Price Tag | `.mp-price-tag` | `default`, `--lg` | Tabular-numeral Canadian dollar (`CAD`) price display. |
| Status & Condition Badge | `.mp-status-badge` | `--available`, `--sold`, `--condition`, `--overlay` | High-contrast availability and condition indicators in light and dark themes. |
| Discovery Filter Bar | `.mp-filter-bar`, `.mp-segmented` | `default`, `aria-pressed="true"` | Houses keyword search, condition filter, category, CAD price tier, sold toggle, and sort controls. |
| In-Person Payment Note | `.mp-payment-note` | `default` | Communicates accepted in-person CAD payment (`Cash (CAD)`, `Interac e-Transfer (CAD)`) and zero online checkout. |
| Sold Guard Banner | `.mp-sold-banner` | `default` | Prominent warning banner explaining sold items cannot receive buyer inquiries. |
| Item Image Gallery | `.mp-gallery` | `default`, `aria-current="true"` | Non-shifting 4:3 stage and keyboard-navigable thumbnail strip. |
| Inquiry Context Panel | `.mp-inquiry-panel` | `default` | Displays bound item summary, fallback `example.org` address, and clipboard copy action. |
