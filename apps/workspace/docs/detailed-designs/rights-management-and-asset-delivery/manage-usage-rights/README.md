# Manage usage rights and consent history

## Overview

Within the rights management and asset delivery subsystem (`L1-010`), this feature provides the `/rights` workspace (`vR7nzUViLUAaff2GYwQQno`) where the workspace owner tracks per-assignment usage permissions and consent evidence across client assignments (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`), records new signed consent evidence, and revokes existing permissions behind a mandatory confirmation gate.

- **usage scope** — distinct permitted-use category tracked independently per client assignment: `Private proofs`, `Public portfolio`, or `Marketing email`
- **consent evidence** — recorded reference to a signed client agreement and date (for example `Signed proofing agreement · Dec 18`) that unlocks a usage scope from `No evidence` to `Allowed`
- **permission revocation** — deliberate, confirmation-gated state transition changing an `Allowed` scope to `Revoked` so future client packages or portfolio exports are blocked while previously delivered copies remain with the client

Every assignment defaults to private: granting `Private proofs` never grants `Public portfolio` or `Marketing email` usage (`Private by default. Client proofing does not grant portfolio use.`). Public websites carry no workspace backend and cannot query `/rights` at run time; instead, permissions verified on `/rights` govern local delivery preparation (`/delivery`) and local static site builds (`/release`) inside Life OS. Under a proposed production policy (`L1-010`), the workspace shall block public publishing or client delivery export of any asset lacking an active, non-revoked usage permission record.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/rights/`, `docs/mocks/dialogs/record-permission/`, `docs/mocks/dialogs/revoke-permission/`, `docs/mocks/notifications/rights-feedback/`), with no implemented application source code. All components, commands, entities, and stores below are proposed design types; the concrete UI framework, backend runtime, and local database engine remain `<TO SUPPLY>`.

- **`UsageRightsPage`** — proposed frontend page component rendering `/rights` across `Std7` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`), `read-only`, and assignment selections (`Oak Studio` default, `pine`, `vale`, `mira`). It presents the three `Permitted uses` rows (`Private proofs`, `Public portfolio`, `Marketing email`), client record summary, `Consent history` feed, `Private delivery` link (`/delivery`), and navigation to `/clients`, `/estimates`, `/studio`, and `/photography`.
- **`RecordPermissionDialog`** — proposed modal dialog (`record-permission`) supporting `default`, `busy`, `invalid`, and `failed` states. It captures `Agreement reference and date` (`Release number or signed document`) and triggers `Save evidence`.
- **`RevokePermissionDialog`** — proposed two-step confirmation modal (`revoke-permission`) supporting `default`, `confirm`, `busy`, and `failed` states (`invalid` is not applicable because the dialog holds zero editable inputs). Before mutating state, the `confirm` step warns `Check the details before continuing. This changes the saved workspace.` and states `Block future packages. Previously delivered copies remain with the client.`.
- **`RightsApiClient`** — proposed typed loopback client querying assignment rights and submitting permission-record and revocation commands.
- **`UsageRightsController`** — proposed local API controller exposing `GET /api/rights/assignments/{id}`, `POST /api/rights/assignments/{id}/permissions`, and `POST /api/rights/assignments/{id}/permissions/{scope}/revoke`. Under `[Proposed production policy]`, it verifies owner write authorization and rejects unauthorized writes with HTTP `403`.
- **`UsageRightsService`** — proposed application service coordinating `RecordPermissionCommand` and `RevokePermissionCommand`, updating `AssignmentRightsRecord`, appending immutable `ConsentHistoryEntry` items, and notifying delivery/export readiness checks.
- **`AssignmentRightsRecord`** — proposed domain aggregate holding `AssignmentId`, `ClientName`, `ContactName`, `LinkedPhotoCount`, three `PermittedUseGrant` entries, and an append-only `ConsentHistory` list.
- **`PermittedUseGrant`** — proposed entity owning `UsageScope` (`PrivateProofs`, `PublicPortfolio`, `MarketingEmail`), `PermissionStatus` (`NoEvidence`, `Allowed`, `Revoked`), and `AgreementReference`.
- **`UsageScope`** — proposed enumeration: `PrivateProofs`, `PublicPortfolio`, `MarketingEmail`.
- **`PermissionStatus`** — proposed enumeration: `NoEvidence`, `Allowed`, `Revoked`.
- **`ConsentHistoryEntry`** — proposed append-only value object capturing `EntryId`, `Scope`, `Action` (`Recorded`, `Revoked`), `AgreementReference`, and `RecordedAtIso`.
- **`UsageRightsRepository`** — proposed local persistence gateway storing encrypted assignment rights and consent history records.

**Domain state transitions and failure handling**

- **Record permission (`NoEvidence` or `Revoked` -> `Allowed`)** — submitting a nonblank `Agreement reference and date` transitions the targeted `PermittedUseGrant` to `Allowed`, appends a `ConsentHistoryEntry`, and emits `permission-recorded`. Blank or whitespace-only input enters `invalid` (`Check one field · Enter a value for agreement reference and date.`) with zero mutation.
- **Confirmation-gated revocation (`Allowed` -> `Revoked`)** — activating `Revoke` opens `revoke-permission` without altering state. Only after advancing through and confirming the `confirm` step does `AssignmentRightsRecord.Revoke(scope)` transition the grant to `Revoked`, append a `ConsentHistoryEntry`, block future packages, and emit `permission-revoked`. Cancelling or pressing `Escape` leaves the grant `Allowed`.
- **Read-only guard (`read-only`)** — when accessed without owner write permission, `UsageRightsPage` renders the `Read only` banner (`Only the workspace owner can change these records.`) with `Check access` and disables assignment selection, `Record consent`, and `Revoke`. Under `[Proposed production policy]`, `UsageRightsController` rejects direct mutation calls with HTTP `403`.
- **Service failure, offline, and forbidden (`failed`, `offline`, `error`, `forbidden`)** — during `record-permission` failure (`failed`), typed agreement text stays preserved with `Try again`; during `revoke-permission` failure, no revocation commits and `Try again` is shown; `offline` keeps cached consent records readable while disabling mutations; `[Proposed production policy]` `forbidden` returns HTTP `403` and hides client rights records.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-028` | `L1-010` | `/rights` (`vR7nzUViLUAaff2GYwQQno`) must track client usage permissions and consent evidence (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`), record new permissions, and confirmation-gate permission revocation. |

## Diagrams

### System context

The workspace owner manages client consent evidence and usage permissions locally inside Life OS; rights records govern local delivery packages and static site exports without exposing a workspace backend on public sites.

![C4 system context for managing usage rights and consent history](diagrams/c4-context.png)

### Containers

The Life OS Workspace App sends assignment rights queries, permission-recording commands, and confirmation-gated revocations over loopback to the Local Workspace API, which persists records and append-only consent history in the Local Workspace Store.

![C4 container view for managing usage rights and consent history](diagrams/c4-container.png)

### Components

`UsageRightsController` verifies owner write authorization and delegates to `UsageRightsService`, which applies state transitions on `AssignmentRightsRecord` and commits through `UsageRightsRepository`.

![C4 component view for managing usage rights and consent history](diagrams/c4-component.png)

### Class structure

`AssignmentRightsRecord` owns three `PermittedUseGrant` entries keyed by `UsageScope` (`PrivateProofs`, `PublicPortfolio`, `MarketingEmail`), transitions each `PermissionStatus`, and appends immutable `ConsentHistoryEntry` records.

![Class diagram for managing usage rights and consent history](diagrams/class-structure.png)

### Behaviour — record usage permission with validation and read-only guard

The owner selects a client assignment and submits nonblank `Agreement reference and date` via `RecordPermissionDialog` to transition the scope to `Allowed` (`permission-recorded`), while blank input triggers `invalid`, local failures preserve input with `Try again`, and `read-only` blocks mutations.

![Sequence diagram for recording a usage permission](diagrams/sequence-record-permission.png)

### Behaviour — confirmation-gated permission revocation

Triggering `Revoke` opens `revoke-permission` and requires the explicit `confirm` step stating that future packages are blocked while previously delivered copies remain with the client; only confirmed submissions commit `Revoked` and emit `permission-revoked`.

![Sequence diagram for confirmation-gated permission revocation](diagrams/sequence-revoke-permission.png)

## Proof authorization and packaging

Link an explicit set of collection frames to an assignment and capture evidence per scope. Relinking invalidates permission. Snapshot selected proofs into a watermarked JPEG ZIP. Recheck assignment revision and consent before storing a package, downloading it or recording a handoff. No transfer is initiated.
