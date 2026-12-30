# Schedule a meeting

## Overview

Within the meetings and minutes subsystem (`L1-008`), this feature provides the `/schedule` form (`hV7VLSvbFPVN29nSBeeA6H`) for creating one-off or recurring bot-assisted meeting series in `America/Toronto` time.

- **meeting series** — named one-off or recurring meeting schedule storing purpose, agenda, start date, local start time in `America/Toronto`, recurrence cadence, and participating bots
- **active bot participant** — configured local AI bot in active (non-paused) status eligible to join a scheduled meeting room
- **series name uniqueness** — domain invariant preventing creation of a new meeting series whose normalized name matches an existing series

The scheduler enforces two core domain rules before persisting a series: the series name shall be unique across existing series (`Choose a different series name.`), and at least two active bots (`Quinntyne`, `Shutter`, or other active workspace bots) shall be selected (`Choose at least two active bots.`). Because `/schedule` is a configuration form (`StdForm`), the `empty` page state is not applicable; form controls always open ready for input. No external calendar provider or public site backend is called.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/schedule/`, `docs/mocks/notifications/schedule-feedback/`), with no implemented application source code. All components, commands, entities, and stores below are proposed design types; the concrete UI framework, backend runtime, and local database engine remain `<TO SUPPLY>`.

- **`ScheduleMeetingPage`** — proposed frontend page component for `/schedule` supporting `StdForm` states (`default`, `loading`, `error`, `offline`, `forbidden`, `edge`, `invalid`, `submitting`, `success`, `read-only`) plus `duplicate`. It captures `Meeting name`, `Purpose`, `Agenda`, `Start date`, `Time in Toronto`, `Repeat` (`Once`, `Daily`, `Weekly`, `Every two weeks`, `Monthly`), and active bot checkboxes.
- **`MeetingsApiClient`** — proposed typed HTTP/IPC client submitting `ScheduleMeetingCommand` to the local loopback API while preventing duplicate submissions during `submitting`.
- **`MeetingsController`** — proposed local API controller exposing `GET /api/meetings/schedule-context` (active bots and access mode) and `POST /api/meetings/series`. It enforces write permission before invoking the command handler.
- **`ScheduleMeetingCommand`** — proposed command payload carrying `Name`, `Purpose`, `Agenda`, `StartDate`, `StartTimeToronto`, `Recurrence`, and `ParticipantBotIds`.
- **`ScheduleMeetingCommandHandler`** — proposed application handler coordinating validation via `MeetingScheduleValidator`, checking uniqueness against `MeetingRepository`, verifying active bot status via `BotDirectoryReadStore`, creating `MeetingSeries`, and persisting in one unit of work.
- **`MeetingScheduleValidator`** — proposed domain service validating nonblank required fields (`Meeting name`, `Start date`, `Time in Toronto`), valid `America/Toronto` time formatting, valid `MeetingRecurrence`, and a minimum of two active non-paused bots.
- **`MeetingSeries`** — proposed domain aggregate owning series identity, normalized name, schedule parameters in `America/Toronto`, selected `BotParticipantRef` list, and lifecycle status (`Active`, `Paused`).
- **`MeetingRecurrence`** — proposed enumeration: `Once`, `Daily`, `Weekly`, `EveryTwoWeeks`, `Monthly`.
- **`BotDirectoryReadStore`** — proposed local read port retrieving configured bots and their active or paused status.
- **`MeetingRepository`** — proposed persistence gateway checking series-name uniqueness and saving new `MeetingSeries` records to the encrypted local store.

**Failures, guards, and state transitions**

- **Duplicate series (`duplicate`)** — when `MeetingRepository` finds an existing series matching the submitted name (for example `Weekly planning`), `ScheduleMeetingCommandHandler` rejects creation and returns `Choose a different series name.` while preserving all entered fields.
- **Validation failure (`invalid`)** — when required fields are blank (for example `Enter a value for meeting name.`) or fewer than two active bots are chosen (`Choose at least two active bots.`), submission is blocked with field-linked errors and zero state mutation.
- **Submission and confirmation (`submitting` to `success`)** — while saving, inputs and `Save meeting` lock in `submitting` to prevent double writes. On commit, the page enters `success` (`Meeting saved`) and links back to `/meetings` (note: the static mock `docs/mocks/pages/schedule/success.html` renders `Open Calendar`, whereas `L2-023` specifies linking back to `/meetings`; the implementation shall provide the `/meetings` return link and may retain a secondary calendar link).
- **Read-only guard (`read-only`)** — when the caller lacks owner write permission, `ScheduleMeetingPage` disables all inputs and omits `Save meeting` beneath the `Read only` banner (`Only the workspace owner can change these records.`), and `[Proposed production policy]` `MeetingsController` rejects direct `POST` writes with HTTP `403`.
- **Service failure and offline (`error`, `offline`)** — when the local service fails or disconnects, entered field values remain intact and `Try again` or `Reconnect` recovery is presented.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-023` | `L1-008` | `/schedule` (`hV7VLSvbFPVN29nSBeeA6H`) must schedule one-off or recurring meetings (`Once`, `Daily`, `Weekly`, `Every two weeks`, `Monthly`) in `America/Toronto` time with participant validation and duplicate series detection. |

## Diagrams

### System context

The workspace owner schedules bot-assisted meeting series directly inside the local Life OS workspace without contacting external scheduling services.

![C4 system context for scheduling a meeting](diagrams/c4-context.png)

### Containers

The scheduler UI in the Life OS Workspace App posts the meeting series definition to the loopback Local Workspace API, which validates participants and persists the series in the Local Workspace Store.

![C4 container view for scheduling a meeting](diagrams/c4-container.png)

### Components

`MeetingsController` delegates `ScheduleMeetingCommand` to `ScheduleMeetingCommandHandler`, which runs `MeetingScheduleValidator`, checks active bots via `BotDirectoryReadStore`, constructs `MeetingSeries`, and persists via `MeetingRepository`.

![C4 component view for scheduling a meeting](diagrams/c4-component.png)

### Class structure

`ScheduleMeetingCommandHandler` coordinates `MeetingScheduleValidator`, `BotDirectoryReadStore`, and `MeetingRepository` to instantiate a validated `MeetingSeries` referencing `MeetingRecurrence` and two or more `BotParticipantRef` entries.

![Class diagram for scheduling a meeting](diagrams/class-structure.png)

### Behaviour — schedule a valid meeting series

`ScheduleMeetingPage` loads available active bots, locks controls during `submitting`, validates the `America/Toronto` schedule and participant count, persists the `MeetingSeries`, and renders `success` with navigation back to `/meetings`.

![Sequence diagram for scheduling a valid meeting series](diagrams/sequence-schedule-meeting.png)

### Behaviour — duplicate detection, validation failures, and read-only guard

The scheduler blocks duplicate series names with `Choose a different series name.`, blocks blank required fields or fewer than two active bots with inline errors, preserves user input on local service failure, and disables mutations in `read-only` mode.

![Sequence diagram for schedule validation, duplicate detection, and read-only guards](diagrams/sequence-schedule-validation-and-guards.png)

## Series and sessions (026–028)

Store recurring series as Toronto dates, times and recurrence rules. Recheck participants on each start. A live room records owner notes and local reference responses. End a session by snapshotting minutes and advancing recurring dates. Promote an individual note by creating a personal task.
