# Enforce UI and asset performance budgets

## Overview

Quinntyne Life OS spans two isolated runtime surfaces: the local-first Life OS workspace (`39` app routes) running on the owner's device, and two static public websites (`7` personal screens `0Home`..`0Contact` and `6` photography portfolio screens `1SelectedWork`..`1Inquiry`) served from a static host with zero workspace backend dependency.

Key terms used in this slice:

- **UI transition budget** — maximum elapsed duration (`<= 100 ms`) permitted for a local route switch, tab change, dialog open, or modal/lightbox switch to settle without blocking network calls
- **layout-stable frame** — rendered image container declaring explicit width, height, or aspect-ratio geometry so frame selection and zoom changes produce zero cumulative layout shift (`CLS = 0`)

This feature sits in the performance, reliability, and observability subsystem (`L1-019`) and fulfills `L2-069`. In the approved baseline, local navigation, tab switches, dialog openings (`search-workspace`), and gallery/lightbox frame switches settle within `<= 100 ms` locally even when the network is disconnected, while image galleries (`0Photography`, `1SelectedWork`, `1Gallery`, `1Lightbox`, `/photography`, `/collection`) declare explicit dimensions and reset zoom on every frame selection.

The proposed production policy in `L2-069` adds two measurable budgets for review: local `search-workspace` and filtered list queries (`/issues`, `/repositories`, `/life-records`, `/activity`) respond in `<= 150 ms` (p95) and `<= 300 ms` (p99) up to `10,000` records, and static builds of the personal site and photography portfolio meet `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.05` (`CLS = 0` on gallery/lightbox/zoom switches), and `<= 150 KB` gzipped initial critical JS plus CSS under simulated 4G mid-tier mobile throttling.

## Description

The slice separates local workspace UI and indexed query paths from the static-only public website bundle pipeline so public sites never call a workspace backend.

**Implemented prototype artifacts**

- **`docs/mocks/assets/mock.js`** — client-side script providing instant local DOM filtering inside `search-workspace`, keyboard shortcut handling (`Ctrl/Cmd+K`, `Escape`, `T`, and `/photograph` arrow/`P` navigation), and theme propagation without network calls.
- **`docs/mocks/assets/ui.css` and `docs/mocks/assets/tokens.css`** — shared static stylesheets defining layout containers and design tokens for all `39` app routes.
- **`docs/mocks/pages/{photography,collection,issues,repositories,life-records,activity}/default.html` and `docs/mocks/dialogs/search-workspace/*.html`** — static HTML views establishing baseline screen markup and `search-workspace` states (`default`, `busy`, `invalid`, `no-results`, `scroll`).

**Proposed production types and components**

- **`WorkspaceRouterShell`** — frontend router and tab host in the local Life OS workspace app. It keeps shell chrome resident in memory and settles route transitions, tab switches, and dialog openings in `<= 100 ms` (p95) with zero blocking network calls, including when disconnected.
- **`GalleryFrameController` and `ZoomStateModel`** — shared layout and interaction model applied to workspace galleries (`/photography`, `/collection`) and packaged independently into the static public bundle (`0Photography`, `1SelectedWork`, `1Gallery`, `1Lightbox`). `AspectRatioLayoutBox` reserves exact width and height (`width` / `height` HTML attributes and CSS `aspect-ratio`) so image decode and slide switches record `CLS = 0`. `ZoomStateModel` tracks `ZoomState` (`Unzoomed`, `Zoomed`) and enforces `ResetOnSlideChange()` on every frame or thumbnail selection.
- **`WorkspaceSearchApiClient` and `SearchController`** — loopback client and API controller handling `GET /api/search` (`search-workspace`) and filtered list endpoints for `/issues`, `/repositories`, `/life-records`, and `/activity`.
- **`IndexedQueryHandler` and `IndexedWorkspaceStore`** — `[Proposed production policy]` query handler and local embedded index (`FTS5` full-text index plus composite B-tree filter indexes; concrete engine binding `<TO SUPPLY>`). They serve filtered list queries and global search across up to `10,000` records within `<= 150 ms` (p95) and `<= 300 ms` (p99).
- **`QueryLatencyBudgetMonitor`** — `[Proposed production policy]` latency tracker classifying each query into `LatencyBudgetStatus` (`WithinP95`, `WithinP99`, `ExceededP99`) and emitting a local diagnostic warning when execution exceeds `300 ms` without blocking UI navigation.
- **`StaticAssetBudgetEnforcer` and `WebVitalsBudgetSpec`** — `[Proposed production policy]` build-time verifier executed inside the local static site builder (`/release`) before exporting static HTML, CSS, JS, and sized derivatives. It computes gzipped critical JS plus CSS size (`<= 150 KB`), verifies explicit image dimensions on every gallery `<img>` tag, and transitions build validation to `AssetBudgetVerdict` (`Passed`, `PayloadLimitExceeded`, `MissingImageDimensions`).
- **`PublicStaticLightboxController`** — client-only script bundled into the static photography portfolio (`1SelectedWork`, `1Gallery`, `1Lightbox`) and personal showcase (`0Photography`). It operates strictly in the visitor browser against static assets from the static host with zero workspace backend calls.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-069` | `L1-019` | Local route transitions, tab switches, dialog opens, and modal/lightbox switches across all 53 screens must complete within `<= 100ms` locally without blocking network calls required for the UI shell. Image galleries (`0Photography`, `1SelectedWork`, `1Gallery`, `1Lightbox`, `/photography`, `/collection`) must define explicit aspect ratios/dimensions to prevent layout shift and must reset zoom state on every frame selection. **`[Proposed production policy]`** Production builds must additionally satisfy measurable query and public delivery budgets: - Local workspace global search (`search-workspace`) and filtered list queries (`/issues`, `/repositories`, `/life-records`, `/activity`) must respond in `<= 150ms` (p95) and `<= 300ms` (p99) across up to `10,000` records. - Public static sites (`0Home`..`0Contact`, `1SelectedWork`..`1Inquiry`) under simulated 4G mid-tier mobile throttling must meet `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.05` (`CLS = 0` during gallery/lightbox/zoom switches), and initial critical JS + CSS transfer `<= 150 KB` gzipped. |

## Diagrams

### System context

The workspace owner interacts locally with Quinntyne Life OS for sub-100 ms navigation and indexed queries, while public visitors browse the personal website and photography portfolio strictly through a static host or CDN with no runtime link to the workspace backend.

![C4 system context for enforcing UI and asset performance budgets](diagrams/c4-context.png)

### Containers

Two separate system boundaries enforce runtime isolation: the local Life OS workspace contains the SPA, loopback API, and indexed local database, while the public static properties consist solely of pre-built static HTML, CSS, JS, and sized images served by a static web host.

![C4 container view for enforcing UI and asset performance budgets](diagrams/c4-container.png)

### Components

Inside the local workspace runtime, `WorkspaceRouterShell`, `SearchController`, `IndexedQueryHandler`, and `StaticAssetBudgetEnforcer` enforce transition, query, and build-time asset budgets, while `PublicStaticLightboxController` runs purely client-side inside the exported static site bundle.

![C4 component view for enforcing UI and asset performance budgets](diagrams/c4-component.png)

### Class structure

`GalleryFrameController` owns `ZoomStateModel` and `AspectRatioLayoutBox` to guarantee zero layout shift and zoom reset, `IndexedQueryHandler` executes `WorkspaceSearchQuery` against `IndexedWorkspaceStore`, and `StaticAssetBudgetEnforcer` validates bundles against `WebVitalsBudgetSpec`.

![Class diagram for enforcing UI and asset performance budgets](diagrams/class-structure.png)

### Behaviour — local UI transition and indexed workspace query

Switching between any of the `39` app routes or opening `search-workspace` settles within `<= 100 ms` with zero blocking network calls, and executing a filtered query or search over `10,000` records responds within `<= 150 ms` (p95) and `<= 300 ms` (p99) (`L2-069`).

![Sequence diagram for local UI transition and indexed workspace query](diagrams/sequence-local-transition-and-indexed-query.png)

### Behaviour — public static gallery and lightbox rendering

A visitor loads the static photography portfolio (`1Gallery`, `1Lightbox`) from the static host within the `<= 150 KB` critical asset budget (`LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.05`) with zero workspace backend requests; switching frames resets zoom from `Zoomed` to `Unzoomed` with `CLS = 0` (`L2-069`).

![Sequence diagram for public static gallery and lightbox rendering](diagrams/sequence-public-gallery-lightbox-rendering.png)

### Behaviour — asset budget rejection and slow query fallback

When a static build exceeds `150 KB` gzipped critical JS plus CSS or omits explicit image dimensions, `StaticAssetBudgetEnforcer` rejects the release artifact before export; at runtime, a local query exceeding `300 ms` records a latency breach without stalling shell navigation (`L2-069`).

![Sequence diagram for asset budget rejection and slow query fallback](diagrams/sequence-budget-breach-and-query-timeout.png)


## Local implementation

Use same-document sidebar transitions, paged results and prebuilt public image variants. Measure the offline shell separately from fresh data loads. See [verification results](../../../verification.md).
