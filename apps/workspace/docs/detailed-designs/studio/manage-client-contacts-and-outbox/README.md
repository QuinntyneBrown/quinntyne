# Manage client contacts and outbox

## Overview

Quinntyne Life OS stores client contact profiles and client email drafts locally without silent external transmission. This feature covers the `/clients` route (`mDxiBTb6ahEXMWkjfWoHzQ`) in the Studio subsystem (`L1-011`). The feature lists and searches studio contacts (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`), edits contact records locally, and drafts or queues outgoing correspondence in a local `Outbox` awaiting separate owner review.

Local domain terms used in this document carry the following meanings:

- **client contact** — studio record holding contact person name, organization or studio name, email address, notes, and linked assignment summary
- **local outbox** — device-local holding queue of drafted client messages awaiting separate owner review without automatic delivery
- **email draft** — message record containing recipient (`To`), subject (`Subject`), and body (`Message`) transitioning from `LocalDraft` to `QueuedForReview`

The outbox state machine admits two states: `LocalDraft` and `QueuedForReview`. Neither action triggers an SMTP connection, mail API call, or silent network transmission. Any future outbound mail transport outside the local review flow remains `<TO SUPPLY>`.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. All UI components, API controllers, commands, handlers, repositories, and domain models below are proposed design types rather than implemented code. Storage engine selection remains `<TO SUPPLY>`.

### Frontend proposed types

- **`ClientsPage`** — proposed page component for `/clients`. It switches between `Contacts` (`tab-contacts`) and `Outbox` (`tab-outbox`), filters contacts by studio or contact name, opens contact detail views (`Oak Studio`, `pine`, `vale`, `mira`), and provides navigation links to `/shoot`, `/estimates`, `/delivery`, `/rights`, `/studio`, `/photography`, and `/chat` (`Ask Shutter`). It implements `Std7` resilience states plus `no-results` (with filter reset) and `long` list rendering; in `empty` state it presents `Open Studio` routing to `/studio`.
- **`EditContactDialog`** — proposed dialog (`edit-contact`) updating `Contact name`, `Client or studio`, `Email`, and `Notes` across `default`, `busy`, `invalid`, `failed`, and `scroll` states, emitting notification `contact-updated` on save.
- **`DraftEmailDialog`** — proposed dialog (`draft-email`) capturing `To`, `Subject`, and `Message` across `default`, `busy`, `invalid`, and `failed` states. It offers two local-only actions: `Save draft` (emitting `draft-saved-locally`) and `Queue for review` (moving the record to `Outbox` and emitting `queued-for-review-nothing-sent`).
- **`ClientsApiClient`** — proposed typed loopback HTTP client calling `/api/clients` and `/api/clients/outbox`.

### Backend proposed types

- **`ClientsController`** — proposed loopback controller exposing `GET /api/clients`, `PUT /api/clients/{clientId}`, `GET /api/clients/outbox`, `POST /api/clients/outbox/drafts`, and `POST /api/clients/outbox/queue`. It guarantees zero outbound mail calls across every endpoint.
- **`SearchClientsQuery` and `SearchClientsQueryHandler`** — proposed query pair filtering local contacts by search term, returning a distinct empty-search marker when contacts exist but none match (`no-results`) versus zero contacts overall (`empty`).
- **`UpdateClientContactCommand` and `UpdateClientContactCommandHandler`** — proposed command pair validating nonblank `Contact name`, `Client or studio`, and valid `Email` syntax before updating `ClientContact`.
- **`SaveEmailDraftCommand` and `SaveEmailDraftCommandHandler`** — proposed command pair validating `To`, `Subject`, and `Message` and persisting an `EmailDraft` with `Status = LocalDraft`.
- **`QueueEmailDraftCommand` and `QueueEmailDraftCommandHandler`** — proposed command pair validating `To`, `Subject`, and `Message`, transitioning `EmailDraft` to `Status = QueuedForReview`, storing the draft in the local `Outbox`, and returning confirmation that zero emails were sent.
- **`ClientContact`** — proposed aggregate holding `ClientId`, `ContactName`, `OrganizationName`, `Email`, `Notes`, and `ActiveStage`.
- **`EmailDraft`** — proposed entity holding `DraftId`, `ClientId`, `ToAddress`, `Subject`, `MessageBody`, `Status` (`OutboxDraftStatus`), and `UpdatedAtUtc`.
- **`OutboxDraftStatus`** — proposed enumeration of `LocalDraft` and `QueuedForReview`.
- **`IClientRepository`** — proposed repository contract backed by `LocalWorkspaceStore` for client contacts and local outbox drafts.

### Resilience and policy behavior

- On `invalid`, both `edit-contact` and `draft-email` block saving with field-linked errors and leave stored contacts and drafts unchanged.
- On `failed`, dialogs preserve all typed fields and present `Try again`; while `busy`, duplicate submissions are blocked.
- On `offline`, `ClientsPage` renders cached contacts read-only with the `Offline · Saved copy` banner and disables mutating actions.
- `[Proposed production policy]` Client contact and correspondence stores shall be encrypted at rest, and queuing an outbox item for review shall append an immutable entry to `/activity` and surface a separate owner approval step on `/review` before any external mail delivery can occur.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-011`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-032` | `L1-011` | `/clients` (`mDxiBTb6ahEXMWkjfWoHzQ`) must manage client contact records (`Contacts`) and locally drafted correspondence (`Outbox`) for `Oak Studio`, `Pine & Press`, `Mira James`, and `Vale Editions`, guaranteeing zero automatic outbound email sending. |

## Diagrams

### System context

The workspace owner manages client contact details and drafts local correspondence inside Quinntyne Life OS with zero automatic connection to an external mail provider.

![C4 system context for managing client contacts and outbox](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` calls `Local Workspace API` over loopback, and `Local Workspace API` stores contacts and queued outbox drafts exclusively in `Local Workspace Store`.

![C4 container view for managing client contacts and outbox](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `ClientsController` dispatches contact search, contact editing, draft saving, and outbox queuing handlers operating on `ClientContact` and `EmailDraft`.

![C4 component view for managing client contacts and outbox](diagrams/c4-component.png)

### Class structure

`ClientContact` links to zero or more `EmailDraft` records carrying `OutboxDraftStatus`, and dedicated handlers mediate all reads and writes through `IClientRepository`.

![Class diagram for managing client contacts and outbox](diagrams/class-structure.png)

### Behaviour — browse, filter, and edit client contacts

`ClientsPage` handles `no-results` filter recovery and `empty` recovery to `/studio`, while `EditContactDialog` validates required contact fields, preserves input on failure, and emits `contact-updated`.

![Sequence diagram for browsing, filtering, and editing client contacts](diagrams/sequence-manage-contacts.png)

### Behaviour — draft and queue local email without automatic sending

`DraftEmailDialog` validates `To`, `Subject`, and `Message`, persists `LocalDraft` (`draft-saved-locally`) or transitions to `QueuedForReview` (`queued-for-review-nothing-sent`), and executes zero outbound email requests.

![Sequence diagram for drafting and queuing local email without sending](diagrams/sequence-draft-and-queue-email.png)

## Local correspondence (036)

Each studio assignment owns its contact and correspondence. Validate the recipient and required content before saving an encrypted draft. Queueing changes local status only. No outbound transport is configured.
