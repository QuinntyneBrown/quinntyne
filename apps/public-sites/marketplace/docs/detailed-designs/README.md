# Local Marketplace (`public-sites/marketplace`)

## Overview

The local marketplace public site (`public-sites/marketplace`, slice `122`, journey `J61`) enables Quinntyne Brown to list new and gently used personal items priced in Canadian dollars (`CAD`) for local in-person pickup in Toronto. Visitors browse, search, filter, sort, inspect item specifications and photographs, and compose an item-bound buyer inquiry for arranging inspection, in-person payment, and pickup.

Key terms used in this slice:

- **editable catalog** — a single standalone JSON data file (`src/catalog.json`) decoupled from React UI components so listings, prices, pickup areas, and `available`/`sold` statuses can be maintained without modifying presentation code
- **defense-in-depth sold guard** — dual enforcement that disables buyer inquiries for `sold` items in the UI and independently rejects `sold` or unknown `itemId` values inside the pure inquiry builder helper (`buildSellerInquiry`)
- **item-bound client-side inquiry** — zero-storage form workflow that validates buyer fields in memory, binds the inquiry to one available catalog item, builds a strictly percent-encoded `mailto:` URI, and exposes a visible `example.org` fallback email with clipboard copy
- **no-checkout guarantee** — architectural invariant prohibiting shopping carts, checkout flows, card entry fields, payment processor SDKs, or outbound HTTP form transmission

This feature belongs to the `public-sites` subsystem (`L1-021`). The site compiles to static HTML, CSS, and client-side JavaScript via React 18 and `esbuild` under the existing portfolio build contract (`export default App({ start })`, `export const pages = { home: "home", ... }`). No workspace backend, no HTTP `POST` endpoint, and no writes to `localStorage`, `sessionStorage`, `IndexedDB`, or cookies occur at any stage.

## Description

The slice is structured into decoupled data, pure domain helpers, local artwork assets, and React 18 UI views inside `src/`, backed by reusable token-driven component styles under `src/components/`.

**Design and mock assets:**
- `src/components/marketplace-components.css` — token-driven component primitives (`.mp-listing-card`, `.mp-price-tag`, `.mp-status-badge`, `.mp-filter-bar`, `.mp-payment-note`, `.mp-sold-banner`, `.mp-gallery`, `.mp-inquiry-panel`) consuming `docs/design-system/tokens/tokens.css`.
- [`docs/mocks/`](../mocks/README.md) — self-contained static HTML mock suite covering `marketplace-catalog`, `marketplace-item`, and `marketplace-inquiry` across all states (`default`, `include-sold`, `no-results`, `sold`, `invalid`, `success`, `sold-blocked`, `loading`, `empty`, `error`) in light and dark themes at phone and desktop widths.

**Runtime modules (`src/`):**
- **`catalog.json`** — standalone editable catalog defining `seller` metadata (`name`, `city`, `contactEmail` using `example.org`, `acceptedPayments`) and `items[]`. Each item carries `id`, `title`, `priceCad` (`>= 0` finite number), `condition` (`"New" | "Like New" | "Good" | "Fair"`), `category`, `status` (`"available" | "sold"`), `pickupArea`, `description`, `specs` (string array), `images` (`[{ ref, alt }]` local references with non-empty alt text), and `listedDate` (ISO `YYYY-MM-DD`).
- **`marketplace.js`** — pure ES module (zero DOM or React dependencies, importable by both Node tests and the esbuild client bundle) exporting:
  - `validateCatalogItem(item)` and `validateCatalog(raw)` — validates every required field, finite non-negative `priceCad`, closed enums (`condition`, `status`), local-only image refs (rejecting `http://`, `https://`, `javascript:` URLs), non-empty `alt` text, valid ISO calendar dates (`YYYY-MM-DD`), and unique `id` values.
  - `formatCad(priceCad)` — formats Canadian dollar values deterministically (`$0 CAD`, `$185 CAD`, `$1,450 CAD`).
  - `filterAndSortItems(items, criteria)` — applies live keyword search (`title`, `description`, `category`, `pickupArea`, `specs`, `condition`), condition filter (`All`, `New`, `Used`), category filter, CAD price tier (`All`, `under-50` `< 50`, `50-200` `50..200`, `200-plus` `> 200`), availability filter (`includeSold` false/true), and deterministic sort (`featured` newest-first with available prioritized, `price-asc`, `price-desc`).
  - `buildSellerInquiry(input, catalogItems, sellerAddress)` — enforces the defense-in-depth sold guard (rejecting missing/unknown `itemId` and `item.status === "sold"`), validates `buyerName` (`1..70` trimmed), `buyerEmail` (`<= 120`, valid email syntax, no `\r`/`\n`), `paymentMethod` strictly in `["Cash (CAD)", "Interac e-Transfer (CAD)"]`, `pickupWindow` (`1..120` trimmed, no `\r`/`\n`), and `message` (`1..380` trimmed), and builds a strictly percent-encoded `mailto:` URI containing only `subject` and `body` query parameters to block `mailto:` header injection (`cc`, `bcc`, `subject`, `body`).
- **`artwork.js`** — pure local artwork resolver mapping local `catalog.json` image refs (`local://...`) to original studio-styled SVG data URIs (`data:image/svg+xml;charset=utf-8,...`), satisfying strict CSP (`img-src 'self' data:`) with zero external network requests and zero layout shift.
- **`index.tsx`** — entry point fulfilling the existing portfolio build contract:
  - `export const pages = { home: "home", detail: "detail", inquiry: "inquiry", sold: "sold" }` so SSR renders `index.html`, `home.html`, `detail.html`, `inquiry.html`, and `sold.html`.
  - `export default function Marketplace({ start, catalog, contactEmail })` accepting optional `catalog` and `contactEmail` overrides for configurable sample content while defaulting to `catalog.json`.
- **`MarketplaceShell.tsx`**, **`CatalogView.tsx`**, **`ItemDetailView.tsx`**, **`InquiryView.tsx`** — React 18 views implementing keyboard navigation (`Tab`, `Enter`, `Escape`, gallery `ArrowLeft`/`ArrowRight`), live announcements (`aria-live="polite"`), accessible error bindings (`aria-invalid`, `aria-describedby`), clipboard copy with DOM selection fallback (`Copied` / `Selected` + 2500 ms timer reset), and responsive layouts across XS–XL (`320px`–`1280px+`) in light and dark themes.
- **`index.css`** — responsive light and dark theme stylesheet harmonized with `src/base.css` and `src/theme.css`.

**Domain state transitions and failure handling:**
- Loading the catalog parses and validates `catalog.json` via `validateCatalog`; invalid items are reported cleanly rather than crashing rendering.
- Adjusting search, condition, category, price tier, sold toggle, or sort recomputes visible listings synchronously in memory; zero matches render a recoverable `No matching items` panel with a `Clear filters` button that resets all active filters.
- Selecting an item opens `ItemDetailView` with multi-image keyboard gallery, specs, pickup neighborhood, and accepted in-person CAD payment notes (`Cash (CAD)`, `Interac e-Transfer (CAD)`).
- For `sold` items, the UI displays a prominent `Sold` badge and disables `Contact seller`; even if `InquiryView` or `buildSellerInquiry` is invoked directly for a `sold` or unknown `itemId`, the guard blocks form submission and generates no `mailto:` URI.
- For `available` items, submitting valid fields in `InquiryView` generates the strictly percent-encoded `mailto:` draft, displays a copyable draft summary and visible `example.org` fallback address, and performs zero browser storage writes or network requests.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines level-1 capability `L1-021`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-078` | `L1-021` | The marketplace shall load item listings from a single standalone editable catalog file decoupled from UI components and validated by a pure helper enforcing required schema fields, non-negative finite CAD prices, allowed condition and status enums, local image references with alt text, and ISO `YYYY-MM-DD` listed dates. |
| `L2-079` | `L1-021` | The marketplace catalog view shall provide live keyword search, condition filter (`All`, `New`, `Used`), category filter, CAD price tiers (`All`, `Under $50 CAD`, `$50–$200 CAD`, `$200+ CAD`), availability toggle (`Available only` vs `Include sold`), sorting (`Featured / Newest`, `Price: Low to High`, `Price: High to Low`), and a recoverable `No matching items` state with `Clear filters`. |
| `L2-080` | `L1-021` | The marketplace item detail view shall display item imagery, specifications, condition, CAD price, pickup neighbourhood, and accepted in-person CAD payment notes (`Cash (CAD)`, `Interac e-Transfer (CAD)`) with strictly no online checkout, cart, or payment processing. |
| `L2-081` | `L1-021` | The marketplace shall enforce a defense-in-depth sold guard blocking inquiries on sold or unknown items in both UI and pure inquiry helper, validate item-bound buyer inquiries (`buyerName` `1..70`, `buyerEmail` `<=120`, `paymentMethod` in `{Cash (CAD), Interac e-Transfer (CAD)}`, `pickupWindow` `1..120`, `message` `1..380`) to build strictly percent-encoded `mailto:` drafts with visible `example.org` fallback email and clipboard copy, enforce zero storage and zero external requests, and satisfy responsive XS–XL layouts and WCAG 2.2 AA contrast in light and dark themes. |

## Diagrams

PlantUML diagram sources live in `diagrams/` and follow the C4, UML class, and UML sequence conventions.

### System context

A visitor browses the static local marketplace in the browser, filters CAD listings, inspects pickup details, and hands off an item-bound `mailto:` inquiry to their own local email application; zero workspace backend, checkout service, or payment gateway exists.

- Source: [c4-context.puml](diagrams/c4-context.puml)

![c4-context](diagrams/c4-context.png)

### Containers

The static marketplace web app bundles the editable catalog, pure domain helpers, local SVG artwork, and React 18 views into client-only HTML/CSS/JS with zero cookies, zero browser storage writes, and zero HTTP form posts.

- Source: [c4-container.puml](diagrams/c4-container.puml)

![c4-container](diagrams/c4-container.png)

### Components

Inside the static marketplace runtime, `Marketplace` routes between `CatalogView`, `ItemDetailView`, and `InquiryView`, delegating schema checks, discovery filtering/sorting, and defense-in-depth inquiry building to pure helpers in `marketplace.js` and local imagery resolution to `artwork.js`.

- Source: [c4-component.puml](diagrams/c4-component.puml)

![c4-component](diagrams/c4-component.png)

### Class structure

`CatalogData`, `CatalogItem`, `DiscoveryCriteria`, `BuyerInquiryInput`, and `InquiryResult` model the static domain contract enforced by `validateCatalog`, `filterAndSortItems`, and `buildSellerInquiry`.

- Source: [class-structure.puml](diagrams/class-structure.puml)

![class-structure](diagrams/class-structure.png)

### Behaviour — catalog validation, discovery filtering, and empty-state recovery

The catalog loads and validates on initialization, filters and sorts listings synchronously in memory across search, condition, category, CAD price tier, availability toggle, and sort options, and recovers from zero matches via `Clear filters` (`L2-078`, `L2-079`).

- Source: [sequence-discover-and-filter.puml](diagrams/sequence-discover-and-filter.puml)

![sequence-discover-and-filter](diagrams/sequence-discover-and-filter.png)

### Behaviour — sold guard and item-bound inquiry builder

Sold items disable `Contact seller` in `ItemDetailView` and are independently rejected by `buildSellerInquiry`; available items validate every field boundary, percent-encode all query parameters against header injection, and expose both `mailto:` handoff and visible fallback email with clipboard copy (`L2-080`, `L2-081`).

- Source: [sequence-sold-guard-and-inquiry.puml](diagrams/sequence-sold-guard-and-inquiry.puml)

![sequence-sold-guard-and-inquiry](diagrams/sequence-sold-guard-and-inquiry.png)

## Public runtime

The marketplace compiles as an isolated, client-only static site with local fonts and local SVG artwork under `public-sites/build.js` (`export default App({ start })`, `export const pages = { home: "home", ... }`). Navigation and filter states live strictly in React memory with zero browser persistence, zero external network calls, and zero checkout or card processing.

### Issue 132 - Keyboard return

Inquiry Back must restore Contact seller. Detail Back must restore the selected card even after sorting. Store a stable control identifier across unmounts and focus after React commits the destination. Direct loads have no opener. Reuse existing focus rings and layouts. No new visual state or token.

Issue 133. The archived dWn5LbmswyENLf6G5yek67 screen at revision d074bdb7 has different wrapping across themes. Scope the narrow title and stat rules to light where required, allow a taller dark phone heading line and release the summary width after draft creation. Existing mock content differs from the six-item catalog. Reuse the current tokens.

Issue 133 desktop catalog. The light preview ends the first lead line at pickup and uses shorter product lines than dark. Limit text measure in font-relative units in the light three-column grid. Keep prices intrinsic and leave phone, tablet and dark rules alone. The legacy three-item mock lacks these titles. No new tokens.

Issue 133 detail height. The archived light detail references (d074bdb7) use a shorter stacked layout. Give the 13px footer and helper copy a 1.25rem line box on stacked details, including the wrapping payment note on phones. Preserve natural flow, desktop, catalog and inquiry. Reuse existing type and colors. Phone and desktop mock checks passed in both themes.

Issue 135. Preserve the pointer, focus and rendered input styles during capture. Wait for local fonts and finite animations, then compare consecutive native PNGs without masks, cropping, retries or tolerance. Only capture tooling changes. No UI, mock or token changes.

Issue 133 mobile catalog. The d074bdb7 dark and open navigation images show the same compact highlights, shorter heading measure and tighter introduction. Use natural wrapping and existing fonts with the original line boxes. Remove the dark heading line-height compensation. Keep closed light styles. The earlier mock catalog has different content and passed phone and desktop checks in both themes.

Issue 133 compact catalog. The d074bdb7 open mobile drawer and dark catalog renders match system fallbacks in the archived stylesheet. Scope the type tokens to the catalog shell at the existing 680px breakpoint, inherit body text there and remove artificial heading and lead constraints. Preserve light closed, detail and inquiry typography. The earlier mock fixtures passed both themes at 360px and 1280px.

The archived .mp-toggle uses 12px inline padding and 10px gap. Restore these in compact layouts only. Keep the 44px hit area and tablet row.

Use zero checkbox margin in compact layouts to match the archived reset. Keep native margins on the tablet filter row.

Issue 133 dark desktop. At the existing 1021px desktop breakpoint use the d074bdb7 dark renders for catalog, detail and inquiry. Apply the compact type and filter tokens at the root. Normalize specification markers, radio margins and legend padding within their components. Retain tablet filters and light desktop measures. The separate mock fixtures passed in both themes.

Issue 133 light detail and inquiry. The six checked d074bdb7 previews improve with the desktop reset. Share those component rules with light screens without changing compact dark screens. Keep the list semantics and native radio behavior. The mock catalog is separate and passed its phone and desktop checks in both themes.

Issue 133, Include sold. The archived light catalogs at all three widths improve with the compact spacing. Apply it directly to the toggle and checkbox across themes, replacing the earlier tablet margin exception. Keep filter font sizes independent and check the tablet row after removing the browser margin.
Issue 133, desktop draft. Use the synthetic buyer and in-person Interac choice recorded for mp-inquiry-desktop-success-light. Check the generated draft text before the existing title wrap assertion. Preserve the default Cash selection in the product. No design, token or mock changes.
Issue 133, light inquiry. The catalog lead width also affects Contact seller. Scope the desktop catalog rule to its hero and give the inquiry lead 41em so CAD payment fits together. Use the existing system-ui stack on form inputs and the message area, retaining the 15px size, labels and line height. Keep the same layout before and after submission. All five archived light inquiries improved in the browser trial. Separate phone and desktop mocks passed in both themes.
Issue 133, desktop light catalog. The archived default preview shows the Condition group at x=1007 through 1192. Give the group a 186px minimum and distribute spare space across its buttons. Preserve the 14px gap, intrinsic growth, compact layout and dark styles. Phone and desktop mocks passed in both themes. Reuse existing button colors and typography.
The default preview shows the Price border ending at x=422 and Sort starting at x=437. Reduce the price select's end padding by 2px and reuse the system sans stack from buyer inputs for light desktop filter labels. The combined browser trial improves all five archived states. Avoid shifting the controls during focus or hover.
Issue 133. The 9192eb88 default preview shows taller description glyphs near y=992. Reuse the light filters' system sans stack at 15px with the existing 21px line spacing for desktop cards only. Preserve the clamp, colors, and grid. Phone and desktop mock checks passed in both themes.
Issue 133. In the archived light desktop catalog the Sort border ends at x=619 inclusive and Include sold spans x=634 through 769. Apply minimum widths to the existing select and checkbox label at the light desktop breakpoint. Keep native growth, theme tokens and compact wrapping. The earlier three-item mocks passed the phone and desktop checks in both themes.
The width change alone increased the hover and focus differences by 142 pixels. Reuse the filter labels' system sans stack on Sort and Include sold to reduce differences across both reference sources without moving controls during interaction.
Issue 133. For the light desktop catalog only, reuse the description system sans stack for secondary card text. Preserve the title, prices, sizes and line spacing. The archived Magic Patterns default improved in isolated trials for each selector. Keep the lead unchanged because system sans shifted the first line break past pickup. The older phone and desktop mocks passed both themes.
Issue 133. Use the existing light desktop filter label stack for the catalog introduction and result count. A 37.7em measure preserves the pickup and e-Transfer breaks at 1280px. Keep 16px and the existing line height. Leave statistics unchanged because changing their font moved the group and increased default differences. Phone and desktop mocks passed both themes.
Issue 133. Scope the pickup text stack to the footer on light desktop pages containing the catalog hero. Retain the existing size, gap and line height. Phone and desktop mocks passed in both themes. The 1280px available preview improved in isolation.
Issue 133. Reuse the result count font for the catalog empty-state paragraph on light desktop. Limit the rule to the catalog so missing item pages retain their own typography. The pinned no-results preview improved with the paragraph alone. Changing the heading or button increased differences. Phone and desktop mocks passed in both themes.
Issue 133. The pinned Magic Patterns light catalog uses wider, heavier titles than DM Sans at 600. Use Verdana with the catalog sans token as fallback and weight 700 on light desktop cards. Keep 18px and the current line height. Preserve mobile and dark styles. The phone and desktop mock checks passed in both themes.
The former 12em cap moved Pour- off the first line in the heavier face. Let the price and flex gap determine the available width. Keep this layout during hover to avoid moving text in adjacent cards.
Issue 133. The audited 1280px light inventory summary has taller glyphs than DM Mono. Prefer Lucida Console with the existing mono token as fallback on the catalog alone. The preview trial kept the pill bounds and reduced unequal pixels by 181. Keep the 12px size and both dark and compact treatments. The phone and desktop mocks passed in both themes.
Issue 133. The M5 preview comparison favored the inventory summary face over the current price face, Consolas and Courier New. Share the light desktop family declaration with card prices. Retain the mono token fallback, size and line height. Keep detail pages and compact and dark catalogs unchanged. Both themes passed phone and desktop mock checks.
Issue 133. Preserve the 16px search and select sizes required by 124. In the 1280px light catalog trial Arial reduced differences across all five states. Prefer it for search only with the existing sans token as fallback. Keep compact, dark and select styles unchanged. Phone and desktop mock checks passed in both themes.
