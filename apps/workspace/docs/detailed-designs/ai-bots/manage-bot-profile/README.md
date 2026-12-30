# Manage a bot profile

## Overview

Quinntyne Life OS centralizes each AI bot's configuration, execution state, capability boundaries, and lifecycle deletion inside a local-first workspace running on loopback (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; bot profiles, capability rules, and deletion workflows run strictly inside the local workspace host.

This feature realizes the `/bot-profile` route (`fuySvGigqg2BFqedci2fRE`) within the AI bots, conversations and automation subsystem (`L1-006`). It manages a configured bot (`Shutter` or `Quinntyne`) across six configuration tabs (`Purpose`, `Goals`, `Limits`, `Memories`, `Watchlist`, and `Capabilities`), pauses and resumes autonomous execution, enforces capability boundaries, and gates deletion behind exact typed name confirmation.

- **bot profile** — authoritative local configuration aggregate for one bot holding its six tabbed settings, lifecycle state (`Active`, `Paused`, or `Deleted`), and granted permissions
- **capability boundary** — configured set of `Limits` (such as `30 minutes per run · 3 runs daily`) and `Capabilities` (such as `Selected collections`) defining permitted local bot operations
- **typed deletion confirmation** — two-stage destructive guard requiring exact bot-name entry (`Type Shutter to confirm`) followed by an explicit `confirm` step before stopping the bot, revoking its permissions, and cancelling scheduled work while preserving historical message authorship

Under the proposed production policy for `L1-006` and `L2-016`, any bot action exceeding configured `Limits` or `Capabilities` or causing external or destructive side effects is blocked pending explicit owner approval on `/review` and logged as an auditable entry on `/activity`. That production policy remains a proposal for review rather than an already-implemented runtime feature. In the current repository baseline, `docs/mocks/pages/bot-profile/` (17 states), seven dialog folders (`edit-purpose`, `edit-goals`, `edit-limits`, `edit-memories`, `edit-watchlist`, `edit-capabilities`, `delete-bot`), and `docs/mocks/notifications/bot-profile-feedback/` (16 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature spans a vertical slice from `/bot-profile` and its seven modal dialogs to the bot configuration store, schedule cancellation service, approval inbox, and activity audit log. Concrete UI framework and persistence engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/bot-profile/*.html`** — static HTML mock screens covering `default` (`Shutter`), `quinntyne`, `paused`, six tab views (`tab-purpose`, `tab-goals`, `tab-limits`, `tab-memories`, `tab-watchlist`, `tab-capabilities`), `read-only`, `partial` (`Control center unavailable` with `Retry`), and `Std8` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/dialogs/edit-purpose/`, `edit-goals/`, `edit-limits/`, `edit-memories/`, `edit-watchlist/`, `edit-capabilities/`** — six tab edit dialogs, each with `default`, `busy`, `invalid`, and `failed` states.
- **`docs/mocks/dialogs/delete-bot/*.html`** — destructive deletion dialog with `default`, `busy`, `invalid` (`Type Shutter exactly to confirm deletion.`), `failed`, and `confirm` states.
- **`docs/mocks/notifications/bot-profile-feedback/*.html`** — static HTML notifications including `purpose-updated`, `goals-updated`, `limits-updated`, `memories-updated`, `memory-removed`, `watchlist-updated`, `capabilities-updated`, `bot-paused`, and `bot-resumed`.

### Proposed frontend components

- **`BotProfilePage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/bot-profile`. It renders the bot header (`Pause`/`Resume` toggle and `Message` link to `/chat`), six configuration tabs with `Edit` triggers and `Forget memory`, the control center linking to `/automations` (`Schedule a run`), `/review` (`Review actions`), `/settings` (`Policy and providers`), and `/studio`, plus `Delete bot`. It handles `read-only` (disabling all edits, pause/resume, and deletion), `partial` (keeping core profile tabs readable when the control center fails with an inline `Retry`), and `Std8` states.
- **`EditBotSectionDialog`** — proposed reusable modal component backing `edit-purpose`, `edit-goals`, `edit-limits`, `edit-memories`, `edit-watchlist`, and `edit-capabilities`. It blocks blank submission in `invalid` without mutating state, locks controls in `busy`, and retains typed input with `Try again` in `failed`.
- **`DeleteBotDialog`** — proposed two-step modal component implementing `delete-bot`. It validates exact case-sensitive match against the target bot name before enabling the `confirm` step, prevents duplicate submission in `busy`, and preserves context with `Try again` on `failed`.
- **`BotProfileApiClient`** — proposed typed loopback client calling profile read, section update, memory removal, pause/resume, and confirmed deletion endpoints and emitting the matching `*-updated`, `memory-removed`, `bot-paused`, and `bot-resumed` notifications.

### Proposed backend and domain types

- **`BotProfileController`** — proposed loopback API controller exposing `GET /api/bots/{botId}`, `PUT /api/bots/{botId}/sections/{section}`, `DELETE /api/bots/{botId}/memories/{memoryId}`, `POST /api/bots/{botId}/pause`, `POST /api/bots/{botId}/resume`, and `DELETE /api/bots/{botId}`. It enforces loopback checks and owner write authorization (`403` for `read-only` or `forbidden` callers).
- **`UpdateBotSectionCommand` and `UpdateBotSectionCommandHandler`** — proposed command and handler validating nonblank section content for each `BotProfileSection` (`Purpose`, `Goals`, `Limits`, `Memories`, `Watchlist`, `Capabilities`) and saving atomically.
- **`ToggleBotPauseCommand` and `ToggleBotPauseCommandHandler`** — proposed command and handler transitioning `BotProfile` between `Active` and `Paused` and signalling `IScheduleCoordinator` to halt or resume autonomous runs.
- **`DeleteBotCommand` and `DeleteBotCommandHandler`** — proposed command and handler verifying exact typed confirmation match and explicit `Confirmed = true`, stopping active execution, revoking granted permissions, cancelling scheduled automations via `IScheduleCoordinator`, soft-deleting or archiving the bot profile so historical chat messages preserve their original author name, and writing an audit entry.
- **`BotCapabilityPolicyGuard`** — proposed domain policy service realizing the proposed production policy (`L1-006`, `L2-016`): it evaluates every requested bot action against `BotProfile.Limits` and `BotProfile.Capabilities`, blocks actions outside bounds or carrying external/destructive side effects, creates a pending approval request via `IApprovalQueueWriter` for `/review`, and records an audit entry via `IActivityAuditWriter` for `/activity`.
- **`BotProfile`** — proposed domain aggregate holding `BotId`, `Name`, `RoleLabel`, `Status`, `Purpose`, `Goals`, `Limits`, `Memories`, `Watchlist`, and `Capabilities`, exposing `UpdateSection(...)`, `Pause()`, `Resume()`, `Delete(typedConfirmation, confirmed)`, and `EvaluateAction(action)`.
- **`BotLifecycleStatus`, `BotProfileSection`, and `ActionDecision`** — proposed enumerations (`Active`, `Paused`, `Deleted`; `Purpose`, `Goals`, `Limits`, `Memories`, `Watchlist`, `Capabilities`; `Allowed`, `RequiresOwnerApproval`, `Denied`).
- **`IBotProfileStore`, `IScheduleCoordinator`, `IApprovalQueueWriter`, and `IActivityAuditWriter`** — proposed persistence and cross-subsystem coordination ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-016` | `L1-006` | `/bot-profile` (`fuySvGigqg2BFqedci2fRE`) must manage a bot's configuration (`Shutter`, `Quinntyne`) across 6 tabs (`Purpose`, `Goals`, `Limits`, `Memories`, `Watchlist`, `Capabilities`), pause/resume execution, enforce capability boundaries, and require typed confirmation for deletion. |

## Diagrams

### System context

The workspace owner configures bot settings, pauses or resumes autonomous runs, and deletes bots through Quinntyne Life OS on loopback. Under the proposed production policy, out-of-bounds or external bot actions route through owner approval rather than executing directly.

![C4 system context for managing a bot profile](diagrams/c4-context.png)

### Containers

The `/bot-profile` slice connects the Life OS Workspace App to the Local Workspace API over loopback, persisting bot settings in the Local Workspace Store and coordinating pause/cancellation signals with the Local Bot Worker.

![C4 container view for managing a bot profile](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `BotProfileController` delegates section updates, pause/resume transitions, and confirmed deletions to dedicated handlers operating on `BotProfile`, while `BotCapabilityPolicyGuard` enforces proposed production policy boundaries by routing blocked actions to `ApprovalQueueWriter` and `ActivityAuditWriter`.

![C4 component view for managing a bot profile](diagrams/c4-component.png)

### Class structure

`BotProfile` owns its six `BotProfileSection` values and `BotLifecycleStatus` transitions (`Pause`, `Resume`, `Delete`), while `BotCapabilityPolicyGuard` evaluates `ProposedBotAction` requests and writes blocked actions to `IApprovalQueueWriter` and `IActivityAuditWriter`.

![Class diagram for managing a bot profile](diagrams/class-structure.png)

### Behaviour — edit profile sections and pause or resume a bot

Editing any of the six tabs validates nonblank input and emits its matching `*-updated` notification (while blank input triggers `invalid` without mutating state); toggling `Pause` or `Resume` transitions `BotLifecycleStatus`, halts or restores autonomous runs, and emits `bot-paused` or `bot-resumed`.

![Sequence diagram for editing bot profile sections and toggling pause or resume](diagrams/sequence-edit-profile-and-toggle-pause.png)

### Behaviour — delete a bot with exact typed confirmation

Invoking `delete-bot` validates an exact match against the bot name (`Shutter`), blocks mismatches in `invalid`, requires the explicit `confirm` step, and then stops the bot, revokes permissions, cancels scheduled work, and retains historical message authorship.

![Sequence diagram for deleting a bot with typed confirmation](diagrams/sequence-delete-bot-with-confirmation.png)

### Behaviour — enforce capability limits and route blocked actions (proposed production policy)

Under the proposed production policy for `L1-006` and `L2-016`, when a bot requests an action exceeding configured `Limits` or `Capabilities` or carrying external or destructive side effects, `BotCapabilityPolicyGuard` blocks execution, queues an owner approval request on `/review`, and records an audit event on `/activity`.

![Sequence diagram for enforcing bot capability boundaries under proposed production policy](diagrams/sequence-enforce-capability-boundary.png)

## Local execution (018–022)

Use protected bot profiles and message snapshots keyed by immutable bot ID. Check paused and deleted flags before dispatch. Offline retrieval ranks sentences from intentionally attached references and the current bot profile only. No tool execution, private record indexing or outbound requests. Removing a bot clears its profile and invalidates scheduled work while preserving authorship on earlier messages.
