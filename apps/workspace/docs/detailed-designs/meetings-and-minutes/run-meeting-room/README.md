# Run a structured meeting room

## Overview

Within the meetings and minutes subsystem (`L1-008`), this feature provides the `/meeting-room` workspace (`tiSJShB6GpPo3Lg9bF1et5`) where the owner conducts structured bot-assisted meetings across three views: `Agenda`, `Discussion`, and `Minutes`.

- **meeting session** — single execution instance of a scheduled meeting series that tracks participant readiness, live discussion entries, owner notes, saved minutes, and follow-up actions
- **participant readiness** — current availability state (`Ready` or `Skipped`) of each assigned local bot before and during a session
- **action handoff** — promotion of a meeting follow-up item into the owner's personal tasks (`/today`) or, when an action leaves the workspace, routing into the owner approval inbox (`/review`)

A session cannot transition to `live` unless at least two active bots report `Ready`. When a participant is unavailable (for example `Shutter` in `Skipped` status), the room enters `not-enough-participants`, displays `Two active bots are required to start.`, and blocks session start. Once started, the owner records discussion notes (`note-recorded`), concludes the session via `End & save minutes` (`minutes-saved`), pauses or resumes the underlying series (`schedule-updated`), and promotes local follow-up actions (`added-to-personal`). Any action with external side effects remains gated behind separate owner approval on `/review`. No external conferencing service or public site backend participates in this slice.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/meeting-room/`, `docs/mocks/notifications/meeting-room-feedback/`), with no implemented application source code. All components, commands, entities, and ports below are proposed design types; the concrete UI framework, local bot execution runtime, and database engine remain `<TO SUPPLY>`.

- **`MeetingRoomPage`** — proposed frontend page component for `/meeting-room` rendering `Std8` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`, `partial`), tabs (`tab-agenda`, `tab-discussion`, `tab-minutes`), and session states (`live`, `minutes`, `not-enough-participants`). It exposes `All meetings` (`/meetings`), `Start now`, `End & save minutes`, `Add a note`, `Create follow-up task`, and `Pause schedule`.
- **`MeetingRoomApiClient`** — proposed typed HTTP/IPC client calling loopback room endpoints and delivering typed feedback notifications (`schedule-updated`, `minutes-saved`, `note-recorded`, `added-to-personal`).
- **`MeetingRoomController`** — proposed local API controller exposing `GET /api/meetings/{id}/room`, `POST /api/meetings/{id}/start`, `POST /api/meetings/{id}/notes`, `POST /api/meetings/{id}/end`, `POST /api/meetings/{id}/actions/promote`, and `POST /api/meetings/{id}/schedule/toggle-pause`.
- **`MeetingSessionApplicationService`** — proposed application coordinator dispatching session lifecycle transitions, note recording, minutes saving, action promotion, and schedule pausing.
- **`MeetingSession`** — proposed domain aggregate owning the `MeetingSessionStatus` state machine (`Scheduled`, `BlockedInsufficientParticipants`, `Live`, `MinutesSaved`), `ParticipantReadiness` list, `MeetingNote` collection, `MeetingMinutes`, and `MeetingActionItem` list. Its `Start()` method rejects start when fewer than two participants are `Ready`.
- **`MeetingSessionStatus`** — proposed enumeration: `Scheduled`, `BlockedInsufficientParticipants`, `Live`, `MinutesSaved`.
- **`ParticipantReadiness`** — proposed value object holding `BotId`, `DisplayName`, and `ParticipantStatus` (`Ready`, `Skipped`, `Unavailable`).
- **`MeetingNote`** — proposed entity recording timestamped owner or bot discussion remarks.
- **`MeetingMinutes`** — proposed value object storing saved decisions and next-step summaries persisted upon `End & save minutes`.
- **`MeetingActionItem`** — proposed entity classifying each follow-up item as `LocalPersonalTask` or `ExternalEffect` (which requires `/review` gating).
- **`MeetingSessionRepository`** — proposed persistence gateway loading and committing `MeetingSession` state in the local encrypted store.
- **`PersonalTaskHandoffPort`** — proposed cross-domain application port creating personal tasks visible on `/today` (`L1-002`).
- **`ApprovalInboxPort`** — proposed cross-domain application port queuing external-effect proposals into `/review` (`L1-007`) without executing outbound side effects.

**Domain state transitions and failure handling**

- **Minimum-participant guard (`not-enough-participants`)** — `MeetingSession.Start()` verifies `Ready` bot count `>= 2`. When fewer than two active bots are ready, the room stays in `BlockedInsufficientParticipants` (`Two active bots are required to start.`) and blocks `live`.
- **Session lifecycle (`Scheduled` -> `Live` -> `MinutesSaved`)** — `Start now` transitions `Scheduled` to `Live` (`In session`), enabling discussion turns and note capture (`note-recorded`). `End & save minutes` transitions `Live` to `MinutesSaved` (`minutes` state), persists `MeetingMinutes`, and emits `minutes-saved`.
- **Action promotion and external gate** — `Create follow-up task` promotes local items through `PersonalTaskHandoffPort` (`added-to-personal`). Actions leaving the workspace never execute directly from `/meeting-room`; they queue through `ApprovalInboxPort` for separate owner approval on `/review`.
- **Partial degradation (`partial`)** — when the local bot worker fails to report participant readiness (`Participants unavailable`), the `Agenda`, `Discussion`, and `Minutes` panels remain readable and the participants pane displays `The local worker missed this update.` with a scoped `Retry` control.
- **Offline, error, empty, and forbidden states** — `offline` preserves read-only cached minutes with `Reconnect`; `error` confirms local data safety with `Try again`; `empty` offers navigation back to `/meetings`; `[Proposed production policy]` `forbidden` returns HTTP `403` and hides room contents.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-024` | `L1-008` | `/meeting-room` (`tiSJShB6GpPo3Lg9bF1et5`) must run structured bot-assisted meetings across `Agenda`, `Discussion`, and `Minutes` tabs, enforcing minimum active participants, saving notes/minutes, and handing off actions to personal tasks. |

## Diagrams

### System context

The workspace owner runs structured bot meetings inside the local Life OS workspace, which hands local follow-up tasks to the daily task list and gates external actions in the owner approval inbox without calling external services.

![C4 system context for running a structured meeting room](diagrams/c4-context.png)

### Containers

The Life OS Workspace App coordinates live session views over loopback HTTP with the Local Workspace API, which interacts with the Local Bot Worker and persists session records in the Local Workspace Store.

![C4 container view for running a structured meeting room](diagrams/c4-container.png)

### Components

Inside the local API, `MeetingRoomController` delegates to `MeetingSessionApplicationService`, which enforces invariants on `MeetingSession`, persists via `MeetingSessionRepository`, and bridges follow-up actions through `PersonalTaskHandoffPort` and `ApprovalInboxPort`.

![C4 component view for running a structured meeting room](diagrams/c4-component.png)

### Class structure

`MeetingSession` aggregates `ParticipantReadiness`, `MeetingNote`, `MeetingMinutes`, and `MeetingActionItem` records and enforces `MeetingSessionStatus` transitions before persistence or cross-domain handoff.

![Class diagram for running a structured meeting room](diagrams/class-structure.png)

### Behaviour — start session, record notes, and save minutes

When at least two active bots report `Ready`, `MeetingSession` transitions to `Live`, accepts notes (`note-recorded`), and concludes with `End & save minutes` (`minutes-saved`); when fewer than two bots are ready, `not-enough-participants` blocks starting.

![Sequence diagram for starting a meeting, recording notes, and saving minutes](diagrams/sequence-start-and-conclude-meeting.png)

### Behaviour — promote follow-up actions and pause schedule

Local follow-up items promote to personal tasks (`added-to-personal`), actions leaving the workspace route into `/review` for separate owner approval, and `Pause schedule` updates the series cadence (`schedule-updated`).

![Sequence diagram for promoting follow-up actions and pausing the meeting schedule](diagrams/sequence-promote-action-and-pause-schedule.png)

### Behaviour — partial telemetry failure and degraded room recovery

When the local bot worker fails to supply participant readiness, the room renders `partial` with inline `Retry` while keeping the agenda readable; `offline` and `error` preserve local state with recovery controls.

![Sequence diagram for partial worker failure and degraded recovery in the meeting room](diagrams/sequence-meeting-room-degraded-states.png)

## Series and sessions (026–028)

Store recurring series as Toronto dates, times and recurrence rules. Recheck participants on each start. A live room records owner notes and local reference responses. End a session by snapshotting minutes and advancing recurring dates. Promote an individual note by creating a personal task.
