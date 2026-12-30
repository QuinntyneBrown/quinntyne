# Import photographs and browse library

## Overview

Within the photography collections and media management subsystem (`L1-009`), this feature provides the `/photography` library (`odEeXunMx18wZV8xBBri1A`) where the workspace owner browses private photography collections, filters between `All photos` and `Picks`, searches across frames, hands selected photographs to `Shutter` in `/chat`, and imports local image files without uploading or modifying originals.

- **photography collection** — private local grouping of photographs (such as `Northern light`, `In good company`, and `After hours`) tracking frame counts and pick counts
- **local import** — device-only ingestion of JPEG, PNG, or WebP files into a selected collection that leaves source files untouched and performs zero external uploads
- **pick** — curated marker identifying photographs selected for gallery drafting, client proofing, or Shutter review

Every collection starts private to the local Life OS workspace. Public portfolio websites are static exported builds with no workspace backend or upload API; importing on `/photography` never transmits files outside the owner's machine. Under a proposed production policy (`L1-009`), imported original photographic masters shall be stored immutably with cryptographic integrity verification (`SHA-256`) inside validated trusted folders so source files are never overwritten or degraded.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/photography/`, `docs/mocks/dialogs/add-photos/`, `docs/mocks/notifications/photography-feedback/`), with no implemented application source code. All components, commands, entities, and stores below are proposed design types; the concrete UI framework, image processing library, and local database engine remain `<TO SUPPLY>`.

- **`PhotographyLibraryPage`** — proposed frontend page component rendering `/photography` across `Std7` (`default`, `loading`, `error`, `offline`, `forbidden`, `edge`, `empty`), `tab-all-photos`, `tab-picks`, `no-results`, `long`, and `selected`. It exposes collection cards linking to `/collection`, frame thumbnails linking to `/photograph`, `Ask Shutter` (`/chat`), `Add photos` dialog trigger, and navigation links to `/studio`, `/clients`, `/estimates`, `/delivery`, and `/rights`.
- **`AddPhotosDialog`** — proposed modal dialog (`add-photos`) supporting `default`, `busy`, `invalid`, and `failed` states. It provides a `Collection` selector (`Northern light`, `In good company`, `After hours`) and the `Choose JPEG, PNG or WebP files` file input restricted to `image/jpeg`, `image/png`, and `image/webp`.
- **`PhotographyApiClient`** — proposed typed loopback client dispatching library queries and local file import commands while locking duplicate submissions during `busy`.
- **`PhotographyController`** — proposed local API controller exposing `GET /api/photography/library` and `POST /api/photography/collections/{id}/import`, verifying loopback origin and owner access.
- **`ListLibraryQuery`** — proposed query carrying filter tab (`AllPhotos`, `Picks`), search text, and pagination parameters for `long` views.
- **`ImportPhotographsCommand`** — proposed command holding target `CollectionId` and selected local file descriptors.
- **`ImportPhotographsCommandHandler`** — proposed application handler validating media types via `PhotoImportValidator`, reading source bytes read-only through `LocalMediaFileStore`, generating local preview derivatives, persisting metadata through `PhotographyRepository`, and emitting `added-six-photographs-to-northern-light` (or the matching collection import summary).
- **`PhotoImportValidator`** — proposed domain service enforcing non-empty file selection and allowed MIME/file signatures (`ImportMediaType`: `Jpeg`, `Png`, `WebP`).
- **`PhotoCollectionSummary`** — proposed read model holding `CollectionId`, `Title`, `PhotoCount`, `PickCount`, and `Visibility` (`Private`).
- **`PhotographAsset`** — proposed domain entity storing `AssetId`, `CollectionId`, `FileName`, `MediaType`, `IsPicked`, `MasterChecksumSha256` (`[Proposed production policy]`), and derivative thumbnail reference.
- **`LocalMediaFileStore`** — proposed local filesystem adapter performing read-only source reads, copy-on-import into immutable local storage, and zero outbound network calls. Under `[Proposed production policy]`, it confines all paths to validated trusted folders and verifies `SHA-256` checksums.
- **`PhotographyRepository`** — proposed local persistence gateway storing collection and photograph index metadata.

**Failures, guards, and state transitions**

- **Invalid import selection (`invalid`)** — when no files are chosen or any file fails JPEG/PNG/WebP validation, `PhotoImportValidator` blocks import with `Check one field · Choose a JPEG, PNG or WebP image.` and performs zero filesystem or database writes.
- **Import submission and failure (`busy` / `failed`)** — while copying files locally, `AddPhotosDialog` enters `busy` to block duplicate imports. When the local service disconnects, the dialog enters `failed`, preserves the chosen collection and selection, and offers `Try again`.
- **Filter empty state (`no-results`)** — when filtering `Picks` or searching (for example `Waterloo`) yields zero frames, `PhotographyLibraryPage` renders `No matching photos.` with `Show all photos` filter reset.
- **Multi-selection and Shutter handoff (`selected`)** — selecting frames activates the selection bar (`3 photographs selected`, `Prepare package` -> `/delivery`, `Ask Shutter` -> `/chat` carrying selected asset context).
- **Zero-upload and source-immutability invariant** — `LocalMediaFileStore` opens source files read-only, writes local workspace copies separately, and holds zero outbound HTTP client dependencies.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-025` | `L1-009` | `/photography` (`odEeXunMx18wZV8xBBri1A`) must display photography collections (`Northern light`, `In good company`, `After hours`), filter `All photos` and `Picks`, and import local JPEG/PNG/WebP photographs without uploading or modifying source files. |

## Diagrams

### System context

The workspace owner imports local photographs and organizes private collections strictly inside the local Life OS workspace, reading source files from local disk storage with zero external uploads and no public site backend.

![C4 system context for importing photographs and browsing the library](diagrams/c4-context.png)

### Containers

The Life OS Workspace App sends library queries and import commands over loopback to the Local Workspace API, which reads source images read-only from the Local Filesystem, writes local copies and thumbnails, and indexes metadata in the Local Workspace Store.

![C4 container view for importing photographs and browsing the library](diagrams/c4-container.png)

### Components

`PhotographyController` dispatches `ImportPhotographsCommand` to `ImportPhotographsCommandHandler`, which runs `PhotoImportValidator`, copies files read-only through `LocalMediaFileStore`, and commits `PhotographAsset` metadata via `PhotographyRepository`.

![C4 component view for importing photographs and browsing the library](diagrams/c4-component.png)

### Class structure

`ImportPhotographsCommandHandler` coordinates `PhotoImportValidator`, `LocalMediaFileStore`, and `PhotographyRepository` to create `PhotographAsset` entities linked to `PhotoCollectionSummary` records with `ImportMediaType` classification.

![Class diagram for importing photographs and browsing the library](diagrams/class-structure.png)

### Behaviour — import local JPEG, PNG, or WebP photographs

`AddPhotosDialog` submits the target collection and files in `busy` state, validates types locally, copies bytes read-only without modifying source files or uploading externally, and emits `added-six-photographs-to-northern-light`; invalid files or service disconnects preserve selection with inline errors or `Try again`.

![Sequence diagram for importing local photographs](diagrams/sequence-import-photographs.png)

### Behaviour — browse collections, filter picks, and hand off to Shutter

The owner opens a collection into `/collection`, filters `All photos` or `Picks` with `no-results` recovery (`Show all photos`), or selects frames (`selected`) to open `/chat` with `Shutter` context.

![Sequence diagram for browsing collections, filtering picks, and handing off to Shutter](diagrams/sequence-browse-filter-and-handoff.png)

## Local photographic records

The browser file picker supplies owner-selected bytes to loopback. Validate type and image dimensions, preserve a checksummed master in SQLite and generate metadata-free JPEG derivatives. Use a separate frame ID for every record and preserve collection membership. Store gallery drafts as ordered frame IDs.
