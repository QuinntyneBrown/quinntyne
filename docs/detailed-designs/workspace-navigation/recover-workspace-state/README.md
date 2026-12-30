# Recover workspace errors, offline mode, and permissions

## Overview

Quinntyne Life OS operates as a local-first workspace across 39 application routes and 63 dialogs. Local services can disconnect, individual subsections can lag, and callers can hold restricted access. This feature defines the uniform resilience, permission, and recovery contract applied across all 39 pages and 63 dialogs so local work remains intact and every degraded state offers a clear recovery path.

Key terms used across this slice:

- **standard page state set** — recurring resilience states modeled across workspace routes: `Std7` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`), `Std8` (`Std7` plus `partial`), and `StdForm` (configuration routes `/new-bot`, `/schedule`, `/new-site`, and `/settings`, where `empty` does not apply)
- **partial degradation** — page state on 12 multi-panel routes (`/today`, `/calendar`, `/business`, `/project`, `/studio`, `/shoot`, `/bot-profile`, `/meeting-room`, `/work-queue`, `/sites`, `/settings`, `/health`) where one subsection fails while healthy panels remain interactive
- **read-only guard** — access restriction on 11 routes (`/documents`, `/shoot`, `/rights`, `/chat`, `/bot-profile`, `/new-bot`, `/schedule`, `/page-editor`, `/release`, `/new-site`, `/settings`) that displays a `Read only` banner and disables all mutating controls
- **dialog recovery lifecycle** — uniform state machine across all 63 dialogs (`Default`, `Busy`, `Invalid`, `Failed`, and `Confirm` for gated actions) that blocks invalid input, prevents duplicate submissions, and preserves typed values on disconnect

The repository currently contains static HTML and JavaScript mocks under `docs/mocks/pages/*/` and `docs/mocks/dialogs/*/` demonstrating these states. All runtime components, state coordinators, and authorization services described below are proposed production types. This resilience pipeline applies strictly to the local loopback Life OS workspace; public static websites carry zero workspace backend or authorization service.

## Description

Implemented prototype artifacts live under `docs/mocks/pages/*/{default,loading,empty,error,offline,forbidden,edge,partial,read-only}.html`, `docs/mocks/dialogs/*/{default,busy,invalid,failed,confirm}.html`, and `docs/mocks/manifest.json`. The types below are proposed production components forming a vertical slice shared by all 39 routes and 63 dialogs.

### Proposed frontend components

- **`PageResilienceBoundary`** — route wrapper component rendering the active `PageResilienceState` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`, `Partial`, `ReadOnly`). In `Error`, it confirms that saved work remains on this device and renders `Try again`. In `Offline`, it renders the `Offline · Saved copy` banner, displays cached local data in read-only mode, disables mutating actions, and renders `Reconnect`. In `Forbidden`, it hides protected payload and displays `Access required` with a `View settings` link. In `ReadOnly`, it displays the `Read only` banner (`Only the workspace owner can change these records.`) with `Check access` and disables all mutating actions.
- **`SectionFallbackPanel`** — subsection container used on the 12 `partial`-capable routes. When one data provider fails, healthy sibling sections remain usable while the failed subsection renders an inline unavailable notice with a `Retry` button.
- **`ResilientDialogController`** — shared dialog coordinator driving `DialogSubmissionState` (`Default`, `Busy`, `Invalid`, `Failed`, `Confirm`) across all 63 dialogs. On `Invalid`, it blocks submission and renders a summary error linked to the offending input. On `Busy`, it disables the submit control to prevent duplicate mutations. On `Failed`, it preserves all user-entered field values and exposes `Try again`.
- **`LocalSnapshotCache`** — browser-side read cache storing the last confirmed local payload per route so `Offline` mode can present saved records without enabling edits. Storage quota and eviction policy are `<TO SUPPLY>`.
- **`WorkspaceHealthApiClient`** — typed local client supporting route loads, subsection retries, connectivity probes (`Reconnect`), and access checks (`Check access`).

### Proposed backend and domain components

- **`WorkspaceAccessMiddleware`** — proposed production policy filter on the local API that evaluates `AccessLevel` (`Owner`, `ReadOnly`, `Forbidden`) before any handler reads or mutates state. It returns HTTP `403` on unauthorized reads or mutations so `forbidden` and `read-only` states reflect runtime enforcement rather than UI hiding alone.
- **`WorkspaceResilienceController`** — local API controller exposing `GET /api/workspace/connectivity` (for `Reconnect` and `Try again` probes) and `GET /api/workspace/access` (for `Check access` evaluation).
- **`EvaluateAccessQuery`** and **`EvaluateAccessQueryHandler`** — query and handler resolving caller `AccessLevel` for a requested route key against `WorkspacePolicyEvaluator`.
- **`ProbeLocalServiceQuery`** and **`ProbeLocalServiceQueryHandler`** — query and handler checking local database and worker availability and returning per-subsystem readiness (`SectionHealthStatus`).
- **`WorkspacePolicyEvaluator`** — domain service evaluating whether a route supports `Partial` or `ReadOnly` states and returning structured `AccessDecision` values.
- **`LocalHealthRepository`** — local infrastructure adapter probing embedded store and local worker sockets; exact transport protocol is `<TO SUPPLY>`.

### Domain state transitions and proposed production policies

- **Connectivity recovery:** `Loading -> Default` when all subsections succeed; `Loading -> Partial` when at least one of the 12 partial-capable subsections fails while siblings succeed; `Loading -> Error` when the local service fails to respond (`Try again` transitions back to `Loading`); `Any -> Offline` when device connectivity drops (`Reconnect` probes the local host and returns to `Loading` on recovery).
- **Access transitions:** `Loading -> Forbidden` when `AccessDecision` denies route read (`View settings` routes to `/settings`); `Loading -> ReadOnly` on the 11 eligible routes when read access holds without write access (`Check access` re-evaluates `EvaluateAccessQuery`).
- **Dialog transitions:** `Default -> Invalid` on client or server validation error; `Default -> Busy` on valid submit; `Busy -> Closed` on commit; `Busy -> Failed` on disconnect (preserving field values; `Try again` re-enters `Busy`); `Default -> Confirm -> Busy` on confirmation-gated dialogs.
- **Proposed production policies:** Runtime `403` enforcement backing `forbidden` and `read-only`, `> 200 ms` threshold for entering `Busy` / `Loading`, `<= 30 s` timeout into `Error` / `Failed`, and `aria-invalid` / `aria-describedby` error linking remain proposed production policies pending implementation review.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-001`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-002` | `L1-001` | All 39 app pages and 63 dialogs must implement consistent resilience, permission, and recovery behaviors matching `docs/mocks` (`Std8`, `Std7`, `StdForm`, and dialog states), preserving local data and user input on failure. |

## Diagrams

### System context

The workspace owner interacts with the local Life OS workspace host, whose resilience boundary recovers from local service interruptions and enforces owner access rules on the device.

![C4 system context for recovering workspace errors, offline mode, and permissions](diagrams/c4-context.png)

### Containers

The browser UI coordinates cached snapshots, page boundaries, and dialog state while the local API evaluates access policy and probes local worker and database availability over loopback.

![C4 container view for recovering workspace errors, offline mode, and permissions](diagrams/c4-container.png)

### Components

Inside the local API, `WorkspaceAccessMiddleware` protects route handlers, while `WorkspaceResilienceController` dispatches access and connectivity probes through domain evaluators and local health checks.

![C4 component view for recovering workspace errors, offline mode, and permissions](diagrams/c4-component.png)

### Class structure

`PageResilienceBoundary`, `SectionFallbackPanel`, and `ResilientDialogController` model the `Std8`/`Std7`/`StdForm` and dialog state enums, backed by `WorkspaceAccessMiddleware`, `WorkspacePolicyEvaluator`, and `ProbeLocalServiceQueryHandler`.

![Class diagram for recovering workspace errors, offline mode, and permissions](diagrams/class-structure.png)

### Behaviour — page error, offline, and partial recovery

When loading a route, subsection failures on the 12 partial-capable pages isolate degradation to `SectionFallbackPanel` with inline `Retry`, local service loss renders `Error` with `Try again`, and disconnection switches to `Offline · Saved copy` with read-only cache and `Reconnect`.

![Sequence diagram for page error, offline, and partial recovery](diagrams/sequence-handle-page-degradation.png)

### Behaviour — forbidden and read-only access guards

Before rendering protected data or accepting writes, `WorkspaceAccessMiddleware` evaluates caller permissions, rendering `Forbidden` (`Access required` and `View settings`) when read access is denied and `ReadOnly` (`Read only` banner and `Check access`) when writes are blocked.

![Sequence diagram for forbidden and read-only access guards](diagrams/sequence-enforce-access-guards.png)

### Behaviour — dialog validation, busy locking, and disconnect recovery

Across all 63 dialogs, blank or invalid input triggers `Invalid` with field-linked guidance, active submission locks controls in `Busy` against duplicate requests, and a local disconnect transitions to `Failed` while preserving every entered field value for `Try again`.

![Sequence diagram for dialog validation, busy locking, and disconnect recovery](diagrams/sequence-recover-dialog-submission.png)

## Offline and recovery behavior (006)

Retain the live view and unsaved form contents in memory. Do not cache private API bodies in persistent browser storage. Disable edits while disconnected and resume through an access check. Keep validation failure distinct from transport failure. Limit viewer sessions to Today and Calendar.
