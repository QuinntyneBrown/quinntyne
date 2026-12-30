# Schedule bot automations

## Overview

Quinntyne Life OS lets the workspace owner schedule recurring individual-bot work in `America/Toronto` time inside the local-first loopback workspace (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; schedule persistence, pause/resume transitions, and manual job queuing run exclusively inside the local workspace host.

This feature realizes the `/automations` route (`mnUEAFEhmb3dtzyN1QzpAV`) within the AI bots, conversations and automation subsystem (`L1-006`). It lists recurring single-bot automations (such as `Prepare a contact sheet` for `Shutter` and `Summarize repository changes` for `Quinntyne`), supports pausing and resuming schedules, triggers manual single-run execution (`Run once`) onto `/work-queue`, and creates validated schedules via `new-schedule`.

- **automation schedule** — recurring local job definition binding one configured bot (`Quinntyne` or `Shutter`), purpose and instructions, cadence (`Weekly`, `Daily`, or `Monthly`), and `America/Toronto` run time
- **manual single run** — one-off execution request initiated by `Run once` on an active schedule that queues a tracked background job on `/work-queue` without altering the recurring cadence
- **schedule pause state** — reversible suspension (`Active` or `Paused`) halting future automatic triggers while preserving the schedule configuration

Under the proposed production policy for `L1-006`, scheduled bot runs execute strictly within configured capability limits, enforce explicit owner approval on `/review` before external or destructive side effects, and emit auditable execution records on `/activity`. In the current repository baseline, `docs/mocks/pages/automations/` (9 states), `docs/mocks/dialogs/new-schedule/` (5 states including `scroll`), and `docs/mocks/notifications/automations-feedback/` (9 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature is a vertical slice connecting `/automations` and the `new-schedule` modal to the automation schedule store, the background work-queue enqueuer, and the activity audit writer. Concrete UI framework, local scheduler engine, and storage engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/automations/*.html`** — static HTML mock screens covering `default`, `paused`, `long`, and `Std7` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/dialogs/new-schedule/*.html`** — static HTML modal mocks for `default`, `busy`, `invalid` (`Enter a value for purpose and instructions.`), `failed`, and `scroll`.
- **`docs/mocks/notifications/automations-feedback/*.html`** — static HTML notifications including `schedule-saved` and `schedule-updated`.

### Proposed frontend components

- **`AutomationsPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/automations`. It lists schedules with bot name, cadence, Toronto time, `Pause`/`Resume` toggle, and `Run once` action, provides the `New schedule` trigger and navigation links to `/work-queue`, `/activity`, and `/meetings` (`Manage multi-bot meetings`), and renders `Std7` plus `long` resilience views (`loading`, `empty`, `error` with `Try again`, `offline` with `Offline · Saved copy` and disabled mutations, `forbidden`, and `edge`).
- **`NewScheduleDialog`** — proposed scrollable modal component implementing `new-schedule` (`Purpose and instructions`, `Bot` [`Quinntyne` or `Shutter`], `Repeat` [`Weekly`, `Daily`, or `Monthly`], and `Toronto time`). It blocks duplicate submissions in `busy`, links field errors in `invalid`, retains entered form values with `Try again` in `failed`, and supports internal scrolling (`scroll`) across XS–XL viewports.
- **`AutomationsApiClient`** — proposed typed loopback client calling `GET /api/automations`, `POST /api/automations`, `POST /api/automations/{id}/toggle-pause`, and `POST /api/automations/{id}/run-once`, emitting `schedule-saved`, `schedule-updated`, and run-queued confirmation feedback.

### Proposed backend and domain types

- **`AutomationsController`** — proposed loopback API controller exposing schedule listing, creation, pause/resume toggling, and manual single-run queuing with loopback host/origin enforcement and owner write authorization.
- **`CreateAutomationScheduleCommand` and `CreateAutomationScheduleCommandHandler`** — proposed command and handler validating required fields (`PurposeAndInstructions`, existing non-deleted `BotId`, valid `RepeatCadence`, valid `HH:mm` time in `America/Toronto`), creating an `AutomationSchedule`, persisting it via `IAutomationScheduleStore`, and appending an audit event.
- **`ToggleAutomationPauseCommand` and `ToggleAutomationPauseCommandHandler`** — proposed command and handler transitioning `AutomationSchedule` between `Active` and `Paused` and saving the updated state.
- **`RunAutomationOnceCommand` and `RunAutomationOnceCommandHandler`** — proposed command and handler verifying that the schedule and assigned bot are `Active`, enqueuing a single background job via `IWorkQueueEnqueuer` visible on `/work-queue`, and emitting an audit event on `/activity`.
- **`AutomationSchedule`** — proposed domain aggregate holding `ScheduleId`, `PurposeAndInstructions`, `BotId`, `BotName`, `Cadence`, `TorontoLocalTime`, `TimeZoneId` (`America/Toronto`), `Status`, and `NextRunAt`, exposing `Create(...)`, `Pause()`, `Resume()`, and `CreateManualRunRequest()`.
- **`RepeatCadence` and `ScheduleStatus`** — proposed enumerations (`Weekly`, `Daily`, `Monthly`; `Active`, `Paused`).
- **`IAutomationScheduleStore`, `IBotStatusReader`, `IWorkQueueEnqueuer`, and `IActivityAuditWriter`** — proposed persistence, bot status, work-queue handoff, and audit ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-018` | `L1-006` | `/automations` (`mnUEAFEhmb3dtzyN1QzpAV`) must list scheduled bot automations, support pausing/resuming, manual single-run execution (`Run once`), and validated schedule creation in Toronto time. |

## Diagrams

### System context

The workspace owner creates, pauses, resumes, and manually triggers scheduled single-bot automations inside Quinntyne Life OS on loopback. Scheduled and manual runs remain bounded by the local workspace host and never expose a workspace backend on public static sites.

![C4 system context for scheduling bot automations](diagrams/c4-context.png)

### Containers

The `/automations` slice connects the Life OS Workspace App to the Local Workspace API over loopback, persisting schedules in the Local Workspace Store and dispatching manual or scheduled job runs to the Local Work Queue Runner.

![C4 container view for scheduling bot automations](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `AutomationsController` dispatches schedule creation, pause/resume toggles, and single-run triggers to dedicated handlers operating on `AutomationSchedule`, checking bot readiness via `BotStatusReader`, and queuing runs onto `/work-queue` through `WorkQueueEnqueuer`.

![C4 component view for scheduling bot automations](diagrams/c4-component.png)

### Class structure

`AutomationSchedule` holds `RepeatCadence` and `ScheduleStatus`, enforces `America/Toronto` time validation in `Create(...)`, and generates a `QueuedJobRequest` on `CreateManualRunRequest()` for `IWorkQueueEnqueuer`.

![Class diagram for scheduling bot automations](diagrams/class-structure.png)

### Behaviour — create a validated automation schedule in Toronto time

Submitting `new-schedule` validates `Purpose and instructions`, `Bot`, `Repeat`, and `Toronto time`, blocks missing fields with linked field errors (`invalid`), persists the schedule with `schedule-saved`, and preserves entered values on `failed`.

![Sequence diagram for creating a validated automation schedule](diagrams/sequence-create-automation-schedule.png)

### Behaviour — toggle schedule pause/resume and trigger manual single run

Toggling pause or resume transitions the schedule between `Active` and `Paused` with `schedule-updated`; activating `Run once` on an active schedule queues a single run onto `/work-queue` with confirmation feedback while rejecting paused bots or unreachable local services cleanly.

![Sequence diagram for toggling schedule pause/resume and triggering manual single run](diagrams/sequence-toggle-and-run-automation-once.png)

## Local execution (018–022)

Use protected bot profiles and message snapshots keyed by immutable bot ID. Check paused and deleted flags before dispatch. Offline retrieval ranks sentences from intentionally attached references and the current bot profile only. No tool execution, private record indexing or outbound requests. Removing a bot clears its profile and invalidates scheduled work while preserving authorship on earlier messages.
