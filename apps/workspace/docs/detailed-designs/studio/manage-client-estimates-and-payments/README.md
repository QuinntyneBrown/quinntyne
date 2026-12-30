# Manage client estimates and payments

## Overview

Quinntyne Life OS tracks photography quotes, immutable version history, signed client acceptance, and manual CAD payment receipts locally without processing credit cards or calling payment gateways. This feature covers the `/estimates` route (`cLRD28Mgzn91jLky4Ectud`) in the Studio subsystem (`L1-011`). The feature supports creating and revising client estimates in Canadian dollars, viewing historical estimate versions read-only, recording signed acceptance (which unlocks booking confirmation on `/shoot`), and logging received payments against outstanding balances.

Local domain terms used in this document carry the following meanings:

- **client estimate** — versioned CAD fee quote composed of photography fee, editing and licence fee, computed total, and payment terms
- **estimate version** — immutable historical snapshot preserved read-only whenever an estimate is created or revised
- **acceptance record** — signed copy or written confirmation reference that moves an estimate to `Accepted` and enables booking confirmation on `/shoot`
- **payment ledger** — chronological list of manually recorded CAD deposits and balance receipts reducing the remaining balance due

An estimate moves through five domain states: `Draft` (`Pine & Press`), `AwaitingAcceptance` (`Oak Studio`), `Accepted`, `Invoiced` (`Mira James` with `$950.00` total, `$350.00` deposit, and `$600.00` balance due), and `Paid` (`Vale Editions` with `$0.00` balance due). Recording a payment logs funds already received outside the app and triggers zero external payment network calls. Tax calculation rules beyond subtotal summation remain `<TO SUPPLY>`.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, command, handler, repository, and domain model below is a proposed design type rather than implemented source code. Local database technology remains `<TO SUPPLY>`.

### Frontend proposed types

- **`EstimatesPage`** — proposed page component for `/estimates`. It switches between clients (`Oak Studio`, `pine`, `vale`, `mira`), displays the active estimate or invoice line items in CAD (`Photography fee`, `Editing & licence`, computed `Total`, and payment terms), renders the `Payment ledger` panel (`Balance due` and prior receipt entries), and links to `/shoot`, `/clients`, `/delivery`, `/rights`, `/studio`, `/photography`, and `/chat` (`Ask Shutter`). It implements all `Std7` resilience states (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`EstimateEditorDialog`** — proposed dialog supporting both `new-estimate` and `revise-estimate` modes with inputs `Photography fee · CAD`, `Editing & licence · CAD`, and `Terms`, computing the live CAD total and handling `default`, `busy`, `invalid`, and `failed` states; on success it emits `estimate-saved`.
- **`EstimateVersionsDialog`** — proposed read-only dialog (`versions`) listing immutable estimate snapshots across `default`, `busy`, and `failed` states (`invalid` is not applicable because zero editable controls exist); `Escape` dismisses the sheet.
- **`RecordAcceptanceDialog`** — proposed dialog (`record-acceptance`) collecting required field `Signed copy or confirmation reference` across `default`, `busy`, `invalid`, and `failed` states, emitting `acceptance-recorded` on success.
- **`RecordPaymentDialog`** — proposed dialog (`record-payment`) displaying the outstanding balance, collecting `Amount received in CAD` and `Receipt reference`, and informing the owner that payment recording logs an already received payment and never charges a card; on success it emits `payment-recorded`.
- **`EstimatesApiClient`** — proposed typed loopback HTTP client invoking `/api/estimates` endpoints.

### Backend proposed types

- **`EstimatesController`** — proposed loopback controller exposing `GET /api/estimates/{clientId}`, `POST /api/estimates`, `POST /api/estimates/{estimateId}/revisions`, `GET /api/estimates/{estimateId}/versions`, `POST /api/estimates/{estimateId}/acceptance`, and `POST /api/estimates/{estimateId}/payments`. None of these endpoints connect to external card processors or billing gateways.
- **`SaveEstimateCommand` and `SaveEstimateCommandHandler`** — proposed command pair handling both new estimates and revisions, validating non-negative CAD fee amounts and nonblank `Terms`, appending an immutable `EstimateVersion` snapshot, recalculating `TotalCad`, and saving locally.
- **`ListEstimateVersionsQuery` and `ListEstimateVersionsQueryHandler`** — proposed read-only query pair returning all archived `EstimateVersion` records ordered newest first.
- **`RecordAcceptanceCommand` and `RecordAcceptanceCommandHandler`** — proposed command pair validating a nonblank confirmation reference, transitioning `Estimate` to `Accepted`, and marking the linked `Shoot` ready for booking (`ShootStage.ReadyForBooking`) in the same local transaction.
- **`RecordPaymentCommand` and `RecordPaymentCommandHandler`** — proposed command pair validating positive CAD amount (not exceeding remaining balance) and nonblank `Receipt reference`, appending a `PaymentLedgerEntry`, updating `BalanceDueCad`, and transitioning `EstimateStatus` to `Paid` when balance reaches zero.
- **`ClientEstimate`** — proposed aggregate holding `EstimateId`, `ClientId`, `DocumentNumber`, `Status` (`EstimateStatus`), `CurrentVersionNumber`, `PhotographyFeeCad`, `EditingLicenceFeeCad`, `TotalCad`, `Terms`, `AcceptanceReference`, `Versions` (`List<EstimateVersion>`), and `Payments` (`List<PaymentLedgerEntry>`).
- **`EstimateVersion`** — proposed immutable value object holding `VersionNumber`, `PhotographyFeeCad`, `EditingLicenceFeeCad`, `TotalCad`, `Terms`, and `CreatedAtUtc`.
- **`PaymentLedgerEntry`** — proposed entity holding `PaymentId`, `AmountCad`, `ReceiptReference`, and `RecordedAtUtc`.
- **`EstimateStatus`** — proposed enumeration of `Draft`, `AwaitingAcceptance`, `Accepted`, `Invoiced`, and `Paid`.
- **`IEstimateRepository`** — proposed repository contract backed by `LocalWorkspaceStore`.

### Resilience and policy behavior

- On `invalid` (negative or non-numeric CAD amounts, blank `Terms`, blank acceptance reference, blank receipt reference, or overpayment), dialogs display field-linked errors without mutating local data.
- On `failed`, dialogs preserve all entered amounts and references and provide `Try again`; while `busy`, duplicate submissions are blocked.
- On `offline`, `EstimatesPage` shows cached quotes and ledgers read-only with the `Offline · Saved copy` banner and disables mutating actions.
- `[Proposed production policy]` Billing ledgers and estimates shall be encrypted at rest, durable writes shall use crash-safe local transactions (`RPO = 0`), and every estimate revision, acceptance, and payment entry shall append an immutable audit event to `/activity`.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-011`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-033` | `L1-011` | `/estimates` (`cLRD28Mgzn91jLky4Ectud`) must manage client quotes, version history, signed acceptance records, and manual payment ledgers (`Oak Studio`, `pine`, `vale`, `mira`) without charging payment cards. |

## Diagrams

### System context

The workspace owner manages CAD client quotes, version history, signed acceptance records, and manual payment receipts inside Quinntyne Life OS with zero connection to external payment card processors.

![C4 system context for managing client estimates and payments](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` communicates over loopback with `Local Workspace API`, which reads and writes estimates, immutable versions, acceptance records, and payment ledgers in `Local Workspace Store`.

![C4 container view for managing client estimates and payments](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `EstimatesController` routes estimate creation/revision, version lookup, acceptance recording, and manual payment recording to dedicated handlers updating `ClientEstimate`.

![C4 component view for managing client estimates and payments](diagrams/c4-component.png)

### Class structure

`ClientEstimate` composes immutable `EstimateVersion` snapshots and `PaymentLedgerEntry` records, tracks `EstimateStatus`, and enforces CAD totals and balance invariants through `IEstimateRepository`.

![Class diagram for managing client estimates and payments](diagrams/class-structure.png)

### Behaviour — create, revise, and inspect estimate versions

`EstimateEditorDialog` validates CAD fees and terms for `new-estimate` or `revise-estimate`, calculates the total, archives an immutable version snapshot (`estimate-saved`), and `EstimateVersionsDialog` displays versions read-only.

![Sequence diagram for creating, revising, and inspecting estimate versions](diagrams/sequence-create-and-revise-estimate.png)

### Behaviour — record signed acceptance and manual payment ledger entry

`RecordAcceptanceDialog` unlocks shoot booking confirmation (`acceptance-recorded`), and `RecordPaymentDialog` deducts received CAD payments locally (`payment-recorded`) with zero card charges or external network calls.

![Sequence diagram for recording signed acceptance and manual payments](diagrams/sequence-record-acceptance-and-payment.png)

## Local ledger (037)

Parse decimal CAD into integer cents. Append revisions before acceptance and lock the accepted version. Append receipts only against the unpaid balance and reject duplicate references. No payment provider is involved. Use the revision counter to reject stale writes.
