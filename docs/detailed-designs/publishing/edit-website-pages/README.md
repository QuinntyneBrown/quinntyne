# Edit website pages

## Overview

Quinntyne Life OS edits static website copy and curated public imagery as device-local drafts before previewing or building a release. This feature covers the `/page-editor` route (`gbPX1mdLsDpGYm2mmAUKzd`) in the Publishing subsystem (`L1-012`). The feature switches between local sites (`photography.quinton.com` and `www.quinton.com`), switches page tabs (`Selected work`, `Collections`, `Gallery`, `About`, `Inquiry` on the portfolio site, and corresponding pages on the personal site), edits public title, introduction, and search description, selects approved web-copy photographs while keeping photographic originals excluded, and persists drafts strictly on the local device.

Local domain terms used in this document carry the following meanings:

- **page draft** — editable local record holding `Public title`, `Introduction`, `Search description`, and ordered `PublicImageSelection` references for one site page
- **web copy** — derived public-safe image asset selectable for static website inclusion while original master files remain excluded
- **page save state** — editor transition sequence (`LocalDraft`, `Validating`, `Saving`, `SavedLocally`, `Invalid`, or `SaveFailed`) controlling form feedback

Saving a page draft updates only the local workspace store and emits `draft-saved-on-this-device` with zero remote upload. Generated pages remain strictly static HTML with zero workspace backend API endpoints.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, command, handler, repository, and domain model below is a proposed design type rather than implemented source code. Local storage technology remains `<TO SUPPLY>`.

### Frontend proposed types

- **`PageEditorPage`** — proposed page component for `/page-editor`. It renders the site context (`photography.quinton.com` or `www.quinton.com`), page tabs (`page-selected-work`, `page-collections`, `page-gallery`, `page-about`, `page-inquiry`), form controls (`Public title`, `Introduction`, `Search description`), the `Public images` curation strip (`selected` state with `Originals excluded` badge and usage-rights check reminder), `Save draft`, and navigation links to `/preview` (`Preview site`), `/sites` (`All sites`), and `/photography` (`Library`). It implements `Std7` resilience states plus `invalid`, `submitting`, `success`, `read-only`, `selected`, and `www-quinton-com`.
- **`PublicImageSelector`** — proposed child component allowing the owner to toggle approved web copies on or off for the active page while preventing direct selection of raw photographic originals.
- **`PageEditorApiClient`** — proposed typed loopback HTTP client calling `GET /api/sites/{siteId}/pages/{pageKey}` and `PUT /api/sites/{siteId}/pages/{pageKey}`.

### Backend proposed types

- **`SitePagesController`** — proposed loopback controller exposing `GET /api/sites/{siteId}/pages/{pageKey}` and `PUT /api/sites/{siteId}/pages/{pageKey}`. It verifies owner write permission (returning `403` when `read-only` or `forbidden`) and performs zero external network uploads.
- **`GetWebsitePageDraftQuery` and `GetWebsitePageDraftQueryHandler`** — proposed query pair loading the active page copy and eligible derived web-copy image descriptors for the selected site and page tab.
- **`SaveWebsitePageDraftCommand` and `SaveWebsitePageDraftCommandHandler`** — proposed command pair validating required `Public title` (rejecting blank values with `Enter a value for public title.`), verifying every referenced image is a web copy rather than an original master file, updating `WebsitePageDraft`, and saving strictly on the local device.
- **`WebsitePageDraft`** — proposed domain entity holding `SiteId`, `PageKey` (`WebsitePageKey`), `PublicTitle`, `Introduction`, `SearchDescription`, `SelectedImageIds` (`List<Guid>`), `Status` (`PageDraftStatus`), and `UpdatedAtUtc`. Its method `ApplyEdits(...)` enforces nonblank `PublicTitle` and web-copy-only image references.
- **`PublicImageAssetRef`** — proposed value object holding `AssetId`, `WebCopyPath`, `AltText`, `IsOriginalMaster` (always `false`), and `HasActivePublicRights`.
- **`PageDraftStatus`** — proposed enumeration of `LocalDraft`, `SavedLocally`.
- **`IWebsitePageRepository`** — proposed repository contract backed by `LocalWorkspaceStore` and read-only media metadata index.

### Resilience and policy behavior

- On `invalid` (blank `Public title`), `PageEditorPage` blocks saving with `Enter a value for public title.` linked to the field and retains all other edited copy and image selections.
- On `submitting`, `PageEditorPage` disables `Save draft` to prevent duplicate saves; on `success`, it emits `draft-saved-on-this-device`.
- On `read-only`, `PageEditorPage` displays the owner-only banner and disables all text inputs, image selection toggles, and `Save draft`; `SitePagesController` rejects direct PUT requests with `403`.
- On `offline`, `PageEditorPage` displays `Offline · Saved copy`, allows reading cached draft copy, and disables saving.
- `[Proposed production policy]` `SaveWebsitePageDraftCommandHandler` shall flag any curated image lacking an active public usage permission record in `/rights` so `/release` can hard-block unverified assets prior to static build.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-012`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-036` | `L1-012` | `/page-editor` (`gbPX1mdLsDpGYm2mmAUKzd`) must edit website pages (`Selected work`, `Collections`, `Gallery`, `About`, `Inquiry`) for `photography.quinton.com` or `www.quinton.com`, curate public web copies, and save drafts strictly on this device. |

## Diagrams

### System context

The workspace owner edits local page drafts and selects derived public web copies inside Quinntyne Life OS with zero remote upload and zero workspace backend on public sites.

![C4 system context for editing website pages](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` sends page edits over loopback to `Local Workspace API`, which reads media web-copy metadata and stores local drafts in `Local Workspace Store`.

![C4 container view for editing website pages](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `SitePagesController` routes page loads and draft saves to handlers that enforce `Public title` validation and web-copy-only curation on `WebsitePageDraft`.

![C4 component view for editing website pages](diagrams/c4-component.png)

### Class structure

`WebsitePageDraft` holds `PageDraftStatus` and references `PublicImageAssetRef` web copies while `SaveWebsitePageDraftCommandHandler` persists validated edits through `IWebsitePageRepository`.

![Class diagram for editing website pages](diagrams/class-structure.png)

### Behaviour — switch site or page tab, curate web copies, and save local draft

`PageEditorPage` loads copy and web-copy selections per site and page tab, reminds the owner to check usage rights with originals excluded, validates edits, saves locally, and emits `draft-saved-on-this-device`.

![Sequence diagram for editing and saving a local website page draft](diagrams/sequence-edit-and-save-page-draft.png)

### Behaviour — block blank public title, read-only edits, and failed saves

Blank `Public title` triggers `invalid` (`Enter a value for public title.`), `read-only` disables editing and returns `403` on direct writes, and local write failures preserve unsaved form changes.

![Sequence diagram for validation, read-only, and failure guards in page editor](diagrams/sequence-validation-and-readonly-guards.png)

## Local publishing runtime (038–043)

Store template pages and revisions in SQLite. Use a sandboxed preview. Require owner checks, enforce public permission for every frame, and render escaped HTML and metadata-free JPEGs to a reproducible ZIP with fixed entry timestamps. Store the archive and draft snapshot together. Recheck permissions on download. Restore only local draft content after confirmation.
