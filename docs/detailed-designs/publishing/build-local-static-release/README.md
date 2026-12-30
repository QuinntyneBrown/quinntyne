# Build local static release

## Overview

Quinntyne Life OS compiles local website drafts into standalone static folders on the owner's computer without uploading files or exposing a workspace backend on public sites. This feature covers the `/release` route (`b16bhUvYdbtk1xvQsDvzgJ`) in the Publishing subsystem (`L1-012`). The feature displays the public output manifest, confirms private workspace exclusions, requires completion of the three-item `Owner review` checklist, and builds a deterministic local static bundle (`releases/photography.quinton.com/r001/public`) with zero remote upload.

Local domain terms used in this document carry the following meanings:

- **public output manifest** — pre-build summary listing included static HTML pages (`Selected work`, `Collections`, `Gallery`, `About`, `Inquiry`) and explicitly confirming excluded private artifacts
- **owner review checklist** — three mandatory pre-build attestations confirming review of public copy and links, public display rights for included images, and accuracy of contact details and hostname
- **local static release** — immutable versioned output folder containing static HTML, stylesheets, and scrubbed public web-copy assets with zero workspace API or server backend
- **private release manifest** — local-only build metadata record retained in the workspace store and excluded from the public output folder

A release candidate moves through `PendingChecks`, `ChecksComplete`, `BuildingLocally`, and either `BuiltLocally` or `BuildFailed`. Any future remote deployment mechanism outside this local build workflow remains `<TO SUPPLY>`.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, command, handler, builder service, repository, and domain model below is a proposed design type rather than implemented source code. Static template engine and local storage engine choices remain `<TO SUPPLY>`.

### Frontend proposed types

- **`ReleasePage`** — proposed page component for `/release`. It displays the included HTML page manifest (`Selected work`, `Collections`, `Gallery`, `About`, `Inquiry`), the explicit exclusion statement (`Chat, private notes, source files, GPS, customer information and the local API`), the three `Owner review` checkboxes, the target local output path (`releases/photography.quinton.com/r001/public`), `Approve & build locally`, and `Back to preview` routing to `/preview`. It implements `Std7` resilience states plus `invalid`, `submitting`, `success`, and `read-only`, emitting notification `built-photography-quinton-com-r001` (or matching site release identifier) on completion.
- **`ReleaseApiClient`** — proposed typed loopback HTTP client calling `GET /api/sites/{siteId}/release-manifest` and `POST /api/sites/{siteId}/releases`.

### Backend proposed types

- **`SiteReleasesController`** — proposed loopback controller exposing `GET /api/sites/{siteId}/release-manifest` and `POST /api/sites/{siteId}/releases`. It enforces owner write permission (returning `403` when `read-only` or `forbidden`) and performs zero outbound network uploads.
- **`GetReleaseManifestQuery` and `GetReleaseManifestQueryHandler`** — proposed query pair assembling the `ReleaseManifest` from saved local page drafts, approved web copies, and the fixed private-exclusion list.
- **`BuildLocalReleaseCommand` and `BuildLocalReleaseCommandHandler`** — proposed command pair validating that all three `Owner review` attestations are checked, enforcing `[Proposed production policy]` asset usage-rights verification, invoking `StaticReleaseBuilder` to compile into a staging directory, verifying deterministic output checksums, atomically swapping into `releases/<hostname>/<releaseCode>/public`, and recording a `LocalStaticRelease` entry in `LocalWorkspaceStore`.
- **`StaticReleaseBuilder`** — proposed domain service rendering static HTML, CSS, and derived public images with zero workspace API references, zero private notes, and deterministic file ordering. Under `[Proposed production policy]`, it strips EXIF, GPS, and IPTC metadata by default unless explicitly permitted and writes to an isolated staging directory before atomic rename.
- **`ReleaseManifest`** — proposed value object holding `SiteId`, `Hostname`, `NextReleaseCode`, `OutputRelativePath`, `IncludedPages` (`List<string>`), `ExcludedCategories` (`List<string>`), and `UnverifiedAssetIds` (`List<Guid>`).
- **`OwnerReviewChecklist`** — proposed value object holding boolean flags `CopyAndLinksReviewed`, `PublicDisplayRightsConfirmed`, and `ContactAndHostnameVerified`, with `IsComplete()` returning `true` only when all three are checked.
- **`LocalStaticRelease`** — proposed domain aggregate holding `ReleaseId`, `SiteId`, `ReleaseCode`, `OutputPath`, `Status` (`ReleaseBuildStatus`), `ContentHashSha256`, and `BuiltAtUtc`.
- **`ReleaseBuildStatus`** — proposed enumeration of `PendingChecks`, `ChecksComplete`, `BuildingLocally`, `BuiltLocally`, and `BuildFailed`.
- **`ISiteReleaseRepository` and `ILocalReleaseFileSystem`** — proposed persistence and local filesystem contracts confined strictly to validated workspace release roots.

### Resilience and policy behavior

- On `invalid` (any `Owner review` checkbox unchecked), `ReleasePage` and `BuildLocalReleaseCommandHandler` block building with `Complete this check before building.` and write zero files.
- On `submitting`, `ReleasePage` disables `Approve & build locally` to prevent duplicate builds.
- On `read-only`, `ReleasePage` renders the owner-only banner and disables all checkboxes and `Approve & build locally`; `SiteReleasesController` rejects direct build requests with `403`.
- On `error` or build failure, prior release folders remain intact and `Try again` is offered.
- `[Proposed production policy]` Static site builds shall produce deterministic byte-identical output for identical inputs, strip EXIF/GPS and private workspace metadata by default unless explicitly permitted, hard-block any photograph lacking an active non-revoked usage permission in `/rights`, stage files atomically so interrupted builds never corrupt prior releases, record an immutable `/activity` audit event, and require a separate explicit owner action before any external deployment.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-012`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-038` | `L1-012` | `/release` (`b16bhUvYdbtk1xvQsDvzgJ`) must display the public output manifest, confirm private exclusions, enforce owner checklist completion, and build a local static folder without remote upload. |

## Diagrams

### System context

The workspace owner reviews the public output manifest and builds a local static release folder inside Quinntyne Life OS with zero remote upload and zero workspace backend included in the static files.

![C4 system context for building a local static release](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` calls `Local Workspace API` over loopback; `Local Workspace API` reads drafts and rights from `Local Workspace Store` and writes static HTML and scrubbed assets to `Local Filesystem (Releases)`.

![C4 container view for building a local static release](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `SiteReleasesController` dispatches manifest loading and build commands to handlers coordinating `OwnerReviewChecklist`, `StaticReleaseBuilder`, `LocalWorkspaceStore`, and `Local Filesystem (Releases)`.

![C4 component view for building a local static release](diagrams/c4-component.png)

### Class structure

`BuildLocalReleaseCommandHandler` validates `OwnerReviewChecklist`, invokes `StaticReleaseBuilder`, and persists `LocalStaticRelease` in `ReleaseBuildStatus` via `ISiteReleaseRepository` and `ILocalReleaseFileSystem`.

![Class diagram for building a local static release](diagrams/class-structure.png)

### Behaviour — review manifest and build deterministic local static release

After inspecting included HTML pages and private exclusions, completing all three `Owner review` checks triggers deterministic local compilation with `[Proposed production policy]` EXIF/GPS stripping and atomic folder placement, emitting `built-photography-quinton-com-r001` with zero remote upload.

![Sequence diagram for reviewing and building a local static release](diagrams/sequence-review-and-build-release.png)

### Behaviour — block incomplete checklist, read-only session, or unverified rights

Unchecked owner checklist items trigger `Complete this check before building.`, `read-only` disables builds and returns `403`, `[Proposed production policy]` missing rights block compilation, and filesystem failures leave prior releases untouched.

![Sequence diagram for blocking incomplete, unauthorized, or unverified release builds](diagrams/sequence-block-incomplete-or-unverified-release.png)

## Local publishing runtime (038–043)

Store template pages and revisions in SQLite. Use a sandboxed preview. Require owner checks, enforce public permission for every frame, and render escaped HTML and metadata-free JPEGs to a reproducible ZIP with fixed entry timestamps. Store the archive and draft snapshot together. Recheck permissions on download. Restore only local draft content after confirmation.
