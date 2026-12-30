# Manage shoot booking

## Overview

A photography shoot in Quinntyne Life OS progresses from an active estimate to confirmed booking and then to client proofing. This feature covers the `/shoot` route (`u7BeHtQjpaztDGZTZFCGeB`) in the Studio subsystem (`L1-011`). The feature presents shoot details for selected clients (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`), edits call sheets, tracks preparation tasks, confirms bookings once an estimate acceptance is on record (`ready`), and transitions completed shoots to proofing.

Local domain terms used in this document carry the following meanings:

- **call sheet** — structured shoot schedule containing assignment title, date, Toronto time (`America/Toronto`), location, and creative brief
- **preparation task** — checkable pre-shoot checklist item tied to one shoot (such as confirming location, sharing shot list, or verifying release forms)
- **booking confirmation** — explicit owner transition moving a shoot with an accepted quote (`ready`) into the `Booked` stage
- **proofing transition** — owner action moving a completed `Booked` shoot into the `Proofing` stage

Domain transitions follow strict stage guards: a shoot in `Estimate` becomes `ReadyForBooking` only after signed quote acceptance is recorded on `/estimates`; `Confirm booking` transitions `ReadyForBooking` to `Booked`; and `Complete shoot` transitions `Booked` to `Proofing`. All records persist locally without sending external client notifications.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, command, handler, repository, and domain model below is a proposed design type rather than implemented source code. Exact local database engine selection remains `<TO SUPPLY>`.

### Frontend proposed types

- **`ShootPage`** — proposed page component for `/shoot`. It provides the client switcher (`Oak Studio`, `pine`, `vale`, `mira`), call-sheet summary card, checkable preparation task list, client summary links (`/studio`, `/estimates`, `/clients`, `/delivery`, `/rights`, `/photography`), and stage-specific primary actions (`Review estimate`, `Confirm booking` in `ready` state, or `Complete shoot` in `Booked` state). It implements `Std8` resilience states plus `read-only` mode, where call-sheet editing, task creation, task toggling, proofing transition, and booking confirmation are disabled with the owner-only banner.
- **`EditCallSheetDialog`** — proposed dialog (`edit-call-sheet`) editing `Assignment`, `Date`, `Time in Toronto`, `Location`, and `Brief` across `default`, `busy`, `invalid`, `failed`, and `scroll` states, emitting notification `call-sheet-saved` on success.
- **`ConfirmBookingDialog`** — proposed dialog (`confirm-booking`) verifying `Assignment`, `Date`, `Time in Toronto`, `Location`, and `Brief` before booking confirmation across `default`, `busy`, `invalid`, `failed`, and `scroll` states, emitting `booking-confirmed` on success.
- **`AddShootTaskDialog`** — proposed dialog (`add-task`) capturing required field `Task` across `default`, `busy`, `invalid`, and `failed` states, emitting `task-added` on success.
- **`ShootApiClient`** — proposed typed loopback HTTP client calling `/api/shoots/{shootId}` endpoints.

### Backend proposed types

- **`ShootsController`** — proposed loopback controller exposing `GET /api/shoots/{shootId}`, `PUT /api/shoots/{shootId}/call-sheet`, `POST /api/shoots/{shootId}/tasks`, `PATCH /api/shoots/{shootId}/tasks/{taskId}`, `POST /api/shoots/{shootId}/confirm-booking`, and `POST /api/shoots/{shootId}/move-to-proofing`. It verifies owner write permission before every mutation and returns `403` when the workspace is in `read-only` or `forbidden` state.
- **`UpdateCallSheetCommand` and `UpdateCallSheetCommandHandler`** — proposed command pair validating required call-sheet fields and persisting updated schedule details.
- **`AddPrepTaskCommand` and `AddPrepTaskCommandHandler`** — proposed command pair rejecting blank `Task` labels and appending a new `PrepTask` in `Open` state.
- **`ConfirmBookingCommand` and `ConfirmBookingCommandHandler`** — proposed command pair verifying that the shoot's quote is accepted (`ShootStage.ReadyForBooking`), validating final call-sheet details, transitioning the shoot to `Booked`, and persisting the updated aggregate.
- **`MoveShootToProofingCommand` and `MoveShootToProofingCommandHandler`** — proposed command pair verifying the shoot is `Booked`, transitioning `Stage` to `Proofing`, and emitting `shoot-moved-to-proofing`.
- **`Shoot`** — proposed domain aggregate holding `ShootId`, `ClientId`, `Stage` (`ShootStage`), `QuoteAccepted`, `CallSheet`, and `Tasks` (`List<PrepTask>`). Methods `UpdateCallSheet(...)`, `AddTask(...)`, `ConfirmBooking(...)`, and `MoveToProofing()` enforce invariants and state transitions.
- **`CallSheet`** — proposed value object holding `Assignment`, `Date`, `TimeInToronto`, `Location`, and `Brief`.
- **`PrepTask`** — proposed entity holding `TaskId`, `Title`, and `Status` (`PrepTaskStatus`: `Open`, `Completed`).
- **`ShootStage`** — proposed enumeration of `Enquiry`, `Estimate`, `ReadyForBooking`, `Booked`, and `Proofing`.
- **`IShootRepository`** — proposed persistence contract backed by `LocalWorkspaceStore`.

### Resilience and policy behavior

- On `invalid`, dialogs display field-linked validation errors and mutate zero stored fields.
- On `failed`, dialogs preserve all entered values and offer `Try again`; while `busy`, duplicate submissions are blocked.
- On `partial`, healthy shoot panels stay interactive while an unavailable subsection displays an inline `Retry` notice.
- On `read-only`, `ShootPage` disables all editing, task creation, proofing transition, and booking confirmation controls, and `ShootsController` rejects direct write requests with `403`.
- `[Proposed production policy]` Every call-sheet edit, booking confirmation, and proofing transition shall append an immutable audit event to `/activity`.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-011`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-031` | `L1-011` | `/shoot` (`u7BeHtQjpaztDGZTZFCGeB`) must manage shoot details (`Oak Studio`, `pine`, `vale`, `mira`), call sheets, preparation tasks, proofing transition, and booking confirmation once a quote is accepted (`ready`). |

## Diagrams

### System context

The workspace owner manages shoot call sheets, preparation checklists, booking confirmation, and proofing transitions locally inside Quinntyne Life OS.

![C4 system context for managing shoot booking](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` invokes `Local Workspace API` over loopback, and `Local Workspace API` persists shoot aggregates and preparation tasks in `Local Workspace Store`.

![C4 container view for managing shoot booking](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `ShootsController` enforces owner write permissions and routes call-sheet, task, booking, and proofing commands to handlers acting on `Shoot`.

![C4 component view for managing shoot booking](diagrams/c4-component.png)

### Class structure

`Shoot` composes `CallSheet` and `PrepTask` items, tracks `ShootStage`, and accepts validated mutations from the four command handlers through `IShootRepository`.

![Class diagram for managing shoot booking](diagrams/class-structure.png)

### Behaviour — edit call sheet and add preparation task

`ShootPage` and its dialogs validate required fields for `edit-call-sheet` and `add-task`, reject writes when `read-only`, preserve inputs on failure, and emit `call-sheet-saved` or `task-added`.

![Sequence diagram for editing a call sheet and adding a preparation task](diagrams/sequence-edit-call-sheet-and-tasks.png)

### Behaviour — confirm booking and transition to proofing

Once a quote is accepted (`ready`), `ConfirmBookingDialog` transitions `Shoot` to `Booked` (`booking-confirmed`); later, `Complete shoot` transitions `Booked` to `Proofing` (`shoot-moved-to-proofing`), blocking invalid or unauthorized transitions.

![Sequence diagram for confirming booking and moving a shoot to proofing](diagrams/sequence-confirm-booking-and-proofing.png)

## Assignment commands (035)

Check acceptance and stage server-side before confirming a booking. Preserve call sheet fields and prep items in the assignment. A process-level read-only option blocks writes before dispatch and disables shoot controls. Only booked work can move to proofing.
