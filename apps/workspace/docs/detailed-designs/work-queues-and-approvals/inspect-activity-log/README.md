# Inspect the chronological activity audit log

## Overview

Quinntyne Life OS maintains a chronological, read-only action log recording decisions, workspace changes, bot actions, approvals, rights updates, and local release events inside the loopback workspace host (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; the private audit trail stays strictly on the owner's device with zero third-party telemetry transmission.

This feature realizes the `/activity` route (`qWxiujfYTBWBGPpxM9SmcC`) within the Work queues, approvals and activity history subsystem (`L1-007`). It displays chronological events (such as `Built local preview · photography.quinton.com`, `Shutter requested a selection review`, `Quinntyne finished weekly planning`, and `Workspace opened on this device`), filters entries with a `no-results` recovery action (`Clear filter`), and opens read-only `event-details` dialogs.

- **activity audit entry** — immutable chronological record capturing a timestamp, event category (`Workspace`, `Bot`, `Approval`, `Rights`, or `Release`), actor label, summary, and structured metadata
- **read-only event inspection** — modal detail view (`event-details`) displaying an audit record's metadata with zero editable fields, `Escape` dismissal, and `Try again` recovery on `failed` load
- **append-only hash-chained ledger** — proposed production policy storage mechanism linking each committed audit entry to the previous entry's `SHA-256` digest so tampering is detectable and no entry can be edited or deleted from `/activity`

Under the proposed production policy for `L1-007` and `L2-021`, every state-changing workspace, bot, approval, rights, or release operation commits an append-only, tamper-evident audit entry that cannot be edited or deleted from `/activity`. That production policy remains a proposal for review rather than an already-implemented runtime feature. In the current repository baseline, `docs/mocks/pages/activity/` (9 states), `docs/mocks/dialogs/event-details/` (3 states), and `docs/mocks/notifications/activity-feedback/` (7 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature spans a vertical read-and-append slice linking `/activity` and `event-details` to read-only query handlers and a proposed append-only audit ledger. No edit or delete operations exist on `/activity`. Concrete UI framework and storage engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/activity/*.html`** — static HTML mock screens covering `default`, `no-results` (`No actions match this filter.` with `Clear filter`), `long`, and `Std7` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/dialogs/event-details/*.html`** — read-only modal mocks (`default`, `busy`, `failed`; `invalid` not applicable because zero editable fields exist).
- **`docs/mocks/notifications/activity-feedback/*.html`** — static HTML notification mocks across standard feedback severities.

### Proposed frontend components

- **`ActivityLogPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/activity`. It renders a chronological event list, filter controls (`Filter activity`), links to `/work-queue` and `/automations`, read-only selection rows opening `EventDetailsDialog`, and `Std7` plus `no-results` (`Clear filter`) and `long` views (`loading`, `empty`, `error` with `Try again`, `offline` with `Offline · Saved copy` and `Reconnect`, `forbidden`, and `edge`). It exposes zero edit or delete buttons.
- **`EventDetailsDialog`** — proposed read-only modal component implementing `event-details` (`Local workspace · Private audit trail`). It renders event metadata with zero editable inputs, prevents duplicate refreshes in `busy`, offers `Try again` on `failed` load, and closes on `Escape`.
- **`ActivityApiClient`** — proposed read-only typed loopback client calling `GET /api/activity` and `GET /api/activity/{eventId}`.

### Proposed backend and domain types

- **`ActivityController`** — proposed loopback API controller exposing read-only `GET /api/activity` and `GET /api/activity/{eventId}` endpoints with loopback host/origin enforcement and owner authorization. It intentionally exposes zero `PUT`, `PATCH`, or `DELETE` routes for audit records.
- **`QueryActivityLogQuery` and `QueryActivityLogQueryHandler`** — proposed query and handler retrieving reverse-chronological `ActivityEvent` entries matching filter terms or categories and returning `ActivityLogPageResult` distinguishing `empty` from filter `no-results`.
- **`GetActivityEventDetailQuery` and `GetActivityEventDetailQueryHandler`** — proposed read-only query and handler returning full event metadata (`IsReadOnly = true`).
- **`AppendAuditEntryService`** — proposed internal service realizing the proposed production policy (`L1-007`, `L2-021`): invoked atomically whenever a workspace, bot, approval, rights, or release mutation commits, it fetches the latest ledger digest, computes `EntryHash = SHA-256(PreviousHash || CanonicalPayload)`, and appends an immutable `ActivityEvent` record via `IAppendOnlyAuditStore`.
- **`ActivityEvent`** — proposed immutable domain entity holding `EventId`, `SequenceNumber`, `OccurredAt`, `Category`, `ActorName`, `Summary`, `MetadataJson`, `PreviousHash`, `EntryHash`, and `IsReadOnly`.
- **`ActivityCategory`** — proposed enumeration (`Workspace`, `Bot`, `Approval`, `Rights`, `Release`).
- **`IActivityLogReader` and `IAppendOnlyAuditStore`** — proposed segregated read and append-only write ports (`<TO SUPPLY>` concrete database adapter enforcing insert-only permissions at the storage layer under the proposed production policy).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-021` | `L1-007` | `/activity` (`qWxiujfYTBWBGPpxM9SmcC`) must provide a filterable, chronological, read-only audit log of workspace, bot, approval, and publishing events with read-only event inspection. |

## Diagrams

### System context

The workspace owner filters and inspects chronological local audit events inside Quinntyne Life OS on loopback. The audit trail stays on the local device with zero external telemetry and zero workspace backend exposure on public static websites.

![C4 system context for inspecting the chronological activity audit log](diagrams/c4-context.png)

### Containers

The `/activity` slice connects the Life OS Workspace App to the Local Workspace API over loopback, reading immutable event rows from the append-only audit table inside the Local Workspace Store.

![C4 container view for inspecting the chronological activity audit log](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `ActivityController` serves read-only queries via `QueryActivityLogQueryHandler` and `GetActivityEventDetailQueryHandler`, while `AppendAuditEntryService` (proposed production policy) appends hash-chained `ActivityEvent` entries through `AppendOnlyAuditStore` with zero update or delete paths.

![C4 component view for inspecting the chronological activity audit log](diagrams/c4-component.png)

### Class structure

`ActivityEvent` is an immutable entity linked to `ActivityCategory` with `PreviousHash` and `EntryHash` fields, separated across read-only `IActivityLogReader` and insert-only `IAppendOnlyAuditStore` interfaces.

![Class diagram for inspecting the chronological activity audit log](diagrams/class-structure.png)

### Behaviour — filter activity log and inspect read-only event details

Filtering `/activity` returns chronological entries or `no-results` with `Clear filter`; activating an entry opens the read-only `event-details` modal with `Escape` dismissal and `Try again` recovery on `failed` load.

![Sequence diagram for filtering the activity log and inspecting read-only event details](diagrams/sequence-filter-and-inspect-activity.png)

### Behaviour — append tamper-evident audit entry and reject mutations (proposed production policy)

Under the proposed production policy for `L1-007` and `L2-021`, committing any state-changing workspace, bot, approval, rights, or release operation appends a `SHA-256` hash-chained `ActivityEvent`, while any edit or delete attempt against `/activity` is rejected.

![Sequence diagram for appending tamper-evident audit entries and rejecting mutations under proposed production policy](diagrams/sequence-append-tamper-evident-audit-entry.png)

## Activity persistence (025)

Read request bodies before opening a SQLite transaction. Dispatch synchronous writes and insert their metadata in the same transaction. Record only a controlled operation name, timestamp, sequence and chain digest. Verify the chain when reading and reject updates and deletes through triggers. No message, record content or directory path appears in activity.
