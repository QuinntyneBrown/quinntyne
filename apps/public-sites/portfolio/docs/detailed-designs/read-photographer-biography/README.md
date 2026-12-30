# Read photographer biography

## Overview

The portfolio biography screen (`1About`, Magic Patterns design `h4TRcp6wwoWg5vNibS1813`, screen ID `rADG892UwcW13GL8iLnVFz`) presents Quinntyne's photography biography and provides a direct keyboard-focusable link into the inquiry builder (`1Inquiry`).

Key terms used in this slice:

- **photographer biography screen** — static editorial page on `1About` presenting practice background, availability notes, and direct handoff to `1Inquiry`
- **constrained reading measure** — bounded line width (`60–75ch`) preserving legibility across desktop and mobile viewports without horizontal overflow

Visitors navigate to `1About` to learn about the photographer's practice, style, and availability, then transition locally to `1Inquiry` within `100 ms` without blocking network calls. Prose stays constrained to a readable line measure (`60–75ch`) and reflows cleanly across extra small (`< 576 px`) through extra large (`>= 1200 px`) viewports in both light and dark themes.

This feature resides in the `photography-portfolio` subsystem (`L1-014`). Static biography content is baked into the prebuilt public site bundle and served read-only from a static file host, with zero Life OS workspace backend, zero runtime APIs, and zero visitor tracking or browser storage.

## Description

No production frontend code exists in the repository yet. The design distinguishes implemented mock assets from proposed runtime types.

**Implemented repository assets (current baseline):**
- `docs/mocks/pages/preview/page-about.html` — static workspace preview frame showing the `About` tab, display heading (`DM Serif Display`), and preview frame chrome inside the local workspace.
- `docs/mocks/pages/page-editor/page-about.html` and `docs/mocks/pages/release/default.html` — workspace editing and release manifest views confirming `About` compiles to static HTML with private workspace records excluded.
- `docs/mocks/assets/tokens.css` and `docs/mocks/assets/ui.css` — semantic light/dark colour tokens, `--layout-measure: 65ch` prose width token, skip-link rules, and focus-visible outlines.

**Proposed runtime types (not yet implemented in code):**
- **`AboutPage`** *(proposed)* — static page controller for `1About`. It mounts `Skip to content`, renders the photographer biography headline and paragraphs in the constrained reading column, exposes the portrait image (if present) with descriptive `alt` text and fixed aspect ratio, and renders the keyboard-focusable `Inquiry` link.
- **`BiographyContentLoader`** *(proposed)* — static content reader loading `about.json` (or static HTML payload) from the prebuilt static bundle, validating non-empty biography copy, and tracking `BiographyViewState`.
- **`PhotographerBiography`** *(proposed)* — immutable value object holding `heading`, `paragraphs`, `locationNote`, `portraitSrc`, `portraitAltText`, `portraitAspectRatio`, and `inquiryLinkLabel`.
- **`BiographyViewState`** *(proposed)* — enumeration of screen states: `LoadingContent`, `Rendered`, and `ContentUnavailable`.
- **`PortfolioNavigationService`** *(proposed)* — client-side router transitioning locally from `1About` to `1Inquiry` within `100 ms` without issuing network calls.

**Domain state transitions and failure handling:**
- Loading transitions `LoadingContent -> Rendered` when static biography data loads with non-empty copy, or `LoadingContent -> ContentUnavailable` if static copy is missing or malformed (rendering a static fallback notice while preserving the working keyboard-focusable link to `1Inquiry`).
- Activating the `Inquiry` link in `Rendered` or `ContentUnavailable` invokes `PortfolioNavigationService.OpenInquiry()`, rendering `1Inquiry` within `100 ms` locally.
- Theme toggles (`Light` <-> `Dark`) resolve shared WCAG AA colour tokens (`>= 4.5:1` for normal text; `>= 3.0:1` for large text and UI controls) without altering DOM geometry or triggering layout shift.
- Under `L2-054`, responsive XS–XL layout, keyboard accessibility, and WCAG AA contrast apply across the portfolio, while programmatic form error binding (`aria-invalid` / `aria-describedby` on `1Inquiry`) and `prefers-reduced-motion: reduce` (`<= 10 ms`) remain `[Proposed production policy]` safeguards for review.
- Final published biography prose text and static hosting provider remain `<TO SUPPLY>`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-052` | `L1-014` | The portfolio about screen (`1About`) must present the photographer's biography and a direct link to the inquiry screen (`1Inquiry`). |
| `L2-054` | `L1-014` | All six photography portfolio screens must maintain responsive layouts across XS–XL viewports, complete keyboard and screen-reader accessibility, WCAG AA light/dark contrast, and smooth non-shifting media transitions. |

## Diagrams

### System context

A visitor reads the photographer's biography on the static Photography Portfolio site served read-only over HTTPS from a static file host, with zero Life OS workspace backend.

![C4 system context for reading photographer biography](diagrams/c4-context.png)

### Containers

The browser renders `1About` from the prebuilt static bundle and navigates locally to `1Inquiry`; no workspace backend or dynamic server endpoint exists.

![C4 container view for reading photographer biography](diagrams/c4-container.png)

### Components

Inside the static portfolio web app, `AboutPage` reads biography data via `BiographyContentLoader` and routes `Inquiry` link activations through `PortfolioNavigationService`.

![C4 component view for reading photographer biography](diagrams/c4-component.png)

### Class structure

`AboutPage` uses `BiographyContentLoader` and `PortfolioNavigationService`, while `BiographyContentLoader` produces `PhotographerBiography` and manages `BiographyViewState`.

![Class diagram for reading photographer biography](diagrams/class-structure.png)

### Behaviour — render biography and navigate to inquiry

`AboutPage` renders the photographer biography and keyboard-focusable `Inquiry` link (`L2-052`), maintains readable XS–XL layout and WCAG AA contrast (`L2-054`), and opens `1Inquiry` within `100 ms` locally.

![Sequence diagram for reading biography and opening inquiry](diagrams/sequence-read-bio-and-open-inquiry.png)

### Behaviour — missing static content fallback and theme switch

If static biography content fails to load, `AboutPage` enters `ContentUnavailable` while preserving the `1Inquiry` link; theme switching updates semantic light/dark tokens with WCAG AA contrast and zero horizontal overflow (`L2-052`, `L2-054`).

![Sequence diagram for missing biography content and theme switching](diagrams/sequence-missing-copy-and-theme-switch.png)

## Public runtime

Build the supplied Magic Patterns screens as isolated, client-only static assets with local images and fonts. Navigation uses in-memory state. The rendered HTML snapshots also serve as phone and desktop mocks in both color schemes. No private service, analytics or browser persistence is required.
