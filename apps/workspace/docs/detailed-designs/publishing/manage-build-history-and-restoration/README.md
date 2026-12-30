# Manage build history and restoration

## Overview

After local static builds exist for a website, the owner inspects past builds, prepares independent local static folder exports, or rolls the editable workspace draft back to an earlier build snapshot. This feature covers the `/history` route (`vPZUBM359MsCK9ngRaQTLL`) in the Publishing subsystem (`L1-012`). The feature lists local builds per site (`photography.quinton.com` and `www.quinton.com`), exports static folders locally without remote upload while keeping private release manifests solely on the local computer, gates draft restoration behind an explicit two-step confirmation dialog, and routes `New build` to `/release` and `All sites` to `/sites`.

Local domain terms used in this document carry the following meanings:

- **build history entry** — immutable record of one local static build identifying site hostname, release code, page count, timestamp, and local output location
- **static folder export** — local filesystem bundle containing only static HTML, stylesheets, and public assets, excluding the private release manifest and any workspace backend
- **draft restoration** — confirmation-gated action replacing the workspace's editable local page drafts with the content snapshot of a chosen historical build without modifying any already exported public copy

Draft restoration follows a strict two-step state transition: `Selected` moves to `AwaitingConfirmation` inside `restore-an-earlier-draft`, and only explicit confirmation in the `confirm` step transitions the workspace to `Restored` (`draft-restored`). External upload or deployment transport remains outside this feature (`<TO SUPPLY>`).

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, command, handler, repository, and domain model below is a proposed design type rather than implemented source code. Local storage technology remains `<TO SUPPLY>`.

### Frontend proposed types

- **`HistoryPage`** — proposed page component for `/history`. It renders the site context (`photography.quinton.com` or `www.quinton.com`), chronological build list with `Latest` indicator, selected build detail card noting that HTML, styles, and public assets export locally while the private release manifest stays on the computer, actions `Export static folder`, `Restore as draft`, `New build` (routing to `/release`), and `All sites` (routing to `/sites`). It implements all `Std7` resilience states (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`) plus `long` and `www-quinton-com`, and displays notifications `static-folder-prepared-nothing-uploaded` and `draft-restored`.
- **`RestoreEarlierDraftDialog`** — proposed confirmation dialog (`restore-an-earlier-draft`) handling `default`, `busy`, `failed`, and `confirm` states (`invalid` is not applicable because the dialog collects no text input). Its `confirm` step warns that continuing changes the saved workspace while any public copy stays unchanged, and blocks duplicate submissions while `busy`.
- **`HistoryApiClient`** — proposed typed loopback HTTP client calling `GET /api/sites/{siteId}/releases`, `POST /api/sites/{siteId}/releases/{releaseId}/export`, and `POST /api/sites/{siteId}/releases/{releaseId}/restore-draft`.

### Backend proposed types

- **`SiteHistoryController`** — proposed loopback controller exposing `GET /api/sites/{siteId}/releases`, `POST /api/sites/{siteId}/releases/{releaseId}/export`, and `POST /api/sites/{siteId}/releases/{releaseId}/restore-draft`. It verifies owner access rules (`403` for `forbidden`), performs zero remote uploads, and enforces confirmation token presence on restoration.
- **`ListSiteBuildsQuery` and `ListSiteBuildsQueryHandler`** — proposed query pair loading chronological `SiteBuildRecord` entries for the selected site (`photography.quinton.com` or `www.quinton.com`).
- **`ExportStaticFolderCommand` and `ExportStaticFolderCommandHandler`** — proposed command pair copying verified static HTML, stylesheets, and public assets from the local release folder into a staged local export directory, explicitly excluding the private release manifest and any workspace API artifacts, committing the local folder atomically, and returning confirmation that nothing was uploaded.
- **`RestoreEarlierDraftCommand` and `RestoreEarlierDraftCommandHandler`** — proposed command pair requiring explicit `Confirmed = true` from the confirmation step, loading the immutable page snapshot associated with `ReleaseId`, replacing the site's editable `WebsitePageDraft` rows in one local transaction without modifying any exported public folder, and returning restored draft metadata.
- **`SiteBuildRecord`** — proposed aggregate holding `ReleaseId`, `SiteId`, `Hostname`, `ReleaseLabel`, `PageTypeCount`, `IsLatest`, `StaticOutputPath`, `PrivateManifestPath`, `ExportStatus` (`BuildExportStatus`), and `BuiltAtUtc`.
- **`BuildExportStatus`** — proposed enumeration of `LocalBuildAvailable` and `StaticFolderExported`.
- **`DraftRestorationState`** — proposed enumeration of `Selected`, `AwaitingConfirmation`, `Restored`, and `Cancelled`.
- **`ISiteHistoryRepository` and `ILocalExportFileSystem`** — proposed persistence and local filesystem contracts confined to validated local workspace folders.

### Resilience and policy behavior

- On `empty` (zero local builds exist for the site), `HistoryPage` renders an empty state with `New build` routing to `/release`.
- On `failed` during export or draft restoration, no partial export remains and live drafts stay unmodified; `RestoreEarlierDraftDialog` offers `Try again`.
- On `offline`, `HistoryPage` renders cached build history read-only with `Offline · Saved copy` and `Reconnect`, disabling workspace mutations.
- `[Proposed production policy]` Static folder exports shall verify `SHA-256` manifest integrity, stage atomically inside validated trusted folders, omit private release manifests and EXIF/GPS metadata, and log both exports and draft restorations to `/activity`.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-012`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-039` | `L1-012` | `/history` (`vPZUBM359MsCK9ngRaQTLL`) must list local site builds (`photography.quinton.com`, `www.quinton.com`), export local static folders without uploading, and confirmation-gate restoring an earlier draft. |

## Diagrams

### System context

The workspace owner reviews local build history, exports standalone static folders locally, and restores earlier local drafts inside Quinntyne Life OS with zero remote upload and zero workspace backend on public sites.

![C4 system context for managing build history and draft restoration](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` invokes `Local Workspace API` over loopback, which reads build records and snapshots from `Local Workspace Store` and copies static bundles inside `Local Filesystem (Releases & Exports)`.

![C4 container view for managing build history and draft restoration](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `SiteHistoryController` routes history listing, static export, and confirmation-gated draft restoration to dedicated handlers operating on `SiteBuildRecord`.

![C4 component view for managing build history and draft restoration](diagrams/c4-component.png)

### Class structure

`SiteBuildRecord` tracks `BuildExportStatus`, while `ExportStaticFolderCommandHandler` and `RestoreEarlierDraftCommandHandler` enforce local-only export isolation and `DraftRestorationState` confirmation through `ISiteHistoryRepository` and `ILocalExportFileSystem`.

![Class diagram for managing build history and draft restoration](diagrams/class-structure.png)

### Behaviour — browse builds and export local static folder without uploading

`HistoryPage` loads local builds for the selected site, copies static HTML, styles, and public assets locally while keeping the private release manifest on the computer, and emits `static-folder-prepared-nothing-uploaded`.

![Sequence diagram for browsing builds and exporting a local static folder](diagrams/sequence-export-static-folder.png)

### Behaviour — confirmation-gated restoration of an earlier draft

Activating `Restore as draft` opens `restore-an-earlier-draft`, requires explicit owner acceptance on the `confirm` step stating any public copy stays unchanged, replaces local workspace drafts transactionally (`draft-restored`), and leaves drafts intact on cancellation or failure.

![Sequence diagram for confirmation-gated draft restoration](diagrams/sequence-restore-earlier-draft.png)

## Local publishing runtime (038–043)

Store template pages and revisions in SQLite. Use a sandboxed preview. Require owner checks, enforce public permission for every frame, and render escaped HTML and metadata-free JPEGs to a reproducible ZIP with fixed entry timestamps. Store the archive and draft snapshot together. Recheck permissions on download. Restore only local draft content after confirmation.
