# Create a local bot

## Overview

Quinntyne Life OS enables the workspace owner to define new narrow-purpose local AI bots inside the loopback workspace host (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; bot creation, duplicate checks, and least-privilege defaults execute exclusively inside the local workspace host.

This feature realizes the `/new-bot` route (`ieEc8TNcdRUVVhgqjWYD41`) within the AI bots, conversations and automation subsystem (`L1-006`). It creates a local bot with explicit read scopes (`Assigned tasks`, `Selected repositories`, `Approved photo collections`, and `Meeting notes`), prevents duplicate bot names, enforces least-privilege defaults, and disables form submission in `read-only` mode.

- **scoped read permission** — explicit opt-in capability chosen at creation time from four bounded workspace areas (`Assigned tasks`, `Selected repositories`, `Approved photo collections`, and `Meeting notes`)
- **least-privilege bot default** — baseline security posture giving every newly created bot zero access to other bots' memories or private records and requiring explicit owner review for external actions
- **duplicate-name guard** — case-insensitive uniqueness check blocking creation with `Choose a unique name.` when a bot name already exists (such as `Shutter`)

Under the proposed production policy for `L1-006`, newly created bots execute strictly within configured capability limits, require explicit owner approval on `/review` before external or destructive side effects, and emit auditable execution records on `/activity`. In the current repository baseline, `docs/mocks/pages/new-bot/` (11 states; `empty` not applicable because configuration forms always open with their controls) and `docs/mocks/notifications/new-bot-feedback/` (7 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature is a vertical form slice linking `/new-bot` to the bot creation command handler, duplicate-name index, and local bot store. It uses zero modal dialogs and transitions back to `/bots` upon cancellation or successful creation. Concrete UI framework and storage engine selections remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/new-bot/*.html`** — static HTML mock screens covering `default`, `duplicate` (`Choose a unique name.`), `invalid` (`Enter a value for name.`), `submitting`, `success` (`Scout created` with `Open Bots` link), `read-only` (`Only the workspace owner can change these records.`), and `StdForm` states (`loading`, `error`, `offline`, `forbidden`, `edge`; `empty` marked not applicable).
- **`docs/mocks/notifications/new-bot-feedback/*.html`** — static HTML notification mocks across standard feedback severities.

### Proposed frontend components

- **`NewBotPage`** — proposed form page component (`<TO SUPPLY>` UI framework) mounted at `/new-bot`. It collects `Name`, `Purpose`, and four `Allow this bot to read` checkboxes (`Assigned tasks`, `Selected repositories`, `Approved photo collections`, `Meeting notes`), displays a live preview noting that external actions require review and that the bot starts without access to other bots' memories or private records, locks submission in `submitting`, renders inline errors for `invalid` and `duplicate` while preserving entered values, renders `success` linking to `/bots`, disables all inputs and `Create bot` in `read-only` mode with the owner-only banner and `Check access`, and renders `StdForm` error/offline/forbidden states.
- **`NewBotApiClient`** — proposed typed loopback client calling `POST /api/bots` and mapping `400` validation responses, `409` duplicate conflicts, `403` read-only/forbidden responses, and `503` failures into form states.

### Proposed backend and domain types

- **`BotsCreationController`** — proposed loopback API controller exposing `POST /api/bots`. It enforces loopback-only host/origin checks and rejects writes with `403` when the caller lacks owner write permission (`read-only` or `forbidden`).
- **`CreateBotCommand` and `CreateBotCommandHandler`** — proposed command and handler validating nonblank `Name` and `Purpose`, checking case-insensitive name uniqueness through `IBotUniquenessChecker`, constructing a new `BotDefinition` via `BotDefinition.CreateLeastPrivilege(...)` (setting `CanReadOtherBotMemories = false`, `CanReadPrivateRecords = false`, and `RequiresOwnerReviewForExternalActions = true`), persisting the record via `IBotRepository`, and recording an audit event via `IActivityAuditWriter`.
- **`BotDefinition`** — proposed domain aggregate representing a newly created bot (`BotId`, `Name`, `NormalizedName`, `Purpose`, `ReadScopes`, `CanReadOtherBotMemories`, `CanReadPrivateRecords`, `RequiresOwnerReviewForExternalActions`, `Status`).
- **`BotReadScope`** — proposed enumeration (`AssignedTasks`, `SelectedRepositories`, `ApprovedPhotoCollections`, `MeetingNotes`).
- **`IBotUniquenessChecker`, `IBotRepository`, and `IActivityAuditWriter`** — proposed persistence and audit ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-017` | `L1-006` | `/new-bot` (`ieEc8TNcdRUVVhgqjWYD41`) must create a new local bot with scoped read permissions (`Assigned tasks`, `Selected repositories`, `Approved photo collections`, `Meeting notes`), duplicate-name prevention, and least-privilege defaults. |

## Diagrams

### System context

The workspace owner creates a new least-privilege local bot inside Quinntyne Life OS on loopback. No workspace backend exists on public static websites, and created bots remain isolated from other bots' memories and private records by default.

![C4 system context for creating a local bot](diagrams/c4-context.png)

### Containers

The `/new-bot` slice connects the Life OS Workspace App to the Local Workspace API over loopback, validating uniqueness and persisting new bot definitions in the Local Workspace Store.

![C4 container view for creating a local bot](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `BotsCreationController` dispatches `CreateBotCommand` to `CreateBotCommandHandler`, which verifies name uniqueness via `BotUniquenessChecker`, constructs a least-privilege `BotDefinition`, saves it through `BotRepository`, and writes an audit entry via `ActivityAuditWriter`.

![C4 component view for creating a local bot](diagrams/c4-component.png)

### Class structure

`CreateBotCommandHandler` handles `CreateBotCommand`, queries `IBotUniquenessChecker`, invokes `BotDefinition.CreateLeastPrivilege(...)` with selected `BotReadScope` values, and persists the aggregate via `IBotRepository`.

![Class diagram for creating a local bot](diagrams/class-structure.png)

### Behaviour — create a least-privilege local bot

Submitting a unique name, valid purpose, and selected read scopes creates a bot with zero default access to other bots' memories or private records, requires review for external actions, transitions `submitting` to `success`, and navigates back to `/bots`.

![Sequence diagram for creating a least-privilege local bot](diagrams/sequence-create-least-privilege-bot.png)

### Behaviour — reject duplicate names, invalid input, and read-only access

Submitting an existing bot name (such as `Shutter`) returns `duplicate` (`Choose a unique name.`), blank required inputs trigger `invalid`, `read-only` access disables controls and rejects API writes with `403`, and local service failures preserve form values with `Try again`.

![Sequence diagram for rejecting duplicate names, invalid inputs, and read-only bot creation](diagrams/sequence-reject-duplicate-and-read-only-creation.png)

## Local execution (018–022)

Use protected bot profiles and message snapshots keyed by immutable bot ID. Check paused and deleted flags before dispatch. Offline retrieval ranks sentences from intentionally attached references and the current bot profile only. No tool execution, private record indexing or outbound requests. Removing a bot clears its profile and invalidates scheduled work while preserving authorship on earlier messages.
