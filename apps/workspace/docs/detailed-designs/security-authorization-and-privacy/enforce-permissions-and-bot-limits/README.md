# Enforce permissions and bot limits

## Overview

Within the `security-authorization-and-privacy` subsystem (`L1-017`), every route, dialog, mutation endpoint, and autonomous bot action in Quinntyne Life OS operates under authoritative runtime authorization rather than presentation-only control hiding. Human callers encounter two restricted access postures across workspace screens (`forbidden` across all `39` app routes and `read-only` across `11` routes plus read-only inspection dialogs), while configured AI bots (`Quinntyne` and `Shutter`) execute within explicit capability boundaries and pause controls.

Key terms used in this design follow these definitions:

- **forbidden posture** — access denial state across any of the `39` workspace routes in which the runtime returns `403 Forbidden`, withholds all protected payload data, and renders `Access required` with a `View settings` recovery link
- **read-only posture** — viewer-only state on `11` workspace routes and inspection dialogs in which mutating UI controls render disabled or omitted and the backend rejects direct write requests with `403 Forbidden`
- **bot capability profile** — explicit allowlist of scoped read permissions, action capabilities, and operational limits assigned to a local bot on `/new-bot` and `/bot-profile`
- **paused bot status** — execution halt state on `/bot-profile`, `/chat`, and `/automations` that blocks chat replies and scheduled job runs until the owner resumes the bot

The `39` `forbidden` mock pages, `11` `read-only` mock pages, read-only detail dialogs, and `paused` bot states on `/chat`, `/bot-profile`, and `/automations` come from the approved design and local mock inventory. Safeguards marked `[Proposed production policy]` remain proposals for review covering mandatory backend write-permission checks on every API/IPC mutation, runtime enforcement of bot `Capabilities` and `Limits`, auditable `/activity` refusal records, and routing external or destructive bot actions through `/review`.

## Description

The repository currently provides static HTML illustrations of `forbidden`, `read-only`, and `paused` states in `docs/mocks/`; all server/IPC authorization guards, bot policy evaluators, and escalation handlers are proposed production types.

- **Implemented prototype baseline (`docs/mocks/`)** — `forbidden.html` across all `39` pages in `docs/mocks/pages/*/forbidden.html`, `read-only.html` across the `11` read-only-capable pages (`documents`, `shoot`, `rights`, `chat`, `bot-profile`, `new-bot`, `schedule`, `page-editor`, `release`, `new-site`, `settings`), read-only pull request, issue, activity, and release history dialogs in `docs/mocks/dialogs/`, and `paused.html` states in `docs/mocks/pages/chat/paused.html`, `docs/mocks/pages/bot-profile/paused.html`, and `docs/mocks/pages/automations/paused.html`.
- **`RouteAccessStateAdapter` (proposed frontend view adapter)** — inspects typed permission responses from the local host API; on HTTP `403` read denial it renders the `forbidden` screen (`Access required` with `View settings`) without mounting protected child views, and on `ViewerReadOnly` access it renders the `Read only` banner (`Only the workspace owner can change these records.` with `Check access`) while disabling form inputs, toggles, and dialog triggers.
- **`ChatComposerGuard` (proposed frontend component)** — disables message sending on `/chat` whenever the selected bot reports `Paused` status or the route posture is `read-only`, surfacing the `Paused` header badge until the owner activates `Resume` on `/bot-profile`.
- **`AuthorizationGuardMiddleware` (proposed backend HTTP/IPC middleware)** — evaluates caller `PrincipalContext` against `RoutePermissionPolicy` prior to executing any query or command across all `39` routes (`L2-059` AC1, AC2); unauthorized read or write requests on `forbidden` resources return `403 Forbidden` with an empty error envelope and zero domain payload, and direct write requests on `read-only` routes return `403 Forbidden` under `[Proposed production policy]`.
- **`BotExecutionDispatcher` (proposed application service)** — mediates every inbound `/chat` message prompt and `/automations` scheduled trigger targeting a configured `BotProfile` (`Quinntyne` or `Shutter`), checking `BotLifecycleStatus` before invoking model or tool execution (`L2-059` AC3).
- **`BotCapabilityPolicyEvaluator` (proposed domain policy engine)** — implements `[Proposed production policy]` (`L2-059` AC4) by comparing each proposed `BotToolAction` against the bot's active `Capabilities`, `Limits`, and scoped read grants (`Assigned tasks`, `Selected repositories`, `Approved photo collections`, `Meeting notes`).
- **`ApprovalEscalationService` and `ActivityAuditWriter` (proposed application collaborators)** — record an immutable refusal event in `/activity` whenever a bot requests an unlisted or out-of-limit action, and create a pending `OwnerReviewItem` in `/review` (`unread` / `pending`) whenever an otherwise permitted bot action carries external or destructive side effects.
- **`BotProfile`, `AccessPosture`, and `PolicyDecision` (proposed domain types)** — represent bot lifecycle state (`Active`, `Paused`, `Deleted`), route permission posture (`OwnerReadWrite`, `ViewerReadOnly`, `Forbidden`), and policy evaluation outcomes (`AllowLocal`, `BlockPaused`, `DenyOutOfScope`, `RequireOwnerApproval`).

Domain state transitions govern caller access evaluation, bot execution lifecycle, and bot action governance:

- **Caller authorization evaluation (`AccessEvaluationState`)** — evaluates each request into `Forbidden403` (zero payload returned, `forbidden` UI state), `ReadOnlyGranted` (queries allowed; mutating commands rejected with `403 Forbidden` and UI controls disabled across the `11` read-only routes), or `OwnerReadWriteGranted` (queries and validated mutations permitted).
- **Bot operational lifecycle (`BotLifecycleStatus`)** — transitions between `Active` and `Paused` via `/bot-profile` (`bot-paused` and `bot-resumed` notifications), or terminal `Deleted` after typed `delete-bot` confirmation; while `Paused`, both chat turns and scheduled automation triggers terminate immediately with `BlockPaused` and zero side effects.
- **Bot action authorization lifecycle (`BotActionState`)** — moves from `ProposedByBot` to `Evaluated`: actions within local read/draft bounds transition to `ExecutedLocally`; actions while paused transition to `HaltedPaused`; actions outside `Capabilities` or `Limits` transition to `RefusedAndLogged` (appending a denial record to `/activity`); and actions with external or destructive impact transition to `BlockedPendingReview` (opening a pending item on `/review` that executes only after explicit owner confirmation).

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-017`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-059` | `L1-017` | Every `forbidden` state (all 39 app routes via `Std8`/`Std7`/`StdForm`) and every `read-only` state (all 11 `read-only`-capable routes: `/documents`, `/shoot`, `/rights`, `/chat`, `/bot-profile`, `/new-bot`, `/schedule`, `/page-editor`, `/release`, `/new-site`, `/settings`, plus read-only PR/issue/activity/version dialogs) must reflect authoritative runtime permission checks rather than client-side UI hiding alone. **`[Proposed production policy]`** Every mutating API/IPC handler must verify the caller's write permission before modifying state and reject unauthorized writes with HTTP `403` (or IPC equivalent). Configured bots (`/bots`, `/bot-profile`, `/chat`, `/automations`) must execute strictly within their active `Capabilities` and `Limits`, honor `paused` status by blocking autonomous execution and chat replies, refuse unlisted actions with an auditable `/activity` entry, and route any external or destructive action through `/review` for explicit owner approval. |

## Diagrams

### System context

Workspace callers and scheduled automation triggers interact with the Life OS workspace, where runtime authorization governs route access, mutation rights, bot execution limits, `/review` approvals, and `/activity` audit entries.

![C4 system context for enforcing permissions and bot limits](diagrams/c4-context.png)

### Containers

The Workspace UI reflects `forbidden`, `read-only`, and `paused` states returned by the Local Host API, while backend middleware and domain policy services enforce identical `403` and bot-capability checks against direct API/IPC calls and background automation workers.

![C4 container view for enforcing permissions and bot limits](diagrams/c4-container.png)

### Components

`AuthorizationGuardMiddleware` protects all `39` route controllers and write handlers, while `BotExecutionDispatcher` and `BotCapabilityPolicyEvaluator` gate bot actions across `ActivityAuditWriter` and `ApprovalEscalationService`.

![C4 component view for enforcing permissions and bot limits](diagrams/c4-component.png)

### Class structure

`RoutePermissionPolicy` and `AuthorizationGuardMiddleware` model human route and mutation authorization, while `BotProfile`, `BotCapabilityPolicyEvaluator`, `BotToolAction`, and `PolicyDecision` model bot lifecycle and capability boundaries.

![Class diagram for enforcing permissions and bot limits](diagrams/class-structure.png)

### Behaviour — enforce `forbidden` and `read-only` route and mutation checks

When a caller requests a `forbidden` resource across any of the `39` routes, `AuthorizationGuardMiddleware` returns HTTP `403` with zero restricted data; when a caller accesses one of the `11` `read-only` routes, read queries return `ViewerReadOnly` metadata to disable editing controls while any direct mutating API/IPC request is rejected with HTTP `403` (`L2-059` AC1, AC2).

![Sequence diagram for enforcing forbidden and read-only authorization](diagrams/sequence-route-and-mutation-authorization.png)

### Behaviour — enforce paused-bot blocks, capability limits, and review escalation

When a chat prompt or scheduled automation targets a `paused` bot, `BotExecutionDispatcher` halts execution immediately; for an active bot under `[Proposed production policy]`, `BotCapabilityPolicyEvaluator` blocks unlisted or out-of-limit actions with an `/activity` refusal record and routes external or destructive actions to `/review` pending explicit owner approval (`L2-059` AC3, AC4).

![Sequence diagram for enforcing bot pause status, capability limits, and review escalation](diagrams/sequence-bot-capability-and-pause-enforcement.png)

## Restricted sessions (063)

Apply read-only mode before API dispatch and expose it through the access endpoint. A limited viewer can access only explicitly allowed pages and feeds. Return a recovery link without embedding any restricted record in forbidden responses.
