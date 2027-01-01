# Schedule events on the weekly calendar

## Overview

The weekly calendar at `/calendar` (`kETijZcrndAQUp57uGTAyq`) organizes seven days of local schedule entries in Toronto time (`America/Toronto`) alongside weekly personal tasks. It links schedule cards directly to meetings (`/meeting-room`) and photography shoots (`/shoot`) while surfacing cross-domain personal tasks originating from `/today`, `/issues`, and `/meeting-room`.

Key terms used across this slice:

- **day index** — zero-based selector (`0` through `6`, corresponding to `view-5-0` through `view-5-6`) identifying which day of the seven-day week renders in the day agenda pane
- **calendar event** — locally persisted schedule entry carrying a title, Toronto time label, day index, category (`Meeting`, `Photography`, `Family`, `Personal`), and optional linked route (`/meeting-room` or `/shoot`)
- **cross-domain task handoff** — personal task created on `/today`, promoted from `/issues`, or captured from `/meeting-room` and surfaced in the weekly task list on `/calendar`

The repository currently holds static HTML mocks under `docs/mocks/pages/calendar/`, `docs/mocks/dialogs/new-event/`, and `docs/mocks/notifications/calendar-feedback/`. No production frontend or local backend service exists yet; all runtime components, controllers, handlers, domain entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/calendar/{default,loading,empty,error,offline,forbidden,edge,partial,view-5-0..view-5-6}.html`, `docs/mocks/dialogs/new-event/{default,busy,invalid,failed}.html`, and `docs/mocks/notifications/calendar-feedback/event-saved.html`. The proposed vertical slice connects the weekly calendar view and `new-event` dialog to local calendar and task storage.

### Proposed frontend components

- **`WeeklyCalendarPage`** — route component for `/calendar` implementing `Std8` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`, `Partial`) plus seven day-selector views (`view-5-0` through `view-5-6`). Selecting day index `0` through `6` updates the active day pane to display that day's scheduled items or an empty-day prompt (`No events. Add one to reserve time.`). Activating a meeting card navigates directly to `/meeting-room`; activating a shoot card navigates directly to `/shoot`. Header and sub-navigation link to `/schedule` (`New meeting`), `/today`, `/family`, `/business`, and `/life-records`.
- **`WeeklyTasksPanel`** — secondary panel displaying `This week's tasks` sourced from `/today`, `/issues`, and `/meeting-room`. When the task feed degrades (`Partial` state), healthy calendar days stay interactive while the panel renders `This week's tasks unavailable` with a `Retry` control.
- **`NewEventDialog`** — modal dialog (`new-event`) collecting `Event` (required) and `Time` (Toronto time) across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Event` blocks persistence and shows `Enter a value for event.` linked to the `Event` field without mutating calendar data. Submitting valid values transitions through `Busy`, persists locally, closes the dialog, and emits `event-saved`. A local disconnect enters `Failed`, preserves both typed values, and offers `Try again`.
- **`CalendarApiClient`** — typed loopback client calling `GET /api/calendar/week` and `POST /api/calendar/events`.

### Proposed backend and domain components

- **`CalendarController`** — local API controller exposing `GET /api/calendar/week?weekStart={date}` and `POST /api/calendar/events`. Under proposed production policy, loopback host verification and runtime owner authorization run prior to handler dispatch.
- **`GetWeeklyCalendarQuery`** and **`GetWeeklyCalendarQueryHandler`** — query and handler loading seven days of `CalendarEvent` entries (indexed `0` through `6` in `America/Toronto` time) together with weekly `CrossDomainTaskSummary` items promoted from `/today`, `/issues`, and `/meeting-room`. If the task read fails while calendar storage succeeds, the handler returns a `Partial` flag for `TasksAvailability`.
- **`CreateCalendarEventCommand`** and **`CreateCalendarEventCommandHandler`** — command and handler validating nonblank `EventTitle` and valid `TimeLabel` format, constructing a `CalendarEvent`, persisting it locally, and returning the saved record.
- **`CalendarEvent`** — domain entity holding `Id`, `Title`, `DayIndex` (`0..6`), `TimeLabel`, `TimeZoneId` (`America/Toronto`), `Category` (`CalendarEventCategory`), and optional `LinkedRoute` (`/meeting-room` or `/shoot`). Its factory validates nonblank `Title` and day bounds `0..6`.
- **`CalendarEventRepository`** and **`WeeklyTaskReadRepository`** — proposed local persistence adapters over the embedded database (`<TO SUPPLY>`).

### Domain state transitions and failure handling

- **Day selection transitions:** Selecting any day tab `0..6` transitions `ActiveDayIndex` (`view-5-0` through `view-5-6`) locally within `<= 100 ms` (proposed performance budget) and filters rendered items to the matching day.
- **Event creation transitions:** `Default -> Invalid` when `Event` is blank or `Time` fails validation (zero mutations); `Default -> Busy` on valid submit (preventing duplicate writes); `Busy -> Closed` on commit with `event-saved` notification; `Busy -> Failed` on local service disconnect (preserving `Event` and `Time` inputs with `Try again`).
- **Card routing transitions:** Activating an event whose `Category` is `Meeting` routes to `/meeting-room`; activating an event whose `Category` is `Photography` routes to `/shoot`.
- **Resilience and proposed policies:** `Std8` handles `Error` (`Try again`), `Offline` (cached week view with `Reconnect` and disabled `Event` creation), `Forbidden` (`View settings`), and `Partial` (degraded task panel with `Retry`). Runtime `403` enforcement and `200 ms` busy / `30 s` timeout budgets remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-002`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-004` | `L1-002` | `/calendar` (`kETijZcrndAQUp57uGTAyq`) must provide a 7-day weekly schedule view (`view-5-0`..`view-5-6`), validated local event creation, and navigation to related meeting, shoot, and household views, complementing task handoffs from `/today`, `/issues`, and `/meeting-room`. |

## Diagrams

### System context

The workspace owner browses the seven-day schedule, creates local events, and jumps to linked meetings or shoots inside the local Life OS workspace host.

![C4 system context for scheduling events on the weekly calendar](diagrams/c4-context.png)

### Containers

`WeeklyCalendarPage` communicates over loopback with the local API, which reads and persists calendar events and cross-domain tasks in the local workspace store.

![C4 container view for scheduling events on the weekly calendar](diagrams/c4-container.png)

### Components

Inside the local API, `CalendarController` dispatches weekly schedule reads to `GetWeeklyCalendarQueryHandler` and event creation to `CreateCalendarEventCommandHandler`, backed by `CalendarEventRepository` and `WeeklyTaskReadRepository`.

![C4 component view for scheduling events on the weekly calendar](diagrams/c4-component.png)

### Class structure

`WeeklyCalendarPage` tracks the active day index (`0..6`) and `WeeklyCalendarSnapshot`, while `CreateCalendarEventCommandHandler` validates and persists `CalendarEvent` entities with category-based route links.

![Class diagram for scheduling events on the weekly calendar](diagrams/class-structure.png)

### Behaviour — browse weekly days and route to linked domains

Loading `/calendar` populates seven day buckets and weekly cross-domain tasks (supporting `Partial` task fallback), switching days `0` through `6` renders the matching `view-5-*` agenda, and activating meeting or shoot cards routes directly to `/meeting-room` or `/shoot`.

![Sequence diagram for browsing the weekly calendar and routing to meetings or shoots](diagrams/sequence-browse-week-and-route.png)

### Behaviour — create a validated local calendar event

Opening `new-event` validates required `Event` and `Time` fields, blocks blank `Event` submission in `Invalid` (`Enter a value for event.`) with zero state changes, locks duplicate submits in `Busy`, persists locally with `event-saved`, and preserves inputs on disconnect in `Failed`.

![Sequence diagram for creating a validated local calendar event](diagrams/sequence-create-calendar-event.png)

## Local events (008)

Use a local ISO calendar date and 24-hour wall time in SQLite. The selected date travels in the URL so reload and search preserve it. Each event has an optional meeting or shoot destination. Both Today and Calendar read the same events. Reject malformed dates and times before inserting.

## Back navigation verification (008)

Browser history can restore Calendar before the events response arrives. Delay the next events read after opening a destination and wait for its named link to reappear on the selected date before checking the exact row count. Keep the browser timeout and verify both destinations. This changes test synchronization only.
