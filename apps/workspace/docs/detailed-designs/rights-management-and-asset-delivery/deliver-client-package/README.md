# Prepare and hand off private client delivery package

## Overview

Within the rights management and asset delivery subsystem (`L1-010`), this feature provides the `/delivery` workspace (`i7csC7Djj7Jf4QuoTTdeQZ`) where the owner assembles private, device-local client proof packages (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`), links or relinks photography collections, enforces usage rights re-verification, previews and curates proofs, prepares watermarked local packages with metadata stripped, and records out-of-band client handoff.

- **client delivery package** — device-local bundle of watermarked proofs with private metadata removed, prepared for protected transfer outside any public website
- **collection relink** — replacement of the source photography collection bound to an assignment's delivery package, which clears prior package readiness and prompts rights re-verification on `/rights`
- **handoff record** — stored reference identifying the protected external transfer or manual handoff used to deliver a prepared local package to the client

Client delivery packages remain strictly local (`Local only. Deliver through a protected channel outside the public site.`). No email is sent automatically, no public gallery is created, and public websites carry no workspace backend or private delivery endpoint. Under a proposed production policy (`L1-010`, `L2-029` AC 4), the workspace shall block exporting or preparing a client delivery package on `/delivery`—or including an asset in a public static build—whenever any selected asset lacks an active, non-revoked usage permission record on `/rights`.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/delivery/`, `docs/mocks/dialogs/choose-a-collection/`, `docs/mocks/dialogs/proof-preview/`, `docs/mocks/dialogs/review-package/`, `docs/mocks/dialogs/record-handoff/`, `docs/mocks/notifications/delivery-feedback/`), with no implemented application source code. All components, commands, policies, and stores below are proposed design types; the concrete UI framework, watermarking/EXIF-stripping processor, and local database engine remain `<TO SUPPLY>`.

- **`ClientDeliveryPage`** — proposed frontend page component rendering `/delivery` across `Std7` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`), `no-results`, `selected`, `tab-selected`, `tab-all-proofs`, assignment views (`Oak Studio`, `pine`, `vale`, `mira`), and `ready` (`Local package ready` with `Private proofing allowed`). It exposes `Choose collection`, `Review package`, `Record handoff`, `Open private collection` (`/collection`), `Ask Shutter` (`/chat`), and navigation to `/rights`, `/clients`, `/estimates`, `/studio`, and `/photography`.
- **`ChooseCollectionDialog`** — proposed decision modal (`choose-a-collection`) supporting `default`, `busy`, and `failed` states (`invalid` is not applicable because no editable text inputs exist) to link or replace the proof collection (`Northern light`, `In good company`, `After hours`).
- **`ProofPreviewDialog`** — proposed detail modal (`proof-preview`) supporting `default`, `busy`, and `failed` states (`invalid` N/A) offering `Open photograph` (`/photograph`) and `Remove proof` (`proof-removed`).
- **`ReviewPackageDialog`** — proposed decision modal (`review-package`) supporting `default`, `busy`, and `failed` states (`invalid` N/A) summarizing recipient contact (`Sofia Ellis`, `sofia@oak.example`), proof count (`4 watermarked proofs · Metadata removed`), local-only guarantee, and `Prepare package`.
- **`RecordHandoffDialog`** — proposed form modal (`record-handoff`) supporting `default`, `busy`, `invalid`, and `failed` states capturing `Protected transfer or handoff reference` (for example `OAK-2026-12`).
- **`DeliveryApiClient`** — proposed typed loopback client submitting collection-link, proof-removal, local-package-preparation, and handoff-recording requests.
- **`ClientDeliveryController`** — proposed local API controller exposing `GET /api/delivery/assignments/{id}`, `POST /api/delivery/assignments/{id}/collection`, `DELETE /api/delivery/assignments/{id}/proofs/{proofId}`, `POST /api/delivery/assignments/{id}/prepare`, and `POST /api/delivery/assignments/{id}/handoff`.
- **`ClientDeliveryService`** — proposed application service coordinating package curation, rights checks via `RightsVerificationPolicy`, local bundle assembly via `LocalPackageAssembler`, and handoff recording.
- **`ClientDeliveryPackage`** — proposed domain aggregate owning `PackageId`, `AssignmentId`, `LinkedCollectionId`, `DeliveryPackageStatus` (`Unlinked`, `RightsVerificationRequired`, `CuratingProofs`, `PreparedLocally`, `HandedOff`), `DeliveryProofItem` list, and optional `HandoffRecord`.
- **`DeliveryPackageStatus`** — proposed enumeration: `Unlinked`, `RightsVerificationRequired`, `CuratingProofs`, `PreparedLocally`, `HandedOff`.
- **`DeliveryProofItem`** — proposed entity tracking `ProofId`, `AssetId`, `CodeLabel` (for example `QB-007`), and `IsSelected`.
- **`HandoffRecord`** — proposed value object storing nonblank `TransferReference` and `RecordedAtIso`.
- **`RightsVerificationPolicy`** — proposed domain policy querying `UsageRightsReadPort` (`/rights`). Under `[Proposed production policy]`, it blocks package preparation or public-build inclusion if any selected asset lacks an active `Allowed` permission record and returns the unverified asset identifiers.
- **`UsageRightsReadPort`** — proposed read port inspecting active permission grants on `/rights` (`PrivateProofs` for client delivery, `PublicPortfolio` for public static builds).
- **`LocalPackageAssembler`** — proposed local infrastructure service reading immutable masters read-only, rendering watermarked proofs, stripping EXIF/GPS metadata, and writing a local package directory with zero outbound network transmission.
- **`ClientDeliveryRepository`** — proposed persistence gateway storing delivery packages, selected proofs, and handoff records in the encrypted local store.

**Domain state transitions and failure handling**

- **Link or relink collection (`*` -> `RightsVerificationRequired`)** — selecting a collection via `choose-a-collection` replaces the proof selection, resets prior `PreparedLocally` readiness, and emits the warning notification `collection-linked-verify-rights-again` linking to `/rights`.
- **Curate and remove proofs (`CuratingProofs` and `no-results`)** — removing a proof via `proof-preview` emits `proof-removed` and updates selection counts (`4 of 6`). Filtering `Selected` when zero proofs are selected renders `no-results` (`No proofs selected.`) with `Show all proofs`.
- **Prepare local package (`CuratingProofs` -> `PreparedLocally`)** — `ReviewPackageDialog` invokes `ClientDeliveryService.PrepareLocalPackage`. Under `[Proposed production policy]`, `RightsVerificationPolicy` verifies active `PrivateProofs` rights on `/rights` and blocks preparation when unverified or revoked assets exist (as on `Pine & Press` or `Mira James`, showing `Check rights`). When permitted, `LocalPackageAssembler` writes watermarked, metadata-stripped proofs locally with zero remote upload, transitions the package to `PreparedLocally` (`ready` state: `Local package ready`), and emits `package-prepared-locally`.
- **Record handoff (`PreparedLocally` -> `HandedOff`)** — in `ready` state, `record-handoff` requires a nonblank `Protected transfer or handoff reference`. Valid submission commits `HandoffRecord` and emits `client-handoff-recorded`. Blank input triggers `invalid` (`Enter a value for protected transfer or handoff .`) with zero mutation.
- **Service failure, offline, and forbidden (`failed`, `offline`, `error`, `forbidden`)** — `busy` prevents duplicate package builds or handoff writes; `failed` preserves user input (such as `OAK-2026-12`) with `Try again`; `offline` keeps cached package details readable while disabling mutations; `[Proposed production policy]` `forbidden` returns HTTP `403` and hides client delivery records.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-029` | `L1-010` | `/delivery` (`i7csC7Djj7Jf4QuoTTdeQZ`) must assemble private local client delivery packages (`Oak Studio`, `Pine & Press`, `Mira James`, `Vale Editions`) by linking collections, enforcing rights verification, previewing proofs, reviewing packages, and recording handoff. |

## Diagrams

### System context

The workspace owner prepares private local proof packages and records out-of-band handoff references inside Life OS, writing watermarked packages strictly to local disk with zero automatic transmission and no workspace backend on public sites.

![C4 system context for preparing and handing off private client delivery packages](diagrams/c4-context.png)

### Containers

The Life OS Workspace App coordinates collection linking, proof previews, local package preparation, and handoff logging through the loopback Local Workspace API, which reads immutable masters from the Local Media Vault, writes local packages to the Local Delivery Export Folder, and persists package records in the Local Workspace Store.

![C4 container view for preparing and handing off private client delivery packages](diagrams/c4-container.png)

### Components

`ClientDeliveryController` delegates to `ClientDeliveryService`, which enforces `RightsVerificationPolicy` against `UsageRightsReadPort`, updates `ClientDeliveryPackage` in `ClientDeliveryRepository`, and builds local watermarked bundles via `LocalPackageAssembler`.

![C4 component view for preparing and handing off private client delivery packages](diagrams/c4-component.png)

### Class structure

`ClientDeliveryPackage` owns `DeliveryProofItem` selections, transitions across `DeliveryPackageStatus`, records an optional `HandoffRecord`, and relies on `RightsVerificationPolicy` and `LocalPackageAssembler` for rights-gated local preparation.

![Class diagram for preparing and handing off private client delivery packages](diagrams/class-structure.png)

### Behaviour — link collection, prompt rights re-verification, and curate proofs

Relinking a collection via `ChooseCollectionDialog` resets package readiness and emits `collection-linked-verify-rights-again`, while `ProofPreviewDialog` removes proofs (`proof-removed`) and empty `Selected` views offer `Show all proofs`.

![Sequence diagram for linking a collection and curating delivery proofs](diagrams/sequence-link-collection-and-curate-proofs.png)

### Behaviour — verify rights and prepare local client package

`ReviewPackageDialog` evaluates `RightsVerificationPolicy` against `/rights`, blocks export under `[Proposed production policy]` when any asset lacks active permission, and otherwise generates local watermarked metadata-stripped proofs (`ready` + `package-prepared-locally`) without remote upload.

![Sequence diagram for verifying rights and preparing a local client package](diagrams/sequence-prepare-local-package.png)

### Behaviour — record protected client handoff

In `ready` state (`Local package ready` and `Private proofing allowed`), `RecordHandoffDialog` persists a nonblank `Protected transfer or handoff reference` (`client-handoff-recorded`), blocks blank input with `invalid`, and preserves entered references on `failed` with `Try again`.

![Sequence diagram for recording protected client handoff](diagrams/sequence-record-handoff.png)

## Proof authorization and packaging

Link an explicit set of collection frames to an assignment and capture evidence per scope. Relinking invalidates permission. Snapshot selected proofs into a watermarked JPEG ZIP. Recheck assignment revision and consent before storing a package, downloading it or recording a handoff. No transfer is initiated.
