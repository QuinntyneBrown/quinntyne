# Browse series collections

## Overview

The photography portfolio organizes published work into thematic series presented on the collections screen (`1Collections`, Magic Patterns design `h4TRcp6wwoWg5vNibS1813`, screen ID `jDB4Hvi22F8RUSDra3Ypkf`).

Key terms used in this slice:

- **photographic series** — curated group of public photographs sharing a title, slug, cover derivative, and ordered frame list exported as static site data
- **derived photo count** — exact non-negative integer frame count computed directly from a series' exported frame list so `1Collections` and `1Gallery` remain consistent

Visitors open `1Collections` to scan every available series, verify each series title alongside its exact integer photograph count, and select a series to enter `1Gallery`. The displayed photo count is derived directly from the static frame manifest so the shown number matches the frames rendered inside `1Gallery`.

This feature belongs to the `photography-portfolio` subsystem (`L1-014`). Like every screen on `photography.quinton.com`, `1Collections` runs strictly in the browser from prebuilt static files with no Life OS workspace backend, no runtime workspace API, and no visitor cookies or storage.

## Description

No production application code exists in the repository yet. The design separates implemented mock assets from proposed runtime types.

**Implemented repository assets (current baseline):**
- `docs/mocks/pages/preview/page-collections.html` — static workspace preview frame displaying the `Collections` route tab in the `photography.quinton.com` preview shell.
- `docs/mocks/pages/release/default.html` — workspace release manifest confirming `Collections` compiles to a static HTML document with private workspace records excluded.
- `docs/mocks/assets/tokens.css` and `docs/mocks/assets/ui.css` — semantic light/dark colour tokens, responsive grid primitives, and WCAG AA focus outlines.

**Proposed runtime types (not yet implemented in code):**
- **`CollectionsPage`** *(proposed)* — static page controller for `1Collections`. It renders the responsive series card grid across XS (`< 576 px`) through XL (`>= 1200 px`) without horizontal overflow or truncated photo counts, exposes accessible link names combining series title and count, and mounts `Skip to content`.
- **`SeriesCatalogService`** *(proposed)* — client domain service that reads the static series manifest, validates each `SeriesSummary`, derives `photoCount` directly from `frames.length`, and manages `CollectionsViewState`.
- **`SeriesSummary`** *(proposed)* — immutable value object holding `seriesSlug`, `title`, `coverSrc`, `coverAltText`, `aspectRatio`, and `photoCount` (exact non-negative integer).
- **`CollectionsViewState`** *(proposed)* — enumeration of catalog states: `LoadingManifest`, `Populated`, `EmptyCatalog`, and `ManifestError`.
- **`PortfolioNavigationService`** *(proposed)* — client-side router navigating to `1Gallery` scoped by `seriesSlug` within `100 ms` locally without network backend requests.

**Domain state transitions and failure handling:**
- Loading transitions `LoadingManifest -> Populated` when one or more valid series exist, `LoadingManifest -> EmptyCatalog` when zero series exist, or `LoadingManifest -> ManifestError` when the static manifest fails to parse or load.
- If a serialized `declaredCount` field in static metadata disagrees with `frames.length`, `SeriesCatalogService` computes `photoCount = frames.length` so displayed counts match the actual frames shown in `1Gallery`.
- Series cards reflow from single-column (`XS`) to multi-column (`SM`–`XL`) grids while keeping integer counts unclipped and cover images bound to explicit aspect ratios (`CLS = 0`).
- Under `L2-054`, responsive XS–XL layout, accessible link names, descriptive `alt` text, and WCAG AA contrast form the portfolio baseline, while programmatic form error binding (`aria-invalid` / `aria-describedby` on `1Inquiry`) and `prefers-reduced-motion: reduce` (`<= 10 ms`) remain `[Proposed production policy]` safeguards for review.
- The static site generator and public CDN host remain `<TO SUPPLY>`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-049` | `L1-014` | The photography portfolio collections screen (`1Collections`) must display every photographic series with its series title and exact photo count, linking directly into `1Gallery`. |
| `L2-054` | `L1-014` | All six photography portfolio screens must maintain responsive layouts across XS–XL viewports, complete keyboard and screen-reader accessibility, WCAG AA light/dark contrast, and smooth non-shifting media transitions. |

## Diagrams

### System context

A visitor browses published series on the static Photography Portfolio site served over HTTPS from a static file host, isolated from the owner's local workspace.

![C4 system context for browsing series collections](diagrams/c4-context.png)

### Containers

The browser renders `1Collections` using static HTML, CSS, client scripts, and prebuilt collection manifests from the static bundle, with no workspace backend.

![C4 container view for browsing series collections](diagrams/c4-container.png)

### Components

Inside the static portfolio web app, `CollectionsPage` loads series summaries through `SeriesCatalogService` and hands off selected series slugs to `PortfolioNavigationService`.

![C4 component view for browsing series collections](diagrams/c4-component.png)

### Class structure

`CollectionsPage` depends on `SeriesCatalogService` and `PortfolioNavigationService`; `SeriesCatalogService` produces `SeriesSummary` records and tracks `CollectionsViewState`.

![Class diagram for browsing series collections](diagrams/class-structure.png)

### Behaviour — list series with exact photo counts and open gallery

`SeriesCatalogService` derives exact integer photo counts from static frame lists (`L2-049`), renders accessible cards across light and dark themes (`L2-054`), and opens `1Gallery` for the chosen series within `100 ms`.

![Sequence diagram for listing series collections and opening gallery](diagrams/sequence-list-and-open-series.png)

### Behaviour — empty catalog, count reconciliation, and responsive reflow

When the static manifest is empty, unreadable, or carries a stale count field, `SeriesCatalogService` reconciles counts from the frame list or renders a clean fallback state with zero horizontal overflow across XS–XL (`L2-049`, `L2-054`).

![Sequence diagram for empty catalog and count reconciliation](diagrams/sequence-empty-and-mismatch-handling.png)

## Public runtime

Build the supplied Magic Patterns screens as isolated, client-only static assets with local images and fonts. Navigation uses in-memory state. The rendered HTML snapshots also serve as phone and desktop mocks in both color schemes. No private service, analytics or browser persistence is required.
