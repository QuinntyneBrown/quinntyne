# Inspect a repository project

## Overview

Quinntyne Life OS presents repository-level details, local folder bindings, open issue summaries, and pull request previews inside a local-first workspace running on loopback (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; project inspection and local working directory updates execute solely inside the local workspace host.

This feature realizes the `/project` route (`cNpfBScvsoHaENLADmFpv7`) within the Software projects, repositories and issues subsystem (`L1-005`). It presents tracked projects (`tutti`, `tutti-protocol`, `gattsby`, `studio-tools`, and `field-notes`) across `Overview` and `Pull requests` tabs, allows updating the tracked local working directory path without moving or deleting files on disk, and opens read-only pull request inspection dialogs.

- **project overview** — composite view combining open issue previews, pull request summaries, visibility, default branch, primary language, and tracked local folder path
- **working directory binding** — local workspace pointer mapping a tracked repository to an approved local folder path on disk without relocating or deleting files
- **pull request snapshot** — read-only representation of pull request status (`Review requested` or `Draft`), source and target branches, summary text, and diff line counts

In the current repository baseline, `docs/mocks/pages/project/` (14 states), `docs/mocks/dialogs/local-folder/` (4 states), `docs/mocks/dialogs/pull-request-247/`, `pull-request-244/`, and `pull-request-019/` (3 states each), and `docs/mocks/notifications/project-feedback/` (8 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature is a vertical slice linking the `/project` page and its dialogs to the local repository store, an approved-folder validator, and an optional read-only remote metadata adapter. Concrete UI framework and storage engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/project/*.html`** — static HTML mock screens covering `default`, `tab-overview`, `tab-pull-requests`, project variants (`tutti-protocol`, `gattsby`, `studio-tools`, `field-notes`), and `Std8` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`, `partial`).
- **`docs/mocks/dialogs/local-folder/*.html`** — static HTML mock dialogs for `default`, `busy`, `invalid`, and `failed`.
- **`docs/mocks/dialogs/pull-request-247/*.html`, `pull-request-244/*.html`, `pull-request-019/*.html`** — read-only pull request detail dialogs (`default`, `busy`, `failed`; `invalid` not applicable because zero editable fields exist).
- **`docs/mocks/notifications/project-feedback/*.html`** — static HTML feedback mocks including `folder-updated`.

### Proposed frontend components

- **`ProjectPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/project`. It switches between `Overview` and `Pull requests` tabs, exposes navigation to `/repositories` (`All repositories`), `/issues` (`Issues (3)` and `All issues`), and `/chat` (`Ask Quinntyne`), opens `LocalFolderDialog` and `PullRequestDetailDialog`, and renders `Std8` states including `partial` (keeping local repository overview readable with an inline `Retry` control when remote PR metadata or detail updates are unreachable).
- **`LocalFolderDialog`** — proposed modal component for `local-folder` (`Working directory`). It informs the owner that only approved local folders can be read and that changing the path moves zero files, blocks duplicate submissions in `busy`, displays `Enter a value for working directory.` in `invalid`, and preserves input with `Try again` in `failed`.
- **`PullRequestDetailDialog`** — proposed read-only modal component for pull request previews (`pull-request-247`, `pull-request-244`, `pull-request-019`). It renders zero editable fields, closes on `Escape`, offers `Discuss with Quinntyne` linking to `/chat`, and provides `Try again` on `failed` load.
- **`ProjectApiClient`** — proposed typed loopback client calling `GET /api/projects/{slug}`, `GET /api/projects/{slug}/pull-requests/{number}`, and `PUT /api/projects/{slug}/local-folder`, emitting `folder-updated` on successful path updates.

### Proposed backend and domain types

- **`ProjectController`** — proposed loopback API controller handling project overview reads, read-only pull request detail reads, and local folder path updates with loopback and owner-authorization checks.
- **`GetProjectOverviewQuery` and `GetProjectOverviewQueryHandler`** — proposed query and handler loading local `TrackedRepository` metadata and cached issue/PR summaries, then enriching remote pull request state via `IRemotePullRequestReader`. When remote metadata fails, the handler returns a `PartialProjectResult` so local repository overview remains usable alongside a retryable degradation marker.
- **`GetPullRequestDetailQuery` and `GetPullRequestDetailQueryHandler`** — proposed read-only query and handler returning immutable `PullRequestSnapshot` records without mutating remote or local git state.
- **`UpdateLocalFolderCommand` and `UpdateLocalFolderCommandHandler`** — proposed command and handler validating that `WorkingDirectory` is nonblank, canonicalizes without path traversal, and resides within approved local roots via `ITrustedFolderValidator`, then calling `ProjectRecord.UpdateLocalFolder(...)` and persisting the updated path without moving or deleting files on disk.
- **`ProjectRecord` and `PullRequestSnapshot`** — proposed domain types modeling project metadata (`Slug`, `Name`, `Visibility`, `DefaultBranch`, `Language`, `LocalFolderPath`) and read-only pull requests (`Number`, `Title`, `Status`, `SourceBranch`, `TargetBranch`, `FilesChanged`, `Additions`, `Deletions`).
- **`PullRequestStatus` and `ProjectSectionStatus`** — proposed enumerations (`ReviewRequested`, `Draft`, `Open`, `Closed`; `Healthy`, `Unavailable`).
- **`IProjectStore`, `IRemotePullRequestReader`, and `ITrustedFolderValidator`** — proposed persistence, read-only GitHub metadata, and filesystem validation ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-012` | `L1-005` | `/project` (`cNpfBScvsoHaENLADmFpv7`) must display repository details (`tutti`, `tutti-protocol`, `gattsby`, `studio-tools`, `field-notes`) across `Overview` and `Pull requests` tabs, allow updating the local working directory path without moving files, and present read-only pull request inspection dialogs. |

## Diagrams

### System context

The workspace owner inspects repository details and pull requests and updates tracked local folder bindings inside Quinntyne Life OS on loopback. The system reads local metadata from the host filesystem and optional read-only pull request metadata from GitHub without moving disk files or mutating remote repositories.

![C4 system context for inspecting a repository project](diagrams/c4-context.png)

### Containers

The `/project` slice connects the Life OS Workspace App to the Local Workspace API over loopback, persisting repository metadata in the Local Workspace Store, validating working directories against the Local Filesystem, and fetching read-only pull request metadata from GitHub when reachable.

![C4 container view for inspecting a repository project](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `ProjectController` routes overview, pull request detail, and local folder update calls to dedicated query and command handlers that isolate remote PR failures into a `partial` response and validate local folder paths without touching files on disk.

![C4 component view for inspecting a repository project](diagrams/c4-component.png)

### Class structure

`ProjectRecord` associates with read-only `PullRequestSnapshot` records and exposes `UpdateLocalFolder(...)`, while `GetProjectOverviewQueryHandler` composes `PartialProjectResult` using `ProjectSectionStatus` to distinguish healthy local data from degraded remote pull request feeds.

![Class diagram for inspecting a repository project](diagrams/class-structure.png)

### Behaviour — inspect project overview and read-only pull requests

Loading `/project` combines local repository details with optional remote pull request metadata. When remote PR metadata is unreachable, the page enters `partial` state and keeps local overview usable with `Retry`; opening a pull request displays a read-only dialog with zero editable fields and `Escape` dismissal.

![Sequence diagram for inspecting project overview and read-only pull requests](diagrams/sequence-inspect-project-and-pull-requests.png)

### Behaviour — update local working directory

Submitting `local-folder` validates nonblank input and approved local root confinement, persists the updated path without moving or deleting files on disk, emits `folder-updated`, and retains user input on `invalid` or `failed` outcomes.

![Sequence diagram for updating a repository local working directory](diagrams/sequence-update-local-folder.png)

## GitHub metadata (016)

Load GitHub metadata only on explicit owner action. Use the registered GitHub owner and repository name with a fixed API host. Reject redirects and bound network wait time. Local repository fields remain available when metadata fails. The initial adapter uses anonymous read access.
