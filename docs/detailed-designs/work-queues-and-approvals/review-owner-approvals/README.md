# Review owner approvals

## Overview

Quinntyne Life OS routes proposed bot actions and sensitive draft changes through a single owner approval inbox inside the local-first loopback workspace (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; approval decisions record locally and never trigger silent outbound emails or remote publications.

This feature realizes the `/review` route (`surRVT5ZqVZBUrioFaHCPw`) within the Work queues, approvals and activity history subsystem (`L1-007`). It lists pending owner decisions (`Review six landscape selects` and `Confirm quote for Oak Studio`), tracks `read`, `unread`, and `decided` states, gates every approval behind the `approve-this-change` confirmation dialog, and handles decline decisions and failure recovery without recording unintended approvals.

- **approval request** — pending workspace decision item specifying the requesting bot, exact proposed local change, inspection link (such as `/collection`), read state (`Unread` or `Read`), and decision state (`Pending`, `Approved`, or `Declined`)
- **approval confirmation gate** — mandatory modal dialog (`approve-this-change`) opened by `Approve once` that records a local decision only after explicit confirmation and emits zero separate outbound emails
- **read state tracker** — inbox state toggle (`Mark all as read` and `Mark all as unread`) separating seen requests (`read`) from unseen requests (`unread`) without altering `Pending` decision status

Under the proposed production policy for `L1-007`, every approval and decline decision commits an append-only, tamper-evident audit entry recorded on `/activity`. In the current repository baseline, `docs/mocks/pages/review/` (13 states), `docs/mocks/dialogs/approve-this-change/` (3 states), and `docs/mocks/notifications/review-feedback/` (10 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature forms a vertical slice from the `/review` inbox and confirmation modal to the approval decision handlers, approval store, and activity audit log. Concrete UI framework and persistence engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/review/*.html`** — static HTML mock screens covering `default`, `review-six-landscape-selects`, `confirm-quote-for-oak-studio`, `decided`, `read`, `unread`, `long`, and `Std7` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/dialogs/approve-this-change/*.html`** — confirmation modal mocks (`default`, `busy`, `failed`; `invalid` not applicable because zero editable fields exist).
- **`docs/mocks/notifications/review-feedback/*.html`** — static HTML notifications including `approved-review-six-landscape-selects`, `declined-review-six-landscape-selects`, and `declined-confirm-quote-for-oak-studio`.

### Proposed frontend components

- **`ReviewInboxPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/review`. It displays pending counts (`Pending · 2`), read/unread banners (`2 unread requests` with `Mark all as read`; `All requests seen` with `Mark all as unread`), selectable request rows, request details with `Inspect photographs` (linking to `/collection`) or draft inspection, `Action log` link to `/activity`, `Decline` button, `Approve once` trigger opening `ApproveChangeDialog`, and `Std7` plus `long` states (`loading`, `empty`, `error` with `Try again`, `offline` with `Offline · Saved copy` and disabled decisions, `forbidden`, and `edge`).
- **`ApproveChangeDialog`** — proposed confirmation modal (`approve-this-change`) presenting the exact change summary and confirming that approval records a local decision without sending separate external emails. It blocks duplicate clicks in `busy`, displays `Try again` on `failed` while confirming zero approval was recorded, and closes on `Escape`.
- **`ReviewApiClient`** — proposed typed loopback client calling `GET /api/approvals`, `POST /api/approvals/{id}/approve`, `POST /api/approvals/{id}/decline`, and `POST /api/approvals/read-state`, emitting item-specific `approved-*` or `declined-*` notifications.

### Proposed backend and domain types

- **`ApprovalsController`** — proposed loopback API controller exposing approval listing, confirmed approval, decline, and read/unread state updates with loopback host/origin validation and owner authorization.
- **`ApproveRequestCommand` and `ApproveRequestCommandHandler`** — proposed command and handler verifying `Confirmed = true` and `Pending` state, calling `ApprovalRequest.ApproveOnce()`, persisting the `Approved` (`decided`) transition atomically, emitting zero external email calls, and recording an audit entry via `IActivityAuditWriter`. On persistence failure, the transaction rolls back so zero approval is recorded.
- **`DeclineRequestCommand` and `DeclineRequestCommandHandler`** — proposed command and handler calling `ApprovalRequest.Decline()`, persisting the `Declined` (`decided`) transition, and appending an audit entry.
- **`UpdateApprovalReadStateCommand` and `UpdateApprovalReadStateCommandHandler`** — proposed command and handler updating `ReadState` (`Read` or `Unread`) across pending items without changing `DecisionState`.
- **`ApprovalRequest`** — proposed domain aggregate holding `ApprovalId`, `Slug`, `Title`, `RequestingBotName`, `Summary`, `InspectionRoute`, `ReadState`, `DecisionState`, `NotificationKey`, `CreatedAt`, and `DecidedAt`. Once `Approved` or `Declined`, the aggregate is terminal and rejects further decision transitions.
- **`ApprovalDecisionState` and `ApprovalReadState`** — proposed enumerations (`Pending`, `Approved`, `Declined`; `Unread`, `Read`).
- **`IApprovalStore` and `IActivityAuditWriter`** — proposed persistence and audit ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-019` | `L1-007` | `/review` (`surRVT5ZqVZBUrioFaHCPw`) must present pending owner decisions (`Review six landscape selects`, `Confirm quote for Oak Studio`), track `read`, `unread`, and `decided` states, and gate every approval behind a confirmation dialog. |

## Diagrams

### System context

The workspace owner reviews, approves, or declines pending local bot requests inside Quinntyne Life OS on loopback. Decisions stay inside the local workspace host, trigger zero separate outbound emails, and remain isolated from public static websites.

![C4 system context for reviewing owner approvals](diagrams/c4-context.png)

### Containers

The `/review` slice connects the Life OS Workspace App to the Local Workspace API over loopback, persisting approval states and append-only audit entries in the Local Workspace Store.

![C4 container view for reviewing owner approvals](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `ApprovalsController` delegates approval confirmations, declines, and read-state toggles to dedicated handlers operating on `ApprovalRequest`, persisting through `ApprovalStore` and recording outcomes through `ActivityAuditWriter`.

![C4 component view for reviewing owner approvals](diagrams/c4-component.png)

### Class structure

`ApprovalRequest` models independent `ApprovalReadState` (`Unread`, `Read`) and terminal `ApprovalDecisionState` (`Pending`, `Approved`, `Declined`) transitions enforced by `ApproveOnce(confirmed)` and `Decline()`.

![Class diagram for reviewing owner approvals](diagrams/class-structure.png)

### Behaviour — confirm approval via modal gate and handle failure

Clicking `Approve once` opens `approve-this-change` before mutating state; confirming transitions the request to `Approved` (`decided`) and emits `approved-*` without external email transmission, while a `failed` write records zero approval and displays `Try again`.

![Sequence diagram for confirming an owner approval and handling failures](diagrams/sequence-approve-with-confirmation.png)

### Behaviour — decline a request and toggle read/unread tracking

Clicking `Decline` transitions a pending item to `Declined` (`decided`) with `declined-*` feedback, while `Mark all as read` and `Mark all as unread` update inbox read tracking independently of decision state.

![Sequence diagram for declining an approval request and tracking read state](diagrams/sequence-decline-and-track-read-state.png)

## Execution and review (022–024)

A timer evaluates Toronto schedules on the local host. Store the last occurrence date to prevent duplicate dispatch. Jobs advance through queued and running states. Recheck paused bots and job cancellation at every step. Local search is the only automatic capability. Other work becomes a review item. Approval records the decision without executing external actions.
