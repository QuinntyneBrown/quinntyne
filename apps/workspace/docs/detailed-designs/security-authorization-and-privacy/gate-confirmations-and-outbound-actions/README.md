# Gate confirmations and outbound actions

## Overview

Within the `security-authorization-and-privacy` subsystem (`L1-017`), Quinntyne Life OS prevents accidental destructive mutations and unintended external communications by enforcing two structural guarantees: explicit two-step owner confirmation before high-impact workspace changes, and zero silent outbound network transmissions across client correspondence, static website releases, release history exports, and private client proof packages.

Key terms used in this design follow these definitions:

- **confirmation gate** — mandatory two-step interaction (`confirm` or `approve-this-change`) in which an initial action trigger mutates zero persistent state until the owner completes an explicit confirmation submission
- **zero-silent-outbound guarantee** — runtime rule prohibiting automatic SMTP transmission, HTTP webhook delivery, or remote CDN upload during email drafting, approval decisions, static site building, or proof package preparation
- **collection relink invalidation** — automatic reset of client delivery readiness whenever a different or updated photo collection is linked on `/delivery`, requiring fresh usage-rights verification on `/rights`
- **active usage permission** — verified, non-revoked client or public display consent record on `/rights` authorizing specific photographic assets for private delivery or public static release

The confirmation dialogs (`revoke-permission`, `delete-bot`, `restore-an-earlier-draft`, `approve-this-change`), local-only outbox drafts (`draft-email`), local static build and export flows (`/release` and `/history`), and delivery relink warning (`collection-linked-verify-rights-again`) come from the approved design and local mock inventory. The hard block preventing `/release` inclusion or `/delivery` export of any photograph lacking an active, non-revoked usage permission record in `/rights` carries `[Proposed production policy]` status for review.

## Description

The repository currently implements these confirmation dialogs, notifications, and local build screens as static HTML mocks; all confirmation token services, rights-verification gates, local outbox queues, and local static builders are proposed production types.

- **Implemented prototype baseline (`docs/mocks/`)** — `docs/mocks/dialogs/draft-email/*.html` and `clients` notifications (`draft-saved-locally`, `queued-for-review-nothing-sent`); `docs/mocks/pages/release/default.html` (`Approve & build locally`, notification `built-photography-quinton-com-r001`); `docs/mocks/pages/history/default.html`, `docs/mocks/dialogs/restore-an-earlier-draft/{default,confirm,busy,failed}.html`, and notification `static-folder-prepared-nothing-uploaded`; `docs/mocks/dialogs/revoke-permission/{default,confirm,busy,failed}.html` (`permission-revoked`); `docs/mocks/dialogs/delete-bot/{default,invalid,confirm,busy,failed}.html` (`Type Shutter to confirm`); `docs/mocks/dialogs/approve-this-change/{default,busy,failed}.html`; and `docs/mocks/pages/delivery/*.html` with notification `collection-linked-verify-rights-again`.
- **`ConfirmationDialogController` (proposed frontend modal controller)** — drives the two-phase confirmation sheets (`revoke-permission`, `delete-bot`, `restore-an-earlier-draft`, `approve-this-change`), validating exact bot-name typing on `delete-bot` (`Type Shutter exactly to confirm deletion.`), preventing duplicate clicks during `busy`, and offering `Try again` with zero mutation when a confirmation call fails (`failed`).
- **`OutboxDraftDialogComponent` and `ReleaseReviewPageComponent` (proposed frontend views)** — submit client email drafts to local storage or review queue on `/clients` without SMTP controls, and collect the three owner review checkboxes on `/release` (`I reviewed the public copy and links`, `Images have public display rights`, `Contact details and hostname are correct`) before invoking a local-only static build.
- **`ConfirmationGateService` (proposed application service)** — issues short-lived `ConfirmationChallenge` tokens when the owner initiates a gated action and rejects any commit command (`RevokePermissionCommand`, `DeleteBotCommand`, `RestoreDraftCommand`, `ApproveReviewItemCommand`) that lacks a confirmed challenge (`L2-060` AC3).
- **`DestructiveMutationHandlers` (proposed command handlers)** — execute confirmed state transitions atomically: revoking future package eligibility on `/rights` while noting previously delivered copies remain with the client; stopping a deleted bot, removing its permissions, cancelling its scheduled jobs, and preserving historical message authorship; replacing a site draft from `/history` while leaving published copies untouched; and transitioning a `/review` item to `decided` without triggering outbound email.
- **`LocalOutboxService` (proposed application service)** — saves `/clients` `draft-email` records locally (`draft-saved-locally`) or queues them for owner review (`queued-for-review-nothing-sent`) with zero SMTP or external HTTP client dependency (`L2-060` AC1).
- **`DeliveryCollectionLinkHandler` (proposed application handler)** — updates the linked collection on a `DeliveryPackage` (`/delivery`), immediately resets package readiness from `Ready` to `PendingRightsVerification`, and emits `collection-linked-verify-rights-again` (`L2-060` AC4).
- **`AssetRightsVerificationGate` (proposed domain policy service)** — enforces `[Proposed production policy]` (`L2-060` AC5) prior to `/release` static build execution and `/delivery` package export by querying `RightsRepository` for every included `AssetId`; if any asset has no permission record or a `Revoked` permission status, the gate aborts the build or export and returns the list of unverified `AssetId` values.
- **`LocalStaticBuildExporter` (proposed infrastructure adapter)** — writes `/release` (`releases/<site>/<rev>/public`, notification `built-photography-quinton-com-r001`) and `/history` (`Export static folder`, notification `static-folder-prepared-nothing-uploaded`) strictly to validated local disk folders with zero remote network upload (`L2-060` AC2).

Domain state transitions govern two-step confirmations, outbox correspondence, and rights-gated package/release readiness:

- **Confirmation gate lifecycle (`ConfirmationState`)** — starts at `Idle`; activating an initial trigger opens `AwaitingConfirmation` (zero domain mutation); mismatched typed confirmation on `delete-bot` enters `InvalidConfirmation` (`invalid`), backend unavailability enters `FailedNoMutation` (`failed`, retryable), modal dismissal (`Escape` or `Close`) returns to `Idle`, and explicit confirmation transitions to `ConfirmedCommitted`.
- **Client correspondence outbox lifecycle (`OutboxDraftStatus`)** — moves from `Composing` to `SavedLocally` (`Save draft` -> `draft-saved-locally`) or `QueuedForOwnerReview` (`Queue for review` -> `queued-for-review-nothing-sent`), with zero automatic transition to external transmission.
- **Delivery and release rights lifecycle (`PackageReadinessState`)** — moves from `Unlinked` to `LinkedPendingRightsVerification` upon linking a collection; active verified rights advance to `RightsVerifiedReady`; relinking any collection resets `RightsVerifiedReady` back to `LinkedPendingRightsVerification` (`collection-linked-verify-rights-again`); revoking a permission on `/rights` transitions affected assets to `PermissionRevoked`, causing `AssetRightsVerificationGate` to block subsequent `/delivery` package exports and `/release` builds under `[Proposed production policy]`.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-017`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-060` | `L1-017` | The system must enforce explicit owner confirmation or review before executing destructive, permission-revoking, approval, or publishing/delivery actions, and must guarantee zero silent outbound emails, network uploads, or external deployments. Specifically: `/clients` `draft-email` saves locally and queues for review (`draft-saved-locally`, `queued-for-review-nothing-sent`); `/release` builds static output locally (`built-photography-quinton-com-r001`) with zero upload; `/history` exports locally (`static-folder-prepared-nothing-uploaded`) and confirmation-gates `restore-an-earlier-draft` (`confirm`); `/rights` confirmation-gates `revoke-permission` (`confirm`); `/bot-profile` confirmation-gates `delete-bot` (`confirm`); `/review` confirmation-gates `Approve once` via `approve-this-change`; and `/delivery` triggers `collection-linked-verify-rights-again` whenever a collection is relinked. **`[Proposed production policy]`** The system must hard-block `/release` inclusion and `/delivery` package export for any photograph lacking an active, non-revoked usage permission record in `/rights`. |

## Diagrams

### System context

The workspace owner reviews and confirms destructive decisions, correspondence drafts, local static builds, and private delivery packages inside the local Life OS workspace, writing artifacts solely to local disk with zero automatic outbound network or email transmission.

![C4 system context for gating confirmations and outbound actions](diagrams/c4-context.png)

### Containers

The Workspace UI drives two-step confirmation dialogs and local release/delivery workflows against the Local Host API, which persists decisions and outbox drafts in the local workspace store and writes static builds and proof packages exclusively to local folders.

![C4 container view for gating confirmations and outbound actions](diagrams/c4-container.png)

### Components

`ConfirmationGateService` guards destructive and approval command handlers, `LocalOutboxService` queues correspondence without SMTP connectors, `DeliveryCollectionLinkHandler` resets readiness on collection relink, and `AssetRightsVerificationGate` blocks unpermitted exports before `LocalStaticBuildExporter` writes to disk.

![C4 component view for gating confirmations and outbound actions](diagrams/c4-component.png)

### Class structure

`ConfirmationChallenge` and `ConfirmationGateService` gate `DeleteBotCommand`, `RevokePermissionCommand`, `RestoreDraftCommand`, and `ApproveReviewItemCommand`, while `AssetRightsVerificationGate` validates `UsagePermissionRecord` status across `DeliveryPackage` and `StaticReleaseBuild`.

![Class diagram for gating confirmations and outbound actions](diagrams/class-structure.png)

### Behaviour — two-step confirmation gates for revocation, bot deletion, draft restore, and approval

Initiating `revoke-permission`, `delete-bot`, `restore-an-earlier-draft`, or `Approve once` opens a confirmation challenge with zero state mutation; typed name mismatches on `delete-bot` fail validation (`invalid`), disconnected service calls preserve pending state (`failed`), and only confirmed submissions commit the domain transition without sending external messages (`L2-060` AC3).

![Sequence diagram for two-step owner confirmation gates](diagrams/sequence-confirm-destructive-and-approval-gates.png)

### Behaviour — local-only outbox queuing, collection relink reset, and rights-gated local builds

Submitting `draft-email` on `/clients` queues the draft locally (`queued-for-review-nothing-sent`) with zero SMTP calls, relinking a collection on `/delivery` clears readiness with `collection-linked-verify-rights-again`, and `[Proposed production policy]` blocks `/release` builds or `/delivery` exports when any asset lacks an active `/rights` record while writing permitted outputs strictly to local disk (`L2-060` AC1, AC2, AC4, AC5).

![Sequence diagram for local-only outbox, collection relink reset, and rights-gated builds](diagrams/sequence-local-only-outbox-build-and-rights-gate.png)


## Local implementation

Check usage permissions again at release and download. Identify blocked frames. Keep queued client messages in the local review ledger and record the decision without sending. See [verification results](../../../verification.md).
