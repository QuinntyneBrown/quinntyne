# Triage unified issues

## Overview

Quinntyne Life OS unifies software issues tracked on GitHub and local Markdown files stored under `docs/issues` inside a single local-first workspace running on loopback (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; issue aggregation, read-only inspection, and personal task promotion execute exclusively inside the local workspace host.

This feature realizes the `/issues` route (`oDxsqxzUAJR7gQdxv8xyUG`) within the Software projects, repositories and issues subsystem (`L1-005`). It filters unified issues by source, repository, and status, opens read-only issue inspection dialogs, and promotes open issues into personal tasks visible on `/today`.

- **unified issue** — normalized read-only record representing either a synced GitHub issue or a local Markdown issue parsed from a repository's `docs/issues` directory
- **issue source filter** — selector restricting the list to `All sources`, `GitHub`, or `docs/issues`
- **task promotion** — one-way handoff creating a personal task in `/today` linked back to an open issue's repository and number without mutating the upstream GitHub or Markdown issue

In the current repository baseline, `docs/mocks/pages/issues/` (19 states), eight read-only issue dialog folders (`docs/mocks/dialogs/tutti-242/`, `tutti-235/`, `gattsby-031/`, `tutti-238/`, `tutti-protocol-017/`, `studio-tools-006/`, `field-notes-001/`, `tutti-231/`), and `docs/mocks/notifications/issues-feedback/` (8 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature is a vertical slice connecting the `/issues` page and read-only issue dialogs to a local issue aggregator, a Markdown issue reader, a read-only GitHub issue cache, and the personal task store. Concrete UI framework and persistence engine selections remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/issues/*.html`** — static HTML mock screens for `default`, source tabs (`tab-all-sources`, `tab-github`, `tab-docs-issues`), repository filters (`tutti`, `tutti-protocol`, `gattsby`, `studio-tools`, `field-notes`), status filters (`closed`, `any-status`), `no-results` (`Show all open issues`), `long`, and `Std7` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/dialogs/<issue-slug>/*.html`** — eight read-only issue dialogs (`tutti-242`, `tutti-235`, `gattsby-031`, `tutti-238`, `tutti-protocol-017`, `studio-tools-006`, `field-notes-001`, `tutti-231`), each with `default`, `busy`, and `failed` states (`invalid` not applicable because zero editable fields exist).
- **`docs/mocks/notifications/issues-feedback/*.html`** — static HTML feedback mocks including `added-to-my-tasks`.

### Proposed frontend components

- **`IssuesPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/issues`. It provides source tabs (`All sources`, `GitHub`, `docs/issues`), repository filters (`All projects`, `tutti`, `tutti-protocol`, `gattsby`, `studio-tools`, `field-notes`), status filters (`Open`, `Closed`, `Any status`), a link to `/repositories`, and standard resilience views (`loading`, `empty`, `no-results` with `Show all open issues` reset, `long`, `error` with `Try again`, `offline` with `Offline · Saved copy` and disabled task promotion, `forbidden`, and `edge`).
- **`IssueDetailDialog`** — proposed read-only modal component displaying issue title, repository slug, issue number, source badge (`GitHub issue` or `docs/issues`), status (`Open` or `Closed`), body summary, `Add to my tasks` action (for open issues), and `Ask Quinntyne` link to `/chat`. It renders zero editable fields, closes on `Escape`, prevents duplicate clicks during `busy`, and displays `Try again` on `failed` load.
- **`IssuesApiClient`** — proposed typed loopback client calling `GET /api/issues`, `GET /api/issues/{issueId}`, and `POST /api/issues/{issueId}/promote-task`, emitting `added-to-my-tasks` when promotion succeeds.

### Proposed backend and domain types

- **`IssuesController`** — proposed loopback API controller exposing filtered issue queries, read-only issue detail retrieval, and task promotion with loopback-only host/origin enforcement and owner authorization.
- **`QueryUnifiedIssuesQuery` and `QueryUnifiedIssuesQueryHandler`** — proposed query and handler merging indexed GitHub issue snapshots and local `docs/issues` Markdown records, applying source, repository, and status predicates, and returning `UnifiedIssuesResult` distinguishing `empty` from filter `no-results`.
- **`GetIssueDetailQuery` and `GetIssueDetailQueryHandler`** — proposed read-only query and handler fetching full read-only issue metadata from `IIssueIndexStore` or `ILocalDocsIssuesReader`.
- **`PromoteIssueToTaskCommand` and `PromoteIssueToTaskCommandHandler`** — proposed command and handler verifying that the target `UnifiedIssue` is `Open`, creating a `PersonalTaskRecord` linked to the issue via `IPersonalTaskStore` for display on `/today`, and leaving upstream GitHub and local Markdown files unmodified.
- **`UnifiedIssue` and `PersonalTaskRecord`** — proposed domain types modeling normalized read-only issues (`IssueId`, `RepositorySlug`, `Number`, `Title`, `Body`, `Source`, `Status`, `UpdatedAt`) and promoted personal tasks (`TaskId`, `Title`, `SourceIssueId`, `CreatedAt`).
- **`IssueSource`, `IssueStatus`, and `IssueStatusFilter`** — proposed enumerations (`GitHub`, `DocsIssues`; `Open`, `Closed`; `OpenOnly`, `ClosedOnly`, `AnyStatus`).
- **`IIssueIndexStore`, `ILocalDocsIssuesReader`, and `IPersonalTaskStore`** — proposed persistence and approved-folder Markdown parsing ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-013` | `L1-005` | `/issues` (`oDxsqxzUAJR7gQdxv8xyUG`) must unify GitHub issues and local `docs/issues` Markdown records with source, repository, and status filtering, read-only detail dialogs, and promotion to personal tasks. |

## Diagrams

### System context

The workspace owner filters unified issues from GitHub and local `docs/issues` Markdown files inside Quinntyne Life OS on loopback and promotes selected open issues into personal tasks without modifying upstream repositories.

![C4 system context for triaging unified issues](diagrams/c4-context.png)

### Containers

The `/issues` slice connects the Life OS Workspace App to the Local Workspace API over loopback, aggregating synced GitHub issue snapshots in the Local Workspace Store with Markdown records read from approved folders on the Local Filesystem and persisting promoted tasks for `/today`.

![C4 container view for triaging unified issues](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `IssuesController` dispatches filtering queries to `QueryUnifiedIssuesQueryHandler`, read-only lookups to `GetIssueDetailQueryHandler`, and promotions to `PromoteIssueToTaskCommandHandler`, which writes a `PersonalTaskRecord` through `PersonalTaskStore`.

![C4 component view for triaging unified issues](diagrams/c4-component.png)

### Class structure

`UnifiedIssue` captures normalized GitHub and `docs/issues` records using `IssueSource` and `IssueStatus`, while `PromoteIssueToTaskCommandHandler` calls `UnifiedIssue.PromoteToTask()` to produce a `PersonalTaskRecord` persisted by `IPersonalTaskStore`.

![Class diagram for triaging unified issues](diagrams/class-structure.png)

### Behaviour — filter unified issues

Filtering `/issues` by source (`All sources`, `GitHub`, `docs/issues`), repository, or status (`Open`, `Closed`, `Any status`) aggregates both sources and handles matched lists, `no-results` with clear-filters recovery (`Show all open issues`), `empty`, `forbidden`, and `offline`/`error` states.

![Sequence diagram for filtering unified issues](diagrams/sequence-filter-unified-issues.png)

### Behaviour — inspect a read-only issue and promote to personal tasks

Selecting an issue opens a read-only dialog with zero editable fields, `Escape` dismissal, and `Try again` recovery on `failed` load; promoting an open issue persists a personal task for `/today` and emits `added-to-my-tasks`.

![Sequence diagram for inspecting a read-only issue and promoting it to personal tasks](diagrams/sequence-inspect-and-promote-issue.png)

## Read adapters (017)

Resolve each Markdown issue beneath an approved repository directory, validate each file and render as text. Treat Completed and Closed as closed. Load the latest GitHub issues on explicit request, excluding pull requests. Promote the selected title to a local task without mutating its source.
