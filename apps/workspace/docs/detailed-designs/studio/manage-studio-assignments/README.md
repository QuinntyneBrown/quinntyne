# Manage studio assignments

## Overview

Quinntyne Life OS operates a local-first photography studio pipeline on the owner's machine. This feature covers the `/studio` route (`oLr5tSPueWc4xTwavfntKU`) in the Studio subsystem (`L1-011`). The feature lists active photography assignments by pipeline stage, captures new client enquiries locally, and routes the owner to shoot preparation, estimates, and client delivery workflows.

Local domain terms used in this document carry the following meanings:

- **studio assignment** — photography commission progressing through enquiry, estimate, booking, and proofing stages
- **pipeline stage** — discrete lifecycle state (`Enquiry`, `Estimate`, `Booked`, or `Proofing`) governing available studio actions
- **client enquiry** — initial studio intake record capturing client organization, contact person, email address, assignment title, and brief
- **next-steps panel** — secondary summary block listing pending studio follow-ups such as estimate confirmation, estimate preparation, and call-sheet review

Assignments move linearly through four domain states: `Enquiry`, `Estimate`, `Booked`, and `Proofing`. Sample local records illustrate all four stages (`Pine & Press` in `Enquiry`, `Oak Studio` in `Estimate`, `Mira James` in `Booked`, and `Vale Editions` in `Proofing`). The route runs solely against the local workspace host and transmits no client data to external services.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. All components, controllers, commands, handlers, repositories, and entities below are proposed design types rather than implemented symbols. Persistence engine selection remains `<TO SUPPLY>`.

### Frontend proposed types

- **`StudioPage`** — proposed UI page component for `/studio`. It renders the stage filter tabs (`All work`, `Enquiry`, `Estimate`, `Booked`, `Proofing`), assignment list cards, the `Next steps` summary panel, and cross-route navigation links (`/shoot`, `/estimates`, `/delivery`, `/clients`, `/rights`, `/photography`, `/calendar`, and `/chat` via `Ask Shutter`). It handles all `Std8` resilience states (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`, `partial`), plus `no-results` and `long` list pagination or virtualization.
- **`NewEnquiryDialog`** — proposed modal dialog component (`new-enquiry`) collecting `Client or studio`, `Contact`, `Email`, `Assignment`, and `Brief`. It enforces `default`, `busy`, `invalid`, `failed`, and `scroll` states, blocks duplicate submissions while `busy`, displays field-linked errors on `invalid`, and preserves user input with `Try again` on `failed`.
- **`StudioApiClient`** — proposed typed loopback HTTP client calling `/api/studio/assignments`, `/api/studio/next-steps`, and `/api/studio/enquiries`.

### Backend proposed types

- **`StudioController`** — proposed loopback API controller exposing `GET /api/studio/assignments`, `GET /api/studio/next-steps`, and `POST /api/studio/enquiries`. It enforces owner access rules (`403` for `forbidden` state) and returns typed responses or structured validation errors.
- **`ListStudioAssignmentsQuery` and `ListStudioAssignmentsQueryHandler`** — proposed query pair loading assignments filtered by optional `AssignmentStage`. When the filter matches zero records, the handler returns an empty filtered collection so the UI displays `no-results` with filter recovery rather than the global `empty` state.
- **`GetStudioNextStepsQuery` and `GetStudioNextStepsQueryHandler`** — proposed query pair retrieving pending follow-up actions independently of the assignment list so a next-steps worker failure degrades only the `Next steps` panel (`partial` state with inline `Retry`).
- **`CreateEnquiryCommand` and `CreateEnquiryCommandHandler`** — proposed command pair validating required fields (`Client or studio`, `Contact`, `Email`, `Assignment`, `Brief`) and RFC email syntax, creating a new `StudioAssignment` in `Enquiry` stage, and persisting it locally.
- **`StudioAssignment`** — proposed domain aggregate holding `AssignmentId`, `ClientName`, `ContactName`, `ContactEmail`, `Title`, `Brief`, `ScheduledSlot`, and `Stage` (`AssignmentStage`). Its factory method `CreateEnquiry(...)` enforces nonblank fields and valid email format before setting `Stage = Enquiry`.
- **`AssignmentStage`** — proposed enumeration of `Enquiry`, `Estimate`, `Booked`, and `Proofing`.
- **`IStudioAssignmentRepository`** — proposed repository contract backed by `LocalWorkspaceStore` for transactional local persistence.

### Resilience and policy behavior

- On `error`, `StudioPage` confirms saved work remains on the local device and exposes `Try again`.
- On `offline`, `StudioPage` displays the `Offline · Saved copy` banner, disables `New enquiry`, and exposes `Reconnect`.
- On `partial`, `StudioPage` keeps the assignment list usable while rendering `Next steps unavailable` with a scoped `Retry` control.
- On `forbidden`, `StudioController` returns `403` with zero payload data and `StudioPage` renders `Access required` with `View settings`.
- `[Proposed production policy]` Every created enquiry shall emit an append-only audit entry to `/activity`, and local studio records shall be encrypted at rest.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-011`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-030` | `L1-011` | `/studio` (`oLr5tSPueWc4xTwavfntKU`) must manage photography assignments across `All work`, `Enquiry`, `Estimate`, `Booked`, and `Proofing` stages (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`) and capture new enquiries. |

## Diagrams

### System context

The workspace owner manages the photography studio pipeline inside Quinntyne Life OS on the local machine without transmitting client enquiries to external systems.

![C4 system context for managing studio assignments](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` communicates over loopback HTTPS or HTTP with `Local Workspace API`, which reads and writes assignments in `Local Workspace Store`.

![C4 container view for managing studio assignments](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `StudioController` dispatches stage queries, next-steps queries, and enquiry creation commands to dedicated handlers operating on `StudioAssignment`.

![C4 component view for managing studio assignments](diagrams/c4-component.png)

### Class structure

`CreateEnquiryCommandHandler` and `ListStudioAssignmentsQueryHandler` operate through `IStudioAssignmentRepository` on `StudioAssignment`, which owns `AssignmentStage` and `NextStepSummary` projections.

![Class diagram for managing studio assignments](diagrams/class-structure.png)

### Behaviour — filter pipeline and recover from partial failure

`StudioPage` loads assignments by stage tab and fetches the `Next steps` panel independently so a partial worker failure preserves the pipeline list and offers inline `Retry`.

![Sequence diagram for filtering studio pipeline and handling partial failure](diagrams/sequence-filter-pipeline.png)

### Behaviour — capture new client enquiry

`NewEnquiryDialog` blocks duplicate clicks while `busy`, validates required fields and email format against `L2-030`, preserves typed values on local persistence failure, and records a new `Enquiry` assignment on success.

![Sequence diagram for capturing a new client enquiry](diagrams/sequence-create-enquiry.png)

## Assignment persistence (034)

Store each assignment as an authenticated, encrypted SQLite document with a generated ID and revision counter. Read the latest document on each command. The service validates client fields and controls stage changes. Filter by stage in the browser and pass the assignment ID in workflow links.
