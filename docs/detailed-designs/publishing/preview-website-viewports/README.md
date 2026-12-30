# Preview website viewports

## Overview

Before building a local static release, the owner inspects how local website drafts render across desktop and mobile screen widths. This feature covers the `/preview` route (`r7CurnT63wAKBuRuJ6z5P7`) in the Publishing subsystem (`L1-012`). The feature renders all five site pages (`Selected work`, `Collections`, `Gallery`, `About`, `Inquiry`) inside isolated `Desktop` and `Mobile` viewport frames while preserving the active page tab across viewport toggles, and routes cleanly back to `/page-editor` or forward to `/release`.

Local domain terms used in this document carry the following meanings:

- **preview frame** — isolated local static rendering container displaying compiled draft HTML and public web-copy assets at a chosen viewport width
- **viewport mode** — selectable frame preset (`Desktop` or `Mobile`) adjusting preview width without resetting the active page selection
- **static preview bundle** — in-memory or ephemeral local HTML and CSS render containing zero workspace backend endpoints, zero private notes, and zero local API credentials

Public pages shown inside the preview frame operate purely as static HTML and assets with no workspace backend. Previewing performs zero remote uploads and modifies zero persisted drafts.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, query handler, renderer, and domain model below is a proposed design type rather than implemented source code. Exact template engine selection for local static rendering remains `<TO SUPPLY>`.

### Frontend proposed types

- **`PreviewPage`** — proposed page component for `/preview`. It renders the site header, navigation actions (`Back to editor` routing to `/page-editor`, `Review release` routing to `/release`), viewport toggle tabs (`Desktop` [`tab-desktop`] and `Mobile` [`tab-mobile`]), page selector tabs (`page-selected-work`, `page-collections`, `page-gallery`, `page-about`, `page-inquiry`), and the sandboxed `ViewportPreviewFrame`. Toggling `Desktop` and `Mobile` updates frame width immediately while holding `activePageKey` constant. It implements all `Std7` resilience states (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`ViewportPreviewFrame`** — proposed sandboxed iframe or isolated preview host displaying static HTML rendered for the active page with zero access to the workspace API, session storage, or private workspace routes.
- **`PreviewApiClient`** — proposed typed loopback HTTP client calling `GET /api/sites/{siteId}/preview/{pageKey}`.

### Backend proposed types

- **`SitePreviewController`** — proposed loopback controller exposing `GET /api/sites/{siteId}/preview/{pageKey}`. It enforces owner access rules (`403` for `forbidden` state) and returns rendered static HTML plus public web-copy asset references with zero workspace API injection.
- **`RenderSitePagePreviewQuery` and `RenderSitePagePreviewQueryHandler`** — proposed query pair loading the saved `WebsitePageDraft` and invoking `StaticPreviewRenderer` to produce a `RenderedPreviewPage`.
- **`StaticPreviewRenderer`** — proposed domain service compiling static HTML and CSS from the local draft copy and derived web copies, strictly omitting private notes, EXIF/GPS metadata, original raw masters, and workspace API scripts.
- **`RenderedPreviewPage`** — proposed value object holding `SiteId`, `Hostname`, `PageKey` (`PreviewPageKey`), `HtmlDocument`, `IncludedAssetUrls`, and `RenderedAtUtc`.
- **`PreviewViewport`** — proposed enumeration of `Desktop` and `Mobile`.
- **`PreviewPageKey`** — proposed enumeration of `SelectedWork`, `Collections`, `Gallery`, `About`, and `Inquiry`.
- **`IWebsitePageRepository`** — proposed read-only persistence contract loading local drafts from `LocalWorkspaceStore`.

### Resilience and policy behavior

- On `empty` (a site has zero saved pages to preview), `PreviewPage` renders an empty state directing the owner to `Back to editor` (`/page-editor`).
- On `error`, `PreviewPage` confirms saved drafts remain on the local device and provides `Try again`.
- On `offline`, `PreviewPage` displays `Offline · Saved copy`, renders locally cached static preview pages, and provides `Reconnect`.
- On `forbidden`, `SitePreviewController` returns `403` with zero HTML payload and `PreviewPage` renders `Access required` with `View settings`.
- `[Proposed production policy]` Preview HTML responses shall apply restrictive Content-Security-Policy and sandbox attributes so previewed static pages cannot reach loopback workspace APIs.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-012`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-037` | `L1-012` | `/preview` (`r7CurnT63wAKBuRuJ6z5P7`) must preview all 5 site pages (`Selected work`, `Collections`, `Gallery`, `About`, `Inquiry`) in `Desktop` and `Mobile` viewport frames prior to release review. |

## Diagrams

### System context

The workspace owner inspects rendered static website drafts inside Quinntyne Life OS before proceeding to release review, with zero public hosting deployment or workspace backend exposed to the previewed site.

![C4 system context for previewing website viewports](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` renders static preview pages inside an isolated frame using static HTML produced by `Local Workspace API` from drafts in `Local Workspace Store`.

![C4 container view for previewing website viewports](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `SitePreviewController` dispatches `RenderSitePagePreviewQuery` to `RenderSitePagePreviewQueryHandler`, which compiles static HTML via `StaticPreviewRenderer` with zero workspace API injection.

![C4 component view for previewing website viewports](diagrams/c4-component.png)

### Class structure

`RenderSitePagePreviewQueryHandler` uses `IWebsitePageRepository` and `StaticPreviewRenderer` to produce `RenderedPreviewPage`, typed by `PreviewPageKey` and displayed under `PreviewViewport`.

![Class diagram for previewing website viewports](diagrams/class-structure.png)

### Behaviour — switch viewports and pages while preserving active tab

`PreviewPage` loads the static preview HTML into `ViewportPreviewFrame`, toggles `Desktop` and `Mobile` widths locally while preserving the active page tab, and routes to `/page-editor` or `/release`.

![Sequence diagram for switching viewports and site pages in preview](diagrams/sequence-switch-viewport-and-pages.png)

### Behaviour — handle empty, error, offline, and forbidden preview states

`PreviewPage` handles missing drafts (`empty`), local renderer failures (`error` with `Try again`), cached local reads (`offline`), and unauthorized access (`forbidden` returning `403`).

![Sequence diagram for handling degraded states in website preview](diagrams/sequence-handle-preview-degraded-states.png)

## Local publishing runtime (038–043)

Store template pages and revisions in SQLite. Use a sandboxed preview. Require owner checks, enforce public permission for every frame, and render escaped HTML and metadata-free JPEGs to a reproducible ZIP with fixed entry timestamps. Store the archive and draft snapshot together. Recheck permissions on download. Restore only local draft content after confirmation.
