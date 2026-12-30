# Quinntyne Marketplace HTML Mocks (Slice 122)

Static HTML mocks for `public-sites/marketplace` (`L1-021`, `L2-078`–`L2-081`, `J61`).

## Cast and sample catalog

- **Seller:** Quinntyne Brown (`marketplace@example.org`), local pickup in Toronto neighbourhoods (Trinity Bellwoods, Leslieville, Annex, Roncesvalles).
- **Currency & Payment:** Canadian dollars (`CAD`) in person only — `Cash (CAD)` or `Interac e-Transfer (CAD)`. Strictly no online checkout, cart, or card processing.
- **Featured items:** Fujifilm X100V Silver (`$1,450 CAD`, Like New, available), Keychron Q1 Pro Mechanical Keyboard (`$185 CAD`, Like New, available), Solid Walnut Desk Shelf (`$140 CAD`, Good, available), Fellow Stagg EKG Pour-Over Kettle (`$165 CAD`, New, available), Sennheiser HD 650 Headphones (`$290 CAD`, Good, sold).

## Review from disk

Open [index.html](index.html) or any state file directly in a browser. Use the bottom `.mock-bar` to switch sibling states and toggle light/dark themes (`?theme=dark`, `?theme=light`, `?chrome=0`, or press `t`).

## Verification

From the repository root, run the mock checker with Python 3.

```sh
python -B .claude/skills/writing-html-mocks/scripts/check_mocks.py apps/public-sites/marketplace/docs/mocks
```

## Coverage

<!-- coverage:start -->

Legend: ✅ mock exists · ➖ not applicable (reason in manifest) · ❌ missing

### Pages

| Screen | default | loading | empty | error | include-sold | no-results | sold | invalid | success | sold-blocked | Requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Marketplace catalog (`marketplace-catalog`) | [✅](pages/marketplace-catalog/default.html) | [✅](pages/marketplace-catalog/loading.html) | [✅](pages/marketplace-catalog/empty.html) | [✅](pages/marketplace-catalog/error.html) | [✅](pages/marketplace-catalog/include-sold.html) | [✅](pages/marketplace-catalog/no-results.html) |  |  |  |  | `L2-078`, `L2-079`, `L2-081` |
| Marketplace item detail (`marketplace-item`) | [✅](pages/marketplace-item/default.html) | [✅](pages/marketplace-item/loading.html) | [✅](pages/marketplace-item/empty.html) | [✅](pages/marketplace-item/error.html) |  |  | [✅](pages/marketplace-item/sold.html) |  |  |  | `L2-080`, `L2-081` |
| Contact seller inquiry (`marketplace-inquiry`) | [✅](pages/marketplace-inquiry/default.html) | [✅](pages/marketplace-inquiry/loading.html) | ➖ | [✅](pages/marketplace-inquiry/error.html) |  |  |  | [✅](pages/marketplace-inquiry/invalid.html) | [✅](pages/marketplace-inquiry/success.html) | [✅](pages/marketplace-inquiry/sold-blocked.html) | `L2-081` |

<!-- coverage:end -->
