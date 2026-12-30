# Browse local websites

## Overview

Quinntyne Life OS prepares and exports independent static public websites from local workspace drafts without deploying a workspace backend to public hosting. This feature covers the `/sites` route (`w45rQPrv2KGsfU9BimJKy2`) in the Publishing subsystem (`L1-012`). The feature lists configured local website drafts (`www.quinton.com` and `photography.quinton.com`), surfaces each site's draft or local-build state, and routes the owner to page editing (`/page-editor`), site creation (`/new-site`), and build history (`/history`).

Local domain terms used in this document carry the following meanings:

- **local website draft** — device-local configuration and editable page set representing one static public site identified by hostname
- **static website** — standalone bundle of HTML, CSS, and approved public assets deployed with zero workspace backend, zero local API, and zero private workspace data
- **site lifecycle state** — indicator tracking whether a site holds an unbuilt `Draft` or at least one completed `BuiltLocally` release

Each listed site operates independently so edits and static exports for `photography.quinton.com` remain isolated from `www.quinton.com`. The `/sites` directory performs read-only queries against the local workspace store and initiates zero network requests to external DNS, hosting, or CDN providers.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, query handler, repository, and domain model below is a proposed design type rather than implemented code. Storage engine selection remains `<TO SUPPLY>`.

### Frontend proposed types

- **`SitesPage`** — proposed page component for `/sites`. It renders site cards showing site title, hostname (`www.quinton.com`, `photography.quinton.com`), lifecycle badge (`Draft` or `BuiltLocally`), and navigation controls: `Edit pages` (routing to `/page-editor`), `Releases` (routing to `/history`), and `New site` (routing to `/new-site`). It displays the local-only isolation notice confirming only approved public content enters a release while the workspace stays on the owner's computer. It implements all `Std8` resilience states (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`, `partial`) plus `long` list scrolling or virtualization.
- **`SitesApiClient`** — proposed typed loopback HTTP client calling `/api/sites` and `/api/sites/{siteId}/details`.

### Backend proposed types

- **`SitesController`** — proposed loopback controller exposing `GET /api/sites` and `GET /api/sites/{siteId}/details`. It enforces owner access rules (`403` in `forbidden` state) and serves only local workspace metadata; no public site ever calls `SitesController`.
- **`ListLocalSitesQuery` and `ListLocalSitesQueryHandler`** — proposed query pair loading all local `WebsiteDraft` summaries ordered by site configuration. When zero sites exist, the handler returns an empty list so `SitesPage` renders `empty` with a `New site` recovery call to action.
- **`GetSiteStatusDetailsQuery` and `GetSiteStatusDetailsQueryHandler`** — proposed query pair retrieving per-site secondary status metadata (latest release count and pending draft changes) independently of the core site directory so a secondary worker timeout degrades only the affected detail block (`partial` state with inline `Retry`).
- **`WebsiteDraftSummary`** — proposed read model holding `SiteId`, `DisplayName`, `Hostname`, `Template` (`SiteTemplateKind`), `LifecycleState` (`SiteLifecycleState`), and `LatestReleaseCode`.
- **`SiteLifecycleState`** — proposed enumeration of `Draft` and `BuiltLocally`.
- **`SiteTemplateKind`** — proposed enumeration of `Portfolio`, `Catalog`, and `Personal`.
- **`IWebsiteRepository`** — proposed repository contract backed by `LocalWorkspaceStore`.

### Resilience and policy behavior

- On `empty`, `SitesPage` renders an empty directory state with a direct `New site` action routing to `/new-site`.
- On `partial`, healthy site cards remain accessible with working `Edit pages` and `Releases` links while the degraded details panel shows `Sites details unavailable` and an inline `Retry` button.
- On `offline`, `SitesPage` renders the `Offline · Saved copy` banner, preserves read-only inspection of cached site cards, disables creation actions, and provides `Reconnect`.
- On `error`, `SitesPage` confirms saved drafts remain on the local device and provides `Try again`.
- On `forbidden`, `SitesController` returns `403` with zero site metadata and `SitesPage` renders `Access required` with `View settings`.
- `[Proposed production policy]` Public static outputs exported from listed sites shall contain zero workspace API URLs, private identifiers, or authentication endpoints.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-012`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-034` | `L1-012` | `/sites` (`w45rQPrv2KGsfU9BimJKy2`) must list local website drafts (`photography.quinton.com`, `www.quinton.com`) and route to page editing, site creation, and build history. |

## Diagrams

### System context

The workspace owner browses local website drafts inside Quinntyne Life OS; static public websites remain completely separate artifacts with no workspace backend.

![C4 system context for browsing local websites](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` reads local website summaries from `Local Workspace API` over loopback, backed by `Local Workspace Store`.

![C4 container view for browsing local websites](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `SitesController` separates primary site listing (`ListLocalSitesQueryHandler`) from secondary detail enrichment (`GetSiteStatusDetailsQueryHandler`) to isolate partial failures.

![C4 component view for browsing local websites](diagrams/c4-component.png)

### Class structure

`ListLocalSitesQueryHandler` and `GetSiteStatusDetailsQueryHandler` read `WebsiteDraftSummary` and `SiteStatusDetails` models through `IWebsiteRepository`, typed by `SiteLifecycleState` and `SiteTemplateKind`.

![Class diagram for browsing local websites](diagrams/class-structure.png)

### Behaviour — browse local sites and route to workflows

`SitesPage` loads local site cards, renders `empty` with a `New site` call to action when zero sites exist, and routes `Edit pages`, `New site`, and `Releases` to `/page-editor`, `/new-site`, and `/history`.

![Sequence diagram for browsing local websites and routing](diagrams/sequence-browse-sites.png)

### Behaviour — isolate partial detail failures and degraded states

When secondary site details fail (`partial`), `SitesPage` keeps available site cards operational and offers inline `Retry`, while also handling `offline` and `forbidden` states cleanly.

![Sequence diagram for recovering from partial failure and degraded states on sites](diagrams/sequence-recover-partial-or-offline.png)

## Local publishing runtime (038–043)

Store template pages and revisions in SQLite. Use a sandboxed preview. Require owner checks, enforce public permission for every frame, and render escaped HTML and metadata-free JPEGs to a reproducible ZIP with fixed entry timestamps. Store the archive and draft snapshot together. Recheck permissions on download. Restore only local draft content after confirmation.
