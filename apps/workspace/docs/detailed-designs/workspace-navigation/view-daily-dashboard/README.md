# View the daily dashboard

## Overview

The daily dashboard at `/today` (`sfRFouruLXRFqXPJZNrUL3`) is the default entry screen of Quinntyne Life OS. It aggregates the owner's day into a single loopback-served overview: the daily greeting, scheduled calendar items, checkable personal tasks, the featured photography collection, pending approvals awaiting review, and local service health status.

Key terms used across this slice:

- **daily dashboard** — workspace home view at `/today` aggregating schedule, personal tasks, featured photography, pending approvals, and service readiness
- **personal task** — checkable owner to-do item created from `add-a-task` on `/today` or promoted from `/issues` or `/meeting-room`
- **featured collection card** — daily photography highlight (`Collection of the day`, such as `Northern light`) linking to `/collection`
- **pending approval summary** — read-only count and list of owner decisions awaiting confirmation on `/review`

The repository currently holds static HTML mocks under `docs/mocks/pages/today/`, `docs/mocks/dialogs/add-a-task/`, and `docs/mocks/notifications/today-feedback/`. No production SPA or local backend service exists yet; all components, controllers, handlers, entities, and repositories below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/today/{default,loading,empty,error,offline,forbidden,edge,partial}.html`, `docs/mocks/dialogs/add-a-task/{default,busy,invalid,failed}.html`, and `docs/mocks/notifications/today-feedback/task-added.html`. The proposed production slice spans the dashboard UI, local aggregation endpoints, domain entities, and local storage.

### Proposed frontend components

- **`TodayDashboardPage`** — route component for `/today` implementing the `Std8` state machine (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`, `Partial`). In `Default`, it renders the daily greeting, the calendar summary (`09:00 Weekly planning`, `11:30 Studio walkthrough`, `16:00 Family skating`), checkable `My tasks` with completion count (`0 of 3 done`), the `Northern light` featured collection card linking to `/collection`, pending approvals linking to `/review`, and local service health linking to `/health`. It also opens global search (`search-workspace` via `Ctrl+K` / `Cmd+K`) and exposes navigation to `/calendar`, `/family`, `/business`, `/life-records`, `/chat`, `/meeting-room`, and `/shoot`.
- **`AddTaskDialog`** — modal dialog (`add-a-task`) accepting a required `Task` title across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Task` blocks persistence and displays `Enter a value for task.` linked to the input. A local disconnect enters `Failed`, preserves the typed task text, and offers `Try again`.
- **`TodayEmptyRecoveryPanel`** — empty-state view (`No plans for today`) rendered when `/today` has zero tasks and zero agenda items, providing direct recovery controls to open `AddTaskDialog` (`Add a task`) or navigate to `/calendar`.
- **`TodayApiClient`** — typed loopback client calling `GET /api/today`, `POST /api/tasks`, and `PATCH /api/tasks/{id}/completion`.

### Proposed backend and domain components

- **`TodayController`** — local API controller exposing `GET /api/today`, `POST /api/tasks`, and `PATCH /api/tasks/{id}/completion`. Under proposed production policy, loopback host verification and runtime owner authorization run prior to handler dispatch.
- **`GetTodayDashboardQuery`** and **`GetTodayDashboardQueryHandler`** — query and handler aggregating calendar items for the current Toronto date, personal tasks, featured photography collection metadata, pending approvals from `/review`, and service health from `/health`. When a secondary feed (such as pending approvals) fails, the handler returns a `Partial` payload marking only that section unavailable so healthy sections stay interactive.
- **`CreatePersonalTaskCommand`** and **`CreatePersonalTaskCommandHandler`** — command and handler validating nonblank `Title`, creating a `PersonalTask`, persisting it locally, and returning the created record so the UI emits the `task-added` notification.
- **`ToggleTaskCompletionCommand`** and **`ToggleTaskCompletionCommandHandler`** — command and handler flipping a `PersonalTask` between `Open` and `Completed`.
- **`PersonalTask`** — domain entity holding `Id`, `Title`, `Status` (`Open` or `Completed`), `Source` (`Today`, `Issues`, `MeetingRoom`), and `CreatedAt`. Its constructor and `ToggleCompletion()` method enforce nonblank title and valid completion transitions.
- **`TodayDashboardSnapshot`** — read model aggregating `DateLabel`, `CalendarItems`, `Tasks`, `FeaturedCollection`, `PendingApprovals`, `ServiceHealth`, and per-section `SectionAvailability`.
- **`PersonalTaskRepository`** and **`TodaySummaryReadRepository`** — proposed persistence adapters over the local embedded database (`<TO SUPPLY>`).

### Domain state transitions and failure handling

- **Dashboard states (`Std8`):** `Loading -> Default` when data exists; `Loading -> Empty` when both calendar items and tasks are empty (offering `Add a task` and `/calendar`); `Loading -> Partial` when a single panel such as pending approvals fails (rendering an inline unavailable notice with `Retry`); `Loading -> Error` on local service failure (`Try again`); `Any -> Offline` on disconnect (read-only cached view with `Reconnect`); `Loading -> Forbidden` on denied access (`View settings`).
- **Task lifecycle:** `PersonalTask` starts in `Open` after `add-a-task` passes nonblank validation and transitions bidirectionally between `Open` and `Completed` via `ToggleCompletion()`.
- **Dialog failure handling:** Blank `Task` transitions `AddTaskDialog` from `Default` to `Invalid` (`Enter a value for task.`); valid submission transitions `Default -> Busy` (locking duplicate submits) and then closes with `task-added` notification, or enters `Failed` with preserved input and `Try again`. Under proposed production policy, mutations exceeding `200 ms` show `Busy` and operations exceeding `30 s` time out into `Failed`.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-001`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-003` | `L1-001` | `/today` (`sfRFouruLXRFqXPJZNrUL3`) must serve as the daily workspace home showing the greeting, day's calendar summary, personal task list, featured photography collection, pending approvals, and service health status. |

## Diagrams

### System context

The workspace owner reviews the daily schedule, tasks, featured photography, pending approvals, and service health inside the local Life OS workspace host.

![C4 system context for viewing the daily dashboard](diagrams/c4-context.png)

### Containers

`TodayDashboardPage` in the browser UI reads aggregated daily data and writes personal tasks through the loopback local API backed by the local workspace store.

![C4 container view for viewing the daily dashboard](diagrams/c4-container.png)

### Components

Inside the local API, `TodayController` routes dashboard reads to `GetTodayDashboardQueryHandler` and task mutations to `CreatePersonalTaskCommandHandler` and `ToggleTaskCompletionCommandHandler`.

![C4 component view for viewing the daily dashboard](diagrams/c4-component.png)

### Class structure

`TodayDashboardPage` renders `TodayDashboardSnapshot` and hosts `AddTaskDialog`, while backend handlers manage `PersonalTask` entities and section availability flags across repositories.

![Class diagram for viewing the daily dashboard](diagrams/class-structure.png)

### Behaviour — load daily dashboard with empty and partial recovery

Loading `/today` aggregates five workspace feeds into `TodayDashboardSnapshot`, rendering the populated view in `Default`, the task and `/calendar` recovery prompt in `Empty`, or an inline section `Retry` in `Partial`.

![Sequence diagram for loading the daily dashboard](diagrams/sequence-load-daily-dashboard.png)

### Behaviour — add and complete a personal task

Submitting `add-a-task` validates nonblank `Task` input, persists a new `PersonalTask` in `Open` state, and emits `task-added`, while blank input blocks in `Invalid` (`Enter a value for task.`) and local disconnect preserves input in `Failed`.

![Sequence diagram for adding and completing a personal task](diagrams/sequence-add-personal-task.png)

## Task persistence (005)

The dashboard loads tasks from GET /api/tasks. POST validates a trimmed title and returns a new SQLite row. PATCH accepts an explicit completion flag for an existing ID. Keep the dialog open on failure and restore a checkbox if its update fails. The owner database lives outside the repository. Tests use isolated databases.

## Dashboard summary (007)

Use Toronto local dates and owner preferences. Combine the existing tasks and agenda with the latest collection, pending decisions and health links. Independent requests isolate failures. Empty workspaces contain no synthetic client or household data.

### Task capture (005)

The archived Today design kXZogrSDS6AkdxRvcYGnM4 uses a 475 px modal inside a sheet with 16 px padding and light overlay #19221c63. The default mock agrees on desktop size, shadow and hint but uses a darker light overlay and fills the phone. Scope the design values to task capture. Keep the existing dark scrim, native modal focus, Cancel and enabled submission for L2-003 blank validation. Other dialogs retain their tokens.

### Single-column Today (007)

The 390 × 844 design-mobile pair in 129 shows 18 px between tasks and agenda, collection and approvals, and approvals and health. The stack boundary is 16 px and the final margin 60 px. The default mock has 18 px inside stacks at 390 and 1280 in both themes. Reuse the desktop gap calculation at 660 px and below. Subtract space-1 from space-16 for the bottom inset. Keep intermediate and desktop geometry unchanged.

### Today agenda rail (007, 129)

The pinned phone pair (7d3508ee) places the event title at x=112. The 48 px time column starts at x=33 and the rail adds a 1 px border and 20 px inset. The default mock confirms a 10 px gap at 390 and 14 px at 1280 in both themes. Reuse the compact Calendar and task spacing rule for Today through 660 px. Keep time widths, shared tokens and wider layouts unchanged.

### Today agenda markers (007)

The phone pair places the first marker at x=87 through 95 and y=382 through 390. The mock uses a 9 px circle at left -5 px and top 6 px in both themes. In light mode cover the rail with a space-1 ring using the surface token. Dark mode leaves the rail intact. Scope this rule to Today to preserve Calendar and the health indicator. Retain the time weight after the 550 trial increased differences in five views.

### Today tablet insets (007, 129)

The pinned tablet pair (abd9d57b) places the first dot at x=97. The 768 px mock puts the card at x=22 and the rail at x=101. Use the 28 px top inset and 22 px side inset from the mock between 661 and 1020 px. Continue the 16 px phone card padding through 1020 px, excluding the full-bleed collection and service strip. Keep Calendar independent.

### Today collection cover (007, 129)

The Today mock at 390, 768 and 1280 px uses #131b1645 at the top, transparent at 30% and #0e110fd9 at the bottom in both themes. Use the mock colors locally on the existing overlay. The shared palette has no matching overlay. Preserve the photo crop and caption layout.

### Today link indicators (007, 129)

The pinned phone view shows stroked chevrons. The Today default mock at 390, 768 and 1280 px in both themes uses the iconography foundation’s chevron-right at 15 px for events and 16 px for approvals. Append a fixed-size SVG with currentColor and aria-hidden to each link. Keep the leading approval badge separate. Preserve weekly Calendar and the existing link names.
