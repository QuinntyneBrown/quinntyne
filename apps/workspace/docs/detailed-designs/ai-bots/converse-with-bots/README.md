# Converse with AI bots

## Overview

Quinntyne Life OS provides private, local-first conversations with configured AI bots (`Shutter` and `Quinntyne`) inside the workspace host bound to loopback (`127.0.0.1` and `::1`). No workspace backend is exposed on public static websites; chat histories, attachment references, and paused-bot checks stay inside the local workspace host.

This feature realizes the `/chat` route (`cBj6s7AJ98wrWRWbHg6d61`) within the AI bots, conversations and automation subsystem (`L1-006`). It supports sending messages with optional local attachments, starting new conversations via `new-message`, blocking submissions to paused bots until resumed on `/bot-profile`, and disabling composer actions in `read-only` mode.

- **bot conversation** — private local message thread between the workspace owner and a single configured bot such as `Shutter` or `Quinntyne`
- **local attachment reference** — read-scoped pointer to a local workspace item (such as a photo collection, document, or project summary) staged in the `attached` state before sending
- **paused-bot guard** — runtime and UI block preventing message submission to a bot whose lifecycle status is `Paused` until resumed on `/bot-profile`

Under the proposed production policy for `L1-006`, bot actions triggered from chat operate strictly within configured capability limits, require explicit owner approval on `/review` before external or destructive side effects, and emit auditable execution records on `/activity`. In the current repository baseline, `docs/mocks/pages/chat/` (14 states), `docs/mocks/dialogs/new-message/` (3 states), `docs/mocks/dialogs/attachments/` (3 states), and `docs/mocks/notifications/chat-feedback/` (7 states) provide static HTML mocks. No production runtime code exists in the repository; the production design separates implemented mock artifacts from proposed runtime components.

## Description

The feature forms a vertical slice from the `/chat` composer and selection dialogs to the local conversation store, bot status store, and local bot execution dispatcher. Concrete UI framework, model provider adapter, and storage engine choices remain `<TO SUPPLY>`.

### Existing mock artifacts (implemented)

- **`docs/mocks/pages/chat/*.html`** — static HTML mock screens for `default` (`Shutter`), `quinntyne`, `attached`, `paused`, `invalid`, `submitting`, `success`, `read-only`, and `Std7` resilience states (`loading`, `empty`, `error`, `offline`, `forbidden`, `edge`).
- **`docs/mocks/dialogs/new-message/*.html`** — static HTML modal mocks (`default`, `busy`, `failed`; `invalid` not applicable) listing bots (`Quinntyne`, `Shutter`) and a link to `/new-bot`.
- **`docs/mocks/dialogs/attachments/*.html`** — static HTML modal mocks (`default`, `busy`, `failed`; `invalid` not applicable) offering local references (`Northern light · 6 photos`, `Studio session checklist`, `tutti · Project summary`).
- **`docs/mocks/notifications/chat-feedback/*.html`** — static HTML notification mocks across standard feedback severities.

### Proposed frontend components

- **`ChatPage`** — proposed page component (`<TO SUPPLY>` UI framework) mounted at `/chat`. It renders the conversation list, active thread header (showing bot role or `Paused` badge), composer with inline `invalid` feedback (`Enter a value for message.`), `attached` chip list, `submitting` lock, `success` confirmation, navigation links to `/bots` (`Manage bots`), `/bot-profile` (`Profile`), `/meetings`, `/collection`, and `/photograph`, and `read-only` / `Std7` states (`Offline · Saved copy`, `Access required`, `error` with `Try again`).
- **`NewMessageDialog`** — proposed modal selector (`new-message`) for switching or opening a conversation with a configured bot or routing to `/new-bot`, supporting `busy`, `failed` (`Try again`), and `Escape` dismissal.
- **`AttachmentsDialog`** — proposed modal selector (`attachments`) listing allowed local workspace items and returning selected references to place `ChatPage` into the `attached` state prior to sending.
- **`ChatApiClient`** — proposed typed loopback client calling `GET /api/chat/threads/{botId}`, `GET /api/chat/attachments`, and `POST /api/chat/threads/{botId}/messages`.

### Proposed backend and domain types

- **`ChatController`** — proposed loopback API controller exposing thread reads, attachment catalog reads, and message posting. It enforces loopback-only host/origin checks and rejects writes with `403` when the caller holds `read-only` or `forbidden` access.
- **`GetConversationQuery` and `GetConversationQueryHandler`** — proposed query and handler loading message history, active bot status (`Active` or `Paused`), and available threads.
- **`SendChatMessageCommand` and `SendChatMessageCommandHandler`** — proposed command and handler validating non-empty trimmed message text, verifying the target `BotProfile` is not `Paused`, checking that attached references fall within the bot's permitted read scope, persisting the user `ChatMessage`, and dispatching local bot reply execution. Under the proposed production policy (`L1-006`), any bot action exceeding configured capability limits or causing external side effects is blocked for `/review` approval and logged to `/activity`.
- **`ChatThread`, `ChatMessage`, and `AttachmentRef`** — proposed domain types modeling threads (`ThreadId`, `BotId`, `Messages`), messages (`MessageId`, `AuthorType`, `AuthorName`, `Body`, `Attachments`, `CreatedAt`), and staged local attachments (`ItemId`, `Kind`, `Label`).
- **`BotExecutionStatus` and `MessageSubmissionState`** — proposed enumerations (`Active`, `Paused`, `Deleted`; `Idle`, `Invalid`, `Submitting`, `Succeeded`, `Failed`).
- **`IChatStore`, `IBotStatusReader`, `IAttachmentCatalog`, and `IBotRuntimeDispatcher`** — proposed persistence and local bot dispatch ports (`<TO SUPPLY>` concrete adapters).

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-014` | `L1-006` | `/chat` (`cBj6s7AJ98wrWRWbHg6d61`) must provide private local conversations with configured bots (`Shutter`, `Quinntyne`), supporting attachments, starting new messages, paused-bot restrictions, and read-only access guards. |

## Diagrams

### System context

The workspace owner exchanges private local messages and local workspace attachments with configured bots inside Quinntyne Life OS on loopback. No workspace backend exists on public static websites, and under the proposed production policy external actions remain gated behind owner approval.

![C4 system context for conversing with AI bots](diagrams/c4-context.png)

### Containers

The `/chat` slice connects the Life OS Workspace App to the Local Workspace API over loopback, persisting private conversation histories in the Local Workspace Store and scheduling bot replies through the Local Bot Worker.

![C4 container view for conversing with AI bots](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `ChatController` routes thread reads and message submissions through `GetConversationQueryHandler` and `SendChatMessageCommandHandler`, which verifies `BotExecutionStatus`, checks attachment scope via `AttachmentCatalog`, persists messages via `ChatStore`, and dispatches local replies through `BotRuntimeDispatcher`.

![C4 component view for conversing with AI bots](diagrams/c4-component.png)

### Class structure

`ChatThread` composes `ChatMessage` entries and `AttachmentRef` pointers, while `SendChatMessageCommandHandler` consults `IBotStatusReader` to reject `Paused` bots before persisting and invoking `IBotRuntimeDispatcher`.

![Class diagram for conversing with AI bots](diagrams/class-structure.png)

### Behaviour — send a chat message with a local attachment

The owner opens `attachments` to attach a local item into the `attached` state, submits a non-empty message through `submitting` to `success`, and may switch threads via `new-message`.

![Sequence diagram for sending a chat message with a local attachment](diagrams/sequence-send-message-with-attachment.png)

### Behaviour — enforce empty-message, paused-bot, and read-only guards

The feature blocks blank messages (`invalid` with `Enter a value for message.`), rejects submissions when the target bot is `paused` until resumed on `/bot-profile`, disables composer controls and rejects API writes in `read-only` mode, and preserves input on `failed` dispatch.

![Sequence diagram for enforcing chat validation, paused-bot, and read-only guards](diagrams/sequence-guard-paused-and-read-only-chat.png)

## Local execution (018–022)

Use protected bot profiles and message snapshots keyed by immutable bot ID. Check paused and deleted flags before dispatch. Offline retrieval ranks sentences from intentionally attached references and the current bot profile only. No tool execution, private record indexing or outbound requests. Removing a bot clears its profile and invalidates scheduled work while preserving authorship on earlier messages.
