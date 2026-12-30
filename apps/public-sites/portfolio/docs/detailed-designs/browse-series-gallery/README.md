# Browse series gallery

## Overview

The photography portfolio gallery screen (`1Gallery`, Magic Patterns design `h4TRcp6wwoWg5vNibS1813`, screen ID `ntWDt4v9TbvaAuzB3gmyym`) presents a selected photographic series with an editorial note, titled frames, direct lightbox inspection, and cyclic series progression.

Key terms used in this slice:

- **labelled image gallery** — series-scoped view on `1Gallery` pairing an editorial gallery note with titled photographic frames and cyclic `Next` navigation
- **labelled photograph** — gallery thumbnail item displaying a visible caption label alongside descriptive `alt` text and opening exact position `k` inside `1Lightbox`

Visitors enter `1Gallery` from `1SelectedWork`, `1Collections`, or upon closing `1Lightbox`. Selecting labelled image `k` passes the exact series slug and 1-based position `k` to `1Lightbox` within `100 ms` locally. Activating `Next` advances sequentially through the ordered galleries and wraps cyclically from the final gallery back to the first.

This feature belongs to the `photography-portfolio` subsystem (`L1-014`). The screen runs strictly as static HTML, CSS, and client-side JavaScript delivered from a read-only static asset host, with zero Life OS workspace backend calls.

## Description

No production frontend code exists in the repository yet. The design separates implemented mock assets from proposed runtime types.

**Implemented repository assets (current baseline):**
- `docs/mocks/pages/preview/page-gallery.html` — static workspace preview frame illustrating the `Gallery` navigation item, heading, and responsive preview layout.
- `docs/mocks/pages/release/default.html` — release review manifest listing `Gallery` as a static HTML page excluding private workspace records and local APIs.
- `docs/mocks/assets/tokens.css` and `docs/mocks/assets/ui.css` — semantic light/dark colour tokens, aspect-ratio frame styles, and keyboard focus outlines.

**Proposed runtime types (not yet implemented in code):**
- **`GalleryPage`** *(proposed)* — static page controller for `1Gallery`. It renders the gallery note, lays out labelled thumbnails with explicit dimensions (`CLS = 0`) across XS–XL viewports, wires keyboard and pointer activation for each frame `k`, and renders the cyclic `Next` navigation control.
- **`GalleryNavigator`** *(proposed)* — client domain service owning `GalleryViewState`. It resolves the requested `seriesSlug` against the ordered static gallery catalog, validates frame labels and non-empty `altText`, and computes the cyclic `Next` gallery target (`last -> first`).
- **`GallerySeries`** *(proposed)* — immutable value object carrying `seriesSlug`, `title`, `galleryNote`, `orderIndex`, and ordered `GalleryFrame[]`.
- **`GalleryFrame`** *(proposed)* — immutable value object holding `frameId`, `position` (`1..N`), `label`, `thumbnailSrc`, `displaySrc`, `width`, `height`, `aspectRatio`, and non-empty `altText`.
- **`GalleryViewState`** *(proposed)* — enumeration of gallery states: `LoadingSeries`, `Rendered`, `EmptySeries`, and `SeriesNotFound`.
- **`PortfolioNavigationService`** *(proposed)* — client-side router launching `1Lightbox` at exact `(seriesSlug, position)` or transitioning locally to the next cyclic `1Gallery` within `100 ms`.

**Domain state transitions and failure handling:**
- Loading transitions `LoadingSeries -> Rendered` when `seriesSlug` matches a populated series, `LoadingSeries -> EmptySeries` when the matched series holds zero frames, or `LoadingSeries -> SeriesNotFound` when the slug is absent from the static manifest (offering a direct link to `1Collections` without invoking any backend).
- Activating labelled image `k` in `Rendered` invokes `PortfolioNavigationService.OpenLightbox(seriesSlug, k)`, preserving the exact index `k` and descriptive `altText`.
- Activating `Next` in `Rendered` computes `(orderIndex + 1) mod totalSeriesCount`, wrapping cyclically from the last gallery to index `0`.
- Thumbnail decode failure preserves the explicit container aspect ratio (`CLS = 0`) and renders the frame's label and `altText` fallback without obstructing remaining frames or `Next` navigation.
- Under `L2-054`, responsive XS–XL layout, keyboard operability, descriptive `alt` text, and WCAG AA contrast apply across the portfolio, while programmatic form error binding (`aria-invalid` / `aria-describedby` on `1Inquiry`) and `prefers-reduced-motion: reduce` (`<= 10 ms`) remain `[Proposed production policy]` safeguards for review.
- The static site generator and public hosting endpoint remain `<TO SUPPLY>`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-050` | `L1-014` | The photography portfolio gallery screen (`1Gallery`) must display the gallery note, labelled photographs that open directly into `1Lightbox`, and cyclic next navigation. |
| `L2-054` | `L1-014` | All six photography portfolio screens must maintain responsive layouts across XS–XL viewports, complete keyboard and screen-reader accessibility, WCAG AA light/dark contrast, and smooth non-shifting media transitions. |

## Diagrams

### System context

A visitor inspects a published photographic series on the static Photography Portfolio site served read-only from a static file host, with no workspace backend.

![C4 system context for browsing a series gallery](diagrams/c4-context.png)

### Containers

The visitor browser loads the static gallery page, series manifest, and derivative thumbnails from the prebuilt static bundle; no workspace API is present on the public site.

![C4 container view for browsing a series gallery](diagrams/c4-container.png)

### Components

Inside the static portfolio web app, `GalleryPage` delegates series resolution and cyclic `Next` indexing to `GalleryNavigator` and invokes `PortfolioNavigationService` to open exact frame `k` in `1Lightbox`.

![C4 component view for browsing a series gallery](diagrams/c4-component.png)

### Class structure

`GalleryNavigator` owns `GalleryViewState` and composes `GallerySeries` aggregates containing ordered `GalleryFrame` records; `GalleryPage` binds user actions to `GalleryNavigator` and `PortfolioNavigationService`.

![Class diagram for browsing a series gallery](diagrams/class-structure.png)

### Behaviour — render labelled gallery and open exact frame in lightbox

`GalleryPage` renders the gallery note and labelled frames with reserved aspect ratios (`CLS = 0`), and activating image `k` opens `1Lightbox` on exact position `k` with matching `alt` text within `100 ms` (`L2-050`, `L2-054`).

![Sequence diagram for opening a labelled frame in lightbox](diagrams/sequence-open-labelled-frame.png)

### Behaviour — cyclic next navigation and missing series fallback

Activating `Next` on the final gallery wraps cyclically to the first gallery (`L2-050`), while an unrecognized `seriesSlug` enters `SeriesNotFound` and provides keyboard-accessible recovery to `1Collections` with zero horizontal overflow (`L2-054`).

![Sequence diagram for cyclic next navigation and missing series fallback](diagrams/sequence-cyclic-next-and-missing-series.png)

## Public runtime

Build the supplied Magic Patterns screens as isolated, client-only static assets with local images and fonts. Navigation uses in-memory state. The rendered HTML snapshots also serve as phone and desktop mocks in both color schemes. No private service, analytics or browser persistence is required.
