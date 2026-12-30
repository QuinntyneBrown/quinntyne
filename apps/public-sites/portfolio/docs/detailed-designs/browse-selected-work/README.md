# Browse selected work

## Overview

The public photography portfolio (`photography.quinton.com`, Magic Patterns design `h4TRcp6wwoWg5vNibS1813`) operates as a standalone static website with no Life OS workspace backend, no workspace API, and no runtime database. Its entry screen (`1SelectedWork`, screen ID `pSQ9a5c1yD5CZacvXx9bPr`) showcases curated photography pairs and links into the full-screen lightbox (`1Lightbox`) and labelled gallery (`1Gallery`).

Key terms used in this slice:

- **selected work carousel** — two-photograph featured sequence on `1SelectedWork` (`slot A` and `slot B`) that cycles continuously and opens exact frames in `1Lightbox`
- **exact-slide activation** — navigation handoff passing the clicked photograph's 1-based slide index (`A` or `B`) directly to `1Lightbox` without resetting to the first frame
- **static portfolio bundle** — prebuilt HTML, CSS, JavaScript, JSON manifest, and sized image derivatives served read-only over HTTPS without workspace APIs

Visitors land on `1SelectedWork` to inspect curated photography pairs across extra small (`< 576 px`) through extra large (`>= 1200 px`) viewports in light or dark theme. Activating either visible photograph opens `1Lightbox` on that exact slide index (`A` or `B`) rather than resetting to the first frame. A companion link routes directly to the labelled gallery (`1Gallery`) within `100 ms` locally without network round-trips.

This feature sits at the entry of the `photography-portfolio` subsystem (`L1-014`). Static HTML, CSS, client scripts, and web-optimized image derivatives are exported offline from the local workspace and served read-only from a static file host.

## Description

No production TypeScript or framework code exists in the repository yet. The design separates implemented mock assets from proposed runtime types.

**Implemented repository assets (current baseline):**
- `docs/mocks/pages/preview/page-selected-work.html`, `tab-desktop.html`, and `tab-mobile.html` — static HTML workspace preview frames illustrating the `Selected work` navigation entry, display heading (`DM Serif Display`), and responsive portfolio container (`.detail-131`..`.detail-137`).
- `docs/mocks/pages/release/default.html` — workspace release manifest confirming `Selected work` is emitted as static HTML excluding private workspace data and local APIs.
- `docs/mocks/assets/tokens.css` and `docs/mocks/assets/ui.css` — semantic light/dark colour tokens, focus-visible outlines, skip-link styles, and `prefers-reduced-motion` overrides.

**Proposed runtime types (not yet implemented in code):**
- **`SelectedWorkPage`** *(proposed)* — static page controller for `1SelectedWork`. It mounts the `Skip to content` landmark link, renders the two-photograph stage (`slot A` and `slot B`), binds keyboard (`ArrowLeft`, `ArrowRight`, `Enter`) and pointer handlers, and renders the link to `1Gallery`.
- **`SelectedWorkCarousel`** *(proposed)* — in-browser domain state machine owning `SelectedWorkState`. It holds the ordered `SelectedSlide` list, calculates the active pair window `(slotAIndex, slotBIndex)`, and performs cyclic previous/next wrap (`N - 1 -> 0` and `0 -> N - 1`).
- **`SelectedSlide`** *(proposed)* — immutable value object carrying `slideId`, `positionIndex`, `seriesSlug`, `derivativeSrc`, `width`, `height`, `aspectRatio`, and non-empty `altText`.
- **`SelectedWorkState`** *(proposed)* — enumeration of viewer states: `LoadingManifest`, `Ready`, `SingleItemFallback`, `EmptyCatalog`, and `MediaError`.
- **`PortfolioNavigationService`** *(proposed)* — client-side router transitioning to `1Lightbox` with an exact target `slideIndex` (`A` or `B`) or to `1Gallery` within `100 ms` locally without issuing backend API requests.
- **`StaticPortfolioManifestLoader`** *(proposed)* — static data reader loading prebuilt `selected-work.json` (embedded inline or fetched as a static JSON file from the static host) and validating positive aspect ratios and non-empty `altText` before rendering.

**Domain state transitions and failure handling:**
- Initial load transitions `LoadingManifest -> Ready` when at least two slides exist, `LoadingManifest -> SingleItemFallback` when one slide exists (disabling redundant pair navigation), or `LoadingManifest -> EmptyCatalog` when zero slides exist (displaying a static notice and link to `1Collections`).
- In `Ready`, activating `Next` on the final slide wraps cyclically to index `0`; activating `Previous` on index `0` wraps cyclically to index `N - 1`.
- Activating photograph `A` transitions to `1Lightbox` bound to `slotAIndex`; activating photograph `B` transitions to `1Lightbox` bound to `slotBIndex`.
- Image decode failures transition only the affected slot to `MediaError`, retaining the reserved aspect-ratio box (`CLS = 0`) and rendering the slide's `altText` as visible fallback copy so surrounding controls remain operable.
- Under `L2-054`, responsive XS–XL layout, keyboard access, descriptive `alt` text, and WCAG AA contrast apply across all six portfolio screens, while programmatic form error association (`aria-invalid` / `aria-describedby` on `1Inquiry`) and `prefers-reduced-motion: reduce` (`<= 10 ms`) remain `[Proposed production policy]` safeguards for review.
- The static site build framework and exact public CDN host remain `<TO SUPPLY>`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-048` | `L1-014` | The photography portfolio selected work screen (`1SelectedWork`) must present a two-photograph feature/carousel with cyclic previous/next navigation, exact-slide activation into `1Lightbox`, and a link to `1Gallery`. |
| `L2-054` | `L1-014` | All six photography portfolio screens must maintain responsive layouts across XS–XL viewports, complete keyboard and screen-reader accessibility, WCAG AA light/dark contrast, and smooth non-shifting media transitions. |

## Diagrams

### System context

A public visitor browses curated photography on the static Photography Portfolio site served over HTTPS, with no runtime connection to the owner's local Life OS workspace.

![C4 system context for browsing selected work](diagrams/c4-context.png)

### Containers

The visitor browser executes the static portfolio web app using prebuilt HTML, CSS, client scripts, and web-optimized image derivatives from the static asset host; no workspace backend exists on the public site.

![C4 container view for browsing selected work](diagrams/c4-container.png)

### Components

Inside the static portfolio web app, `SelectedWorkPage` coordinates `StaticPortfolioManifestLoader`, `SelectedWorkCarousel`, and `PortfolioNavigationService` to render the two-photograph pair and hand off exact slide indices.

![C4 component view for browsing selected work](diagrams/c4-component.png)

### Class structure

`SelectedWorkPage` uses `SelectedWorkCarousel`, which composes `SelectedSlide` items and tracks `SelectedWorkState`, while delegating route transitions to `PortfolioNavigationService`.

![Class diagram for browsing selected work](diagrams/class-structure.png)

### Behaviour — cycle selected work and open exact slide in lightbox

`SelectedWorkCarousel` handles cyclic previous/next wrap across slide boundaries (`L2-048`), preserves exact slot indices (`A` and `B`) when invoking `1Lightbox`, and opens `1Gallery` locally within `100 ms` (`L2-054`).

![Sequence diagram for cycling selected work and opening lightbox](diagrams/sequence-cycle-and-open-lightbox.png)

### Behaviour — media failure, empty manifest, and responsive reflow

When the static manifest is empty or a derivative image fails to decode, `SelectedWorkPage` preserves fixed aspect-ratio geometry (`CLS = 0`), exposes descriptive `alt` text, and maintains zero horizontal overflow across XS–XL viewports (`L2-048`, `L2-054`).

![Sequence diagram for media failure and responsive reflow on selected work](diagrams/sequence-media-failure-and-responsive-reflow.png)

## Public runtime

Build the supplied Magic Patterns screens as isolated, client-only static assets with local images and fonts. Navigation uses in-memory state. The rendered HTML snapshots also serve as phone and desktop mocks in both color schemes. No private service, analytics or browser persistence is required.
