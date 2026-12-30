# Curate collection and prepare gallery draft

## Overview

Within the photography collections and media management subsystem (`L1-009`), this feature provides the `/collection` curation view (`gRDtBKNMgRfmKukkgLgP8L`) where the owner reviews thumbnails in a collection, filters between `All` and `Picks`, switches across collection sets (`Northern light`, `In good company` as `set-1`, `After hours` as `set-2`, and `all-picked`), multi-selects frames, opens any frame in `/photograph`, and initiates local gallery draft preparation.

- **collection curation** — interactive filtering, picking, and multi-selection of frames inside a single private photography collection
- **gallery draft** — device-local website draft prepared for the photography site editor (`/page-editor`) referencing selected picks while keeping original masters private
- **set filter** — collection-scoped view selector switching among `Northern light`, `In good company` (`set-1`), `After hours` (`set-2`), and pick subsets (`tab-all`, `tab-picks`, `all-picked`)

Preparing a gallery draft creates a local reference for `photography.quinton.com` inside the Life OS workspace and directs the owner to `/page-editor` or `/rights` (`Review usage rights`). Public websites are exported static artifacts with no workspace backend; `prepare-a-gallery-draft` performs zero remote publishing and never exposes original masters.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/collection/`, `docs/mocks/dialogs/prepare-a-gallery-draft/`, `docs/mocks/notifications/collection-feedback/`), with no implemented application source code. All components, commands, entities, and ports below are proposed design types; the concrete UI framework, backend runtime, and local database engine remain `<TO SUPPLY>`.

- **`CollectionCurationPage`** — proposed frontend page component rendering `/collection` across `Std7` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`), `no-results`, `long`, `selected`, `tab-all`, `tab-picks`, `set-1`, `set-2`, and `all-picked`. It renders frame counts (`6 photographs · 3 picked · Private`), `Pick all` / `Clear picks` bulk toggles, thumbnail navigation into `/photograph`, `Ask Shutter` / `Review picks` (`/chat`), `Prepare package` (`/delivery`), `Prepare gallery`, and cross-domain navigation to `/photography`, `/rights`, `/studio`, `/clients`, and `/estimates`.
- **`PrepareGalleryDraftDialog`** — proposed decision modal (`prepare-a-gallery-draft`) supporting `default`, `busy`, and `failed` states (`invalid` is not applicable because the dialog holds zero editable inputs). It confirms the pick count (`3 selected photos · Photography website`), reminds the owner that originals stay private and rights require verification, supports `Escape` dismissal, and offers `Open page editor` (`/page-editor`) or `Review usage rights` (`/rights`).
- **`CollectionApiClient`** — proposed typed loopback client querying collection frames, persisting bulk pick toggles, and triggering local gallery draft creation.
- **`CollectionsController`** — proposed local API controller exposing `GET /api/photography/collections/{id}`, `PATCH /api/photography/collections/{id}/picks`, and `POST /api/photography/collections/{id}/gallery-draft`.
- **`GetCollectionFramesQuery`** — proposed query carrying `CollectionId`, `CollectionFilterMode` (`All`, `Picks`), and pagination parameters.
- **`UpdateCollectionPicksCommand`** — proposed command applying `Pick all`, `Clear picks`, or selected-frame pick updates.
- **`PrepareGalleryDraftCommand`** — proposed command carrying `CollectionId` and selected `AssetIds` for local site drafting.
- **`PrepareGalleryDraftHandler`** — proposed application handler loading `PhotoCollection`, validating that picks exist, creating a `GalleryDraftReference` via `SiteDraftHandoffPort` without modifying originals, and returning navigation targets (`/page-editor`, `/rights`).
- **`PhotoCollection`** — proposed domain aggregate tracking `CollectionId`, `Title`, `CollectionFrameItem` list, `TotalCount`, and `PickedCount`, computing accurate counts on every filter and pick change.
- **`CollectionFrameItem`** — proposed entity holding `AssetId`, `FileName`, `ThumbnailPath`, `IsPicked`, and `IsOriginalProtected`.
- **`CollectionFilterMode`** — proposed enumeration: `All`, `Picks`.
- **`GalleryDraftReference`** — proposed value object recording `DraftId`, `TargetSiteSlug` (`photography.quinton.com`), `CollectionId`, `SelectedAssetIds`, and `RequiresRightsReview` (`true`).
- **`CollectionRepository`** — proposed persistence gateway loading and updating collection frames and pick states.
- **`SiteDraftHandoffPort`** — proposed cross-domain port staging a device-local draft inside the website creation subsystem (`L1-012`) with zero remote upload.

**Failures, guards, and state transitions**

- **Zero-match filter (`no-results`)** — when switching to `Picks` on a collection with zero picks (for example `set-1` or `set-2`), `CollectionCurationPage` displays `no-results` with a filter-reset control returning to `All`.
- **Pick state transitions (`tab-all`, `tab-picks`, `all-picked`, `selected`)** — toggling `Pick all` transitions the collection to `all-picked` (`Clear picks` shown, `PickedCount == TotalCount`); selecting specific thumbnails activates the `selected` bar (`3 photographs selected`, `Prepare package` -> `/delivery`).
- **Decision dialog failure (`busy` / `failed`)** — while `PrepareGalleryDraftHandler` stages the local draft, `PrepareGalleryDraftDialog` enters `busy` to prevent duplicate drafts. If the local service fails (`failed`), no draft is partially committed and `Try again` retries safely; pressing `Escape` dismisses the dialog without side effects.
- **Offline, error, and forbidden states** — `offline` preserves read-only cached thumbnails with `Reconnect` and disables mutating pick or draft actions; `error` offers `Try again`; `[Proposed production policy]` `forbidden` returns HTTP `403` and hides collection frames.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-026` | `L1-009` | `/collection` (`gRDtBKNMgRfmKukkgLgP8L`) must curate collection frames across `All` and `Picks` tabs, support multi-selection and set filters (`set-1`, `set-2`, `all-picked`), and prepare gallery drafts. |

## Diagrams

### System context

The workspace owner curates private collections and prepares local gallery drafts inside the Life OS workspace; drafts remain strictly device-local until explicit static export, with no workspace backend on public websites.

![C4 system context for curating a collection and preparing a gallery draft](diagrams/c4-context.png)

### Containers

The Life OS Workspace App queries frames and invokes draft preparation through the loopback Local Workspace API, which updates pick states and local site drafts in the Local Workspace Store.

![C4 container view for curating a collection and preparing a gallery draft](diagrams/c4-container.png)

### Components

`CollectionsController` dispatches queries and commands to `CollectionQueryHandler` and `PrepareGalleryDraftHandler`, which coordinate `PhotoCollection`, `CollectionRepository`, and `SiteDraftHandoffPort`.

![C4 component view for curating a collection and preparing a gallery draft](diagrams/c4-component.png)

### Class structure

`PhotoCollection` owns `CollectionFrameItem` entries, tracks pick counts across `CollectionFilterMode`, and produces `GalleryDraftReference` objects through `PrepareGalleryDraftHandler` and `SiteDraftHandoffPort`.

![Class diagram for curating a collection and preparing a gallery draft](diagrams/class-structure.png)

### Behaviour — curate frames, switch sets and picks, and open single frame

The owner switches across `All`, `Picks`, `set-1`, `set-2`, and `all-picked` views with accurate thumbnail counts, recovers from `no-results`, multi-selects frames (`selected`), or clicks any thumbnail to open `/photograph` on that exact frame.

![Sequence diagram for curating frames, filtering sets, and opening a photograph](diagrams/sequence-curate-and-filter-collection.png)

### Behaviour — prepare a local gallery draft

Activating `Prepare gallery` opens the `Escape`-dismissible `prepare-a-gallery-draft` decision dialog, stages a local draft via `SiteDraftHandoffPort` while keeping originals private, and routes to `/page-editor` or `/rights`, offering `Try again` on local service failure.

![Sequence diagram for preparing a local gallery draft](diagrams/sequence-prepare-gallery-draft.png)

## Local photographic records

The browser file picker supplies owner-selected bytes to loopback. Validate type and image dimensions, preserve a checksummed master in SQLite and generate metadata-free JPEG derivatives. Use a separate frame ID for every record and preserve collection membership. Store gallery drafts as ordered frame IDs.
