# Browse configured bots

## Overview

Quinntyne Life OS presents all locally configured AI bots (`Quinntyne` and `Shutter`) inside a directory running on the owner's loopback workspace (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; bot registration records and availability statuses reside strictly inside the local workspace host.

This feature realizes the `/bots` route (`pnR46vWBcHp7KHe5amHcQz`) within the AI bots, conversations and automation subsystem (`L1-006`). It lists each configured bot with its current availability status and purpose summary, provides direct navigation to messaging (`/chat`), profile management (`/bot-profile`), bot creation (`/new-bot`), and meeting scheduling (`/schedule`), and renders an `empty` state with a direct creation recovery CTA when zero bots exist.

- **bot directory** — read-only index of configured local bots displaying each bot's display name, status badge (`Available` or `Paused`), purpose summary, and direct route actions
- **bot summary card** — interactive entry representing one configured bot that opens `/bot-profile` when selected and offers a direct `Message` action routing to `/chat`

Under the proposed production policy for `L1-006`, every listed bot executes strictly within configured capability limits, requires explicit owner approval on `/review` before external or destructive side effects, and emits auditable execution records on `/activity`. In the current repository baseline, `docs/mocks/pages/bots/` (8 states) and `docs/mocks/notifications/bots-feedback/` (7 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature is a vertical read slice connecting the `/bots` directory page to the local bot store through the loopback workspace API. It introduces zero dialogs of its own and routes creation and configuration flows to `/new-bot`, `/bot-profile`, `/chat`, and `/schedule`. Concrete UI framework and storage engine selections remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/bots/*.html`** — static HTML mock screens for `default` (`Quinntyne` and `Shutter`), `empty` (`No bots configured` with `Open New bot` recovery CTA), `long`, and `Std7` resilience states (`loading`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/notifications/bots-feedback/*.html`** — static HTML notification mocks across standard feedback severities.

### Proposed frontend components

- **`BotsPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/bots`. It renders the `Create bot` button linking to `/new-bot`, a list of `BotSummaryCard` items (each linking to `/bot-profile` and exposing a `Message` action linking to `/chat?bot={botId}`), a `Plan a meeting` link to `/schedule`, and standard `Std7` plus `long` states (`loading`, `empty` offering `Create bot` / `Open New bot`, `error` with `Try again`, `offline` with `Offline · Saved copy` and `Reconnect`, `forbidden` with `Access required` and `View settings`, and `edge`).
- **`BotsApiClient`** — proposed typed loopback HTTP/IPC client calling `GET /api/bots` and caching the last-known read-only list for `offline` display.

### Proposed backend and domain types

- **`BotsController`** — proposed loopback API controller exposing `GET /api/bots`. It enforces loopback-only host/origin checks and owner authorization before reading bot records, returning `403` for `forbidden` callers.
- **`ListConfiguredBotsQuery` and `ListConfiguredBotsQueryHandler`** — proposed query and handler retrieving non-deleted local bots ordered for directory display and returning `BotDirectoryResult` with an explicit empty flag when zero bots exist.
- **`BotSummary`** — proposed read model projecting `BotId`, `Name`, `RoleLabel`, `PurposeSummary`, `Status` (`Available` or `Paused`), and `HasScheduledWork`.
- **`BotDirectoryStatus`** — proposed enumeration (`Available`, `Paused`).
- **`IBotDirectoryStore`** — proposed persistence port (`<TO SUPPLY>` local encrypted database) reading configured bot summaries.

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-015` | `L1-006` | `/bots` (`pnR46vWBcHp7KHe5amHcQz`) must list all local bots (`Quinntyne`, `Shutter`) with status and quick navigation to messaging, profile management, bot creation, and meeting scheduling. |

## Diagrams

### System context

The workspace owner views configured local bots inside Quinntyne Life OS on loopback and navigates directly to messaging, bot profile configuration, bot creation, or meeting scheduling.

![C4 system context for browsing configured bots](diagrams/c4-context.png)

### Containers

The `/bots` slice connects the Life OS Workspace App to the Local Workspace API over loopback, reading bot summaries from the Local Workspace Store without external network calls.

![C4 container view for browsing configured bots](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `BotsController` dispatches `ListConfiguredBotsQuery` to `ListConfiguredBotsQueryHandler`, which loads active and paused `BotSummary` projections through `BotDirectoryStore`.

![C4 component view for browsing configured bots](diagrams/c4-component.png)

### Class structure

`ListConfiguredBotsQueryHandler` reads `BotSummary` records from `IBotDirectoryStore`, projects `BotDirectoryStatus`, and wraps the list in `BotDirectoryResult`.

![Class diagram for browsing configured bots](diagrams/class-structure.png)

### Behaviour — list configured bots and navigate to related workflows

Loading `/bots` returns configured local bots (`Quinntyne`, `Shutter`) with current statuses and routes card activation to `/bot-profile`, `Message` to `/chat`, `Create bot` to `/new-bot`, and `Plan a meeting` to `/schedule`.

![Sequence diagram for listing configured bots and navigating to related workflows](diagrams/sequence-list-and-navigate-bots.png)

### Behaviour — handle zero-bot empty state and degraded directory responses

When zero bots exist, `/bots` displays the `empty` state with a `Create bot` recovery CTA; when unauthorized, disconnected, or failing, the page renders `forbidden`, `offline`, or `error` with `Try again`.

![Sequence diagram for handling empty and degraded bot directory states](diagrams/sequence-handle-empty-and-degraded-bots.png)

## Local execution (018–022)

Use protected bot profiles and message snapshots keyed by immutable bot ID. Check paused and deleted flags before dispatch. Offline retrieval ranks sentences from intentionally attached references and the current bot profile only. No tool execution, private record indexing or outbound requests. Removing a bot clears its profile and invalidates scheduled work while preserving authorship on earlier messages.
