# Track software repositories

## Overview

Quinntyne Life OS organizes personal software projects alongside household, knowledge, and studio records inside a local-first workspace running on loopback (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; repository tracking runs exclusively inside the local workspace host.

This feature realizes the `/repositories` route (`i4Gp43SqYNji3LVGz6yNfY`) within the Software projects, repositories and issues subsystem (`L1-005`). The directory lists, filters, sorts, and registers tracked repositories without pushing code or altering external GitHub permissions.

- **tracked repository** — local workspace record indexing a software project's name, visibility, language, summary, open issue count, pull request count, and local working directory
- **visibility scope** — classification distinguishing a `Local only` repository with no remote link from a `Private` or `Public` repository linked to a GitHub URL
- **directory view** — filtered and sorted projection of tracked repositories across `Starred`, `All`, `Public`, `Private`, and `Local only` tabs ordered by `Recent activity` or `Name` (`alphabetical`)

In the current repository baseline, `docs/mocks/pages/repositories/` (15 states), `docs/mocks/dialogs/add-repository/` (5 states), and `docs/mocks/notifications/repositories-feedback/` (8 states) provide static HTML mocks using sample projects (`tutti`, `tutti-protocol`, `gattsby`, `studio-tools`, and `field-notes`). No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature spans a vertical slice from the `/repositories` user interface to the local workspace database and approved local filesystem roots. Concrete runtime framework and storage engine selections remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/repositories/*.html`** — static HTML mock screens for `default`, `tab-starred`, `tab-all`, `tab-public`, `tab-private`, `tab-local-only`, `alphabetical`, `loading`, `empty`, `no-results`, `long`, `error`, `offline`, `forbidden`, and `edge`.
- **`docs/mocks/dialogs/add-repository/*.html`** — static HTML mock dialogs for `default`, `linked` (`Private`/`Public` visibility requiring `GitHub URL`), `busy`, `invalid`, and `failed`.
- **`docs/mocks/notifications/repositories-feedback/*.html`** — static HTML feedback mocks including `repository-added`.

### Proposed frontend components

- **`RepositoriesPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/repositories`. It renders visibility tabs (`Starred`, `All`, `Public`, `Private`, `Local only`), sort toggles (`Recent activity`, `Name` / `alphabetical`), repository rows navigating to `/project`, an `All issues` link to `/issues`, and the `Add repository` trigger. It renders standard resilience views (`loading`, `empty`, `no-results` with `Clear filters`, `long`, `error` with `Try again`, `offline` with `Offline · Saved copy` and disabled registration, `forbidden` with `Access required` and `View settings`, and `edge`).
- **`AddRepositoryDialog`** — proposed modal component implementing the `add-repository` form (`Repository name`, `Local folder`, `Repository visibility`, and `GitHub URL`). It switches into the `linked` validation mode when visibility is `Private` or `Public`, disables duplicate submission in `busy`, displays field-linked errors in `invalid`, and retains entered form values with a `Try again` control on `failed`.
- **`RepositoriesApiClient`** — proposed typed loopback HTTP/IPC client calling `GET /api/repositories` and `POST /api/repositories` and emitting `repository-added` notifications on success.

### Proposed backend and domain types

- **`RepositoriesController`** — proposed loopback API controller exposing `GET /api/repositories` (filter and sort query) and `POST /api/repositories` (registration command). It enforces loopback-only host/origin checks and owner authorization before reading or mutating state, returning `403` for `forbidden` requests.
- **`ListRepositoriesQuery` and `ListRepositoriesQueryHandler`** — proposed query and handler applying visibility tab predicates, `Starred` filtering, and `Recent activity` or `alphabetical` ordering, returning an empty collection indicator distinct from a filter `no-results` indicator.
- **`RegisterRepositoryCommand` and `RegisterRepositoryCommandHandler`** — proposed command and handler validating required fields, verifying conditional `GitHub URL` presence for `linked` visibility (`Private` or `Public`) while omitting that check for `Local only`, verifying local folder confinement within approved roots, and storing the new `TrackedRepository` locally without issuing any Git push or GitHub permission write.
- **`TrackedRepository`** — proposed domain aggregate holding `Id`, `Name`, `Summary`, `PrimaryLanguage`, `Visibility`, `Starred`, `LocalFolderPath`, `GitHubUrl`, `OpenIssueCount`, `PullRequestCount`, and `LastActivityAt`. Its factory method `Register(...)` enforces visibility-dependent invariants (`LocalOnly` accepts a null `GitHubUrl`; `Private` and `Public` require a valid HTTPS GitHub URL).
- **`RepositoryVisibility` and `RepositorySortOrder`** — proposed enumerations (`LocalOnly`, `Private`, `Public`; `RecentActivity`, `Alphabetical`).
- **`RepositoryStore`** — proposed persistence port (`<TO SUPPLY>` local encrypted database) reading and writing `TrackedRepository` records.
- **`TrustedFolderValidator`** — proposed infrastructure service confirming that `LocalFolderPath` resolves cleanly inside an approved local folder root without moving files or altering external remotes.

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-011` | `L1-005` | `/repositories` (`i4Gp43SqYNji3LVGz6yNfY`) must list, filter, sort, and register tracked software repositories across `Starred`, `All`, `Public`, `Private`, and `Local only` views without publishing code or altering external GitHub permissions. |

## Diagrams

### System context

The workspace owner browses and registers repositories inside Quinntyne Life OS on loopback. The system reads approved local folder metadata on the host device and never pushes code or modifies GitHub repository permissions.

![C4 system context for tracking software repositories](diagrams/c4-context.png)

### Containers

The `/repositories` slice runs from the Life OS Workspace App to the Local Workspace API over loopback, persisting repository metadata in the Local Workspace Store and verifying directories against the Local Filesystem.

![C4 container view for tracking software repositories](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `RepositoriesController` dispatches queries to `ListRepositoriesQueryHandler` and registrations to `RegisterRepositoryCommandHandler`, which enforces domain invariants on `TrackedRepository`, validates folder roots via `TrustedFolderValidator`, and persists records through `RepositoryStore`.

![C4 component view for tracking software repositories](diagrams/c4-component.png)

### Class structure

`RegisterRepositoryCommandHandler` validates inputs through `TrustedFolderValidator`, constructs a `TrackedRepository` with a `RepositoryVisibility`, and persists it via `RepositoryStore`, while `ListRepositoriesQueryHandler` projects filtered views ordered by `RepositorySortOrder`.

![Class diagram for tracking software repositories](diagrams/class-structure.png)

### Behaviour — filter and sort repositories

Switching visibility tabs (`Starred`, `All`, `Public`, `Private`, `Local only`) or toggling `alphabetical` sorting queries `GET /api/repositories`. The sequence covers matched results, the `no-results` state with `Clear filters`, `empty`, `offline`, `forbidden`, and `error` recovery.

![Sequence diagram for filtering and sorting tracked repositories](diagrams/sequence-filter-and-sort-repositories.png)

### Behaviour — register a repository

Submitting `add-repository` enforces conditional `GitHub URL` validation for `linked` (`Private` or `Public`) visibility versus `Local only`, checks local folder confinement without modifying external remotes, emits `repository-added`, and preserves input on `invalid` or `failed` outcomes.

![Sequence diagram for registering a software repository](diagrams/sequence-register-repository.png)

## Registration (015)

Store name, approved path, visibility, optional GitHub URL and star state. A registration changes tracking metadata only. Revalidate the directory against the trusted root on every path change. No GitHub calls are made on registration.
