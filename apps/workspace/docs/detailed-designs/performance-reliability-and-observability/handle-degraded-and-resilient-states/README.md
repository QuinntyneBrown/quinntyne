# Handle degraded and resilient states

## Overview

Quinntyne Life OS exposes `39` workspace routes and `63` interactive dialogs that read local data, run background jobs, and optionally invoke external sync integrations.

Key terms used in this slice:

- **standardized resilience state** — uniform UI failure, permission, or progress state defined in `docs/mocks` (`Std8`, `Std7`, `StdForm`, and dialog `busy`, `invalid`, `failed`, `no-results`, `scroll`, and `confirm`) that preserves local work and offers explicit recovery
- **panel isolation** — page composition boundary applied across the `12` partial-capable routes so one failing data provider degrades only its own panel while sibling panels remain interactive

This feature sits in the performance, reliability, and observability subsystem (`L1-019`) and fulfills `L2-071`. In the approved mock baseline, every workspace route and dialog implements its standardized resilience states, keeps `100%` of user-entered form values intact across `invalid` and `failed` submissions, isolates failures on `partial`-capable routes (`/today`, `/calendar`, `/business`, `/project`, `/studio`, `/shoot`, `/bot-profile`, `/meeting-room`, `/work-queue`, `/sites`, `/settings`, `/health`), and keeps local data readable in `offline` mode while showing offline guidance for external sync actions.

The proposed production policy in `L2-071` adds two timing safeguards for review: any operation exceeding `200 ms` displays `loading`, `busy`, or `submitting` feedback and disables duplicate mutation triggers, and any hung operation times out cleanly within `<= 30 s` (or the job's declared budget) into a recoverable `error` or `failed` state rather than spinning indefinitely.

## Description

This vertical slice spans the workspace page shell, form/dialog state machine, mutation timeout guard, local read cache, and backend provider aggregation boundaries.

**Implemented prototype artifacts**

- **`docs/mocks/pages/*/{loading,empty,error,offline,forbidden,edge,partial,read-only,invalid,submitting,success}.html`** — static HTML page states covering all `39` workspace routes (`Std8`, `Std7`, `StdForm`), including `aria-busy="true"` + `.ghosting` + `inert` for `loading`, `role="alert"` + `Try again` for `error`, `Offline · Saved copy` + `Reconnect` for `offline`, and scoped `.feedback` panels with `Retry` for the `12` `partial`-capable pages.
- **`docs/mocks/dialogs/*/{default,busy,invalid,failed,no-results,scroll,confirm}.html`** — static HTML states across all `63` dialogs, exemplified by `docs/mocks/dialogs/add-a-task/failed.html` (`Could not finish this action`, `Try again`, preserving `value="Confirm the lighting rental"`) and `docs/mocks/dialogs/search-workspace/no-results.html` (`No matches`, `Clear search`).
- **`docs/mocks/assets/mock.js`** — client-side review runtime enforcing modal focus trapping, `Escape` dismissal, focus restoration to `#launch-*` triggers, and Enter-key blank-input transition to `invalid`.

**Proposed production types and components**

- **`ResilientPageContainer` and `PageResilienceState`** — frontend route wrapper managing page transitions across `Loading`, `Default`, `Empty`, `Partial`, `Offline`, `Error`, `Forbidden`, and `ReadOnly`. It renders layout-preserving skeleton placeholders during `Loading` (`> 200 ms` `[Proposed production policy]`), exposes `Try again` on `Error`, and blocks mutating controls in `Offline` and `ReadOnly`.
- **`PanelIsolationBoundary` and `PanelFetchResult`** — frontend and backend panel coordinator for the `12` `partial`-capable routes. Each panel loads through an independent `IPanelDataProvider` call; if one provider fails or times out, only that panel enters `PanelHealthState.Degraded` with a scoped unavailable notice and `Retry` button while healthy panels render `PanelHealthState.Ready`.
- **`FormResilienceController` and `DialogSubmissionState`** — frontend state machine governing all `63` dialogs and `StdForm` routes (`/documents`, `/chat`, `/new-bot`, `/schedule`, `/page-editor`, `/release`, `/new-site`). State transitions follow `Idle -> Validating -> Invalid` (field errors linked, `100%` input preserved) or `Idle -> Validating -> Submitting -> Busy` (entered at `> 200 ms`, duplicate clicks disabled) `-> Succeeded | Failed` (backend write error or `> 30 s` timeout, `100%` draft values retained in `FormDraftBuffer` with `Try again` and edit controls enabled).
- **`MutationGuard`** — `[Proposed production policy]` client-side execution guard pairing a `200 ms` busy-threshold timer, an in-flight idempotency lock that blocks duplicate triggers, and an `AbortController` deadline set to `30 s` (or the job's declared budget).
- **`ConnectivityMonitor` and `LocalReadCache`** — local connectivity detector and read-through cache. When external network connectivity drops (`ConnectivityState.Offline`), local workspace routes continue serving cached local data read-only while external sync controls display `offline` guidance and `Reconnect`.
- **`WorkspaceCompositionController` and `ResilienceErrorMapper`** — loopback API controller and error translator mapping partial provider failures into structured multi-panel responses (`200 OK` with per-panel status envelopes) and mapping write failures or timeouts into typed `ProblemDetails` payloads without losing client draft state.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-071` | `L1-019` | All 39 app routes and 63 dialogs must faithfully implement their standardized resilience states (`Std8`, `Std7`, `StdForm`, and dialog `busy`/`invalid`/`failed`/`no-results`/`scroll`/`confirm`) so partial or total failures never leave the workspace broken or discard user input. **`[Proposed production policy]`** Operations exceeding `200ms` must display `loading`/`busy`/`submitting` indicators and disable duplicate mutation triggers; hung operations must time out cleanly within `<= 30s` (or the job's declared budget) into a recoverable `error`/`failed` state rather than spinning indefinitely. In `offline` mode, locally cached read views must remain accessible while network-dependent sync actions indicate offline status cleanly. In `partial` states (`/today`, `/calendar`, `/business`, `/project`, `/studio`, `/shoot`, `/bot-profile`, `/meeting-room`, `/work-queue`, `/sites`, `/settings`, `/health`), healthy panels must remain interactive alongside a scoped error/retry notice for the degraded panel. Failed or invalid submissions must retain 100% of user-entered form values. |

## Diagrams

### System context

The workspace owner interacts with all `39` routes and `63` dialogs of the local Life OS workspace, which isolates local persistence from optional external sync providers so offline disconnects, hung calls, and partial failures degrade cleanly.

![C4 system context for handling degraded and resilient states](diagrams/c4-context.png)

### Containers

The Life OS single-page application maintains a local read cache and mutation guard while communicating over loopback with the local workspace API, which isolates local database reads from optional external sync connectors.

![C4 container view for handling degraded and resilient states](diagrams/c4-container.png)

### Components

Inside the workspace SPA and loopback API, `ResilientPageContainer`, `PanelIsolationBoundary`, `FormResilienceController`, and `MutationGuard` coordinate with `WorkspaceCompositionController`, `IPanelDataProvider` instances, and `ResilienceErrorMapper`.

![C4 component view for handling degraded and resilient states](diagrams/c4-component.png)

### Class structure

`FormResilienceController` uses `MutationGuard` and `FormDraftBuffer` to manage `DialogSubmissionState` transitions without losing user input, while `ResilientPageContainer` composes `PanelIsolationBoundary` instances and `ConnectivityMonitor`.

![Class diagram for handling degraded and resilient states](diagrams/class-structure.png)

### Behaviour — mutation busy threshold, timeout abort, and input-preserving failure recovery

Submitting a dialog or `StdForm` route validates fields first (`invalid`), enters `busy`/`submitting` after `200 ms` while locking duplicate clicks, and aborts cleanly into `failed` on backend write failure or after `30 s` timeout while retaining `100%` of user-entered form values (`L2-071`).

![Sequence diagram for mutation busy threshold, timeout abort, and input-preserving recovery](diagrams/sequence-mutation-busy-timeout-and-retry.png)

### Behaviour — partial panel degradation and scoped retry

Loading a `partial`-capable route such as `/today`, `/business`, `/project`, or `/health` isolates each panel provider so a failing panel displays a scoped degraded notice with `Retry` while healthy panels remain interactive (`L2-071`).

![Sequence diagram for partial panel degradation and scoped retry](diagrams/sequence-partial-panel-degradation.png)

### Behaviour — offline cached read mode and sync action guard

When external network connectivity is lost, `ConnectivityMonitor` activates `Offline · Saved copy`, local routes remain readable from `LocalReadCache`, and external sync actions display offline guidance without crashing (`L2-071`).

![Sequence diagram for offline cached read mode and sync action guard](diagrams/sequence-offline-cached-read-and-sync-guard.png)

## Browser recovery (075)

Bound local fetch duration, lock active submissions and keep the original form mounted on failures. When the API is unreachable, display retry controls with the retained editor. Do not retry writes automatically.
