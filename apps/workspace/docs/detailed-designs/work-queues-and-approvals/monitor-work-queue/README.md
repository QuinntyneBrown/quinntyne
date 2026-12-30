# Monitor the background work queue

## Overview

Quinntyne Life OS executes long-running local tasks — such as syncing tracked issues, preparing photograph proofs, and generating local portfolio previews — inside a local-first workspace running on loopback (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; job execution, cancellation, and re-queuing run exclusively on the owner's device.

This feature realizes the `/work-queue` route (`pY63oXLYKwAoEWwbJ1ykpb`) within the Work queues, approvals and activity history subsystem (`L1-007`). It displays `Queued`, `Running`, `Paused`, `Completed`, and `Cancelled` background jobs (`Sync tracked issues`, `Prepare Northern light proofs`, and `Generate portfolio preview`), supports cancelling active or queued runs with confirmation of zero external effects, re-queues cancelled or completed jobs, and handles lagging worker telemetry via the `partial` state.

- **background job run** — tracked local execution record with a sequential run number (such as `Run 1008`), job name, worker label (`Local worker`), lifecycle status, and external-effect confirmation notice
- **job cancellation** — owner-initiated abort transitioning a `Queued` or `Running` job into `Cancelled` with explicit confirmation (`Cancelled · No external effects confirmed`) and reclaiming temporary staging files
- **re-queue recovery** — owner action (`Queue again`) on a `Cancelled` or `Completed` job that enqueues a fresh `Queued` run without overwriting prior run history

Under the proposed production policy for `L1-007`, every job enqueue, cancellation, and completion commits an append-only, tamper-evident audit entry recorded on `/activity`. In the current repository baseline, `docs/mocks/pages/work-queue/` (13 states) and `docs/mocks/notifications/work-queue-feedback/` (11 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature forms a vertical slice linking `/work-queue` to the background job store, the local worker coordinator, and the activity audit writer. It introduces zero modal dialogs and links directly to `/automations` (`Manage schedules`) and `/activity` (`View action log`). Concrete UI framework, worker runtime, and storage engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/work-queue/*.html`** — static HTML mock screens covering `default`, job selection tabs (`tab-sync-tracked-issues`, `tab-prepare-northern-light-proofs`, `tab-generate-portfolio-preview`), `cancelled` (`Cancelled · No external effects confirmed` with `Queue again`), `long`, `partial` (`Prepare Northern light proofs unavailable` with `Retry`), and `Std8` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/notifications/work-queue-feedback/*.html`** — static HTML notifications including `cancelled-prepare-northern-light-proofs`, `queued-sync-tracked-issues`, `queued-generate-portfolio-preview`, and `queued-prepare-northern-light-proofs`.

### Proposed frontend components

- **`WorkQueuePage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/work-queue`. It lists job runs with status badges (`Queued`, `Running`, `Paused`, `Complete`, `Cancelled`), renders the selected job's detail panel with `Cancel job` (for active/queued jobs) or `Queue again` (for cancelled/completed jobs), links to `/automations` and `/activity`, and handles `Std8` plus `long` states including `partial` (keeping known job rows readable alongside an inline `Retry` control when live worker telemetry lags).
- **`WorkQueueApiClient`** — proposed typed loopback client calling `GET /api/work-queue`, `POST /api/work-queue/{runId}/cancel`, and `POST /api/work-queue/{runId}/requeue`, emitting matching `cancelled-*` and `queued-*` notifications.

### Proposed backend and domain types

- **`WorkQueueController`** — proposed loopback API controller exposing queue inspection, job cancellation, and job re-queuing with loopback host/origin enforcement and owner write authorization.
- **`GetWorkQueueQuery` and `GetWorkQueueQueryHandler`** — proposed query and handler combining persisted job run records from `IWorkQueueStore` with live telemetry from `ILocalWorkerClient`. When live worker telemetry lags or times out, the handler returns `WorkQueueSnapshot` with `TelemetryStatus = Unavailable` so known job entries stay readable with a localized `Retry` action (`partial` state).
- **`CancelJobCommand` and `CancelJobCommandHandler`** — proposed command and handler loading the `BackgroundJobRun`, applying `Cancel()`, signalling `ILocalWorkerClient` to abort execution and reclaim staging files, persisting the `Cancelled` state with `ExternalEffectsConfirmed = false`, and appending an audit event to `/activity`.
- **`RequeueJobCommand` and `RequeueJobCommandHandler`** — proposed command and handler verifying that the referenced `BackgroundJobRun` is `Cancelled` or `Completed`, calling `CreateRequeueRun()` to create a new `Queued` run with a new `RunNumber`, persisting it, signalling `ILocalWorkerClient`, and appending an audit event.
- **`BackgroundJobRun`** — proposed domain aggregate holding `RunId`, `RunNumber`, `JobKey`, `Title`, `WorkerLabel`, `Status`, `ExternalEffectsConfirmed`, `QueuedAt`, and `FinishedAt`, enforcing valid transitions across `Queued`, `Running`, `Paused`, `Completed`, and `Cancelled`.
- **`JobRunStatus` and `WorkerTelemetryStatus`** — proposed enumerations (`Queued`, `Running`, `Paused`, `Completed`, `Cancelled`; `Healthy`, `Unavailable`).
- **`IWorkQueueStore`, `ILocalWorkerClient`, and `IActivityAuditWriter`** — proposed persistence, worker IPC, and audit ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-020` | `L1-007` | `/work-queue` (`pY63oXLYKwAoEWwbJ1ykpb`) must display queued, running, paused, completed, and cancelled background jobs (`Sync tracked issues`, `Prepare Northern light proofs`, `Generate portfolio preview`) with cancellation and re-queue recovery. |

## Diagrams

### System context

The workspace owner monitors, cancels, and re-queues local background jobs inside Quinntyne Life OS on loopback. Jobs execute locally with zero unapproved external side effects and zero workspace backend exposure on public static websites.

![C4 system context for monitoring the background work queue](diagrams/c4-context.png)

### Containers

The `/work-queue` slice connects the Life OS Workspace App to the Local Workspace API over loopback, combining persisted job records in the Local Workspace Store with live status from the Local Work Queue Runner.

![C4 container view for monitoring the background work queue](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `WorkQueueController` dispatches reads, cancellations, and re-queues to handlers operating on `BackgroundJobRun`, isolating lagging telemetry from `LocalWorkerClient` into a `partial` response while persisting runs through `WorkQueueStore` and recording events through `ActivityAuditWriter`.

![C4 component view for monitoring the background work queue](diagrams/c4-component.png)

### Class structure

`BackgroundJobRun` enforces lifecycle transitions over `JobRunStatus` via `Cancel()` and `CreateRequeueRun()`, while `WorkQueueSnapshot` wraps job entries alongside `WorkerTelemetryStatus` to model `partial` degradation cleanly.

![Class diagram for monitoring the background work queue](diagrams/class-structure.png)

### Behaviour — cancel an active or queued job and re-queue recovery

Cancelling a queued or running job aborts worker execution, persists `Cancelled · No external effects confirmed`, and emits `cancelled-*`; clicking `Queue again` on a cancelled or completed job creates a fresh queued run and emits `queued-*`.

![Sequence diagram for cancelling and re-queuing a background job](diagrams/sequence-cancel-and-requeue-job.png)

### Behaviour — monitor work queue and handle lagging worker telemetry

Loading `/work-queue` merges persisted job runs with live worker telemetry. When worker telemetry lags (`partial`), known job entries remain readable alongside an inline `Retry` control, while `offline`, `forbidden`, and `error` render standard recovery states.

![Sequence diagram for monitoring the work queue with partial worker telemetry](diagrams/sequence-monitor-queue-with-partial-telemetry.png)

## Execution and review (022–024)

A timer evaluates Toronto schedules on the local host. Store the last occurrence date to prevent duplicate dispatch. Jobs advance through queued and running states. Recheck paused bots and job cancellation at every step. Local search is the only automatic capability. Other work becomes a review item. Approval records the decision without executing external actions.
