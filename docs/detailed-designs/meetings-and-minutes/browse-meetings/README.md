# Browse meetings and notes

## Overview

Quinntyne Life OS is a single-owner, local-first workspace running on loopback on the owner's machine. Within the meetings and minutes subsystem (`L1-008`), this feature provides the `/meetings` directory where the owner reviews upcoming scheduled meetings and past meeting notes, then navigates into a meeting room or the scheduler.

- **meeting directory** — local index of scheduled recurring or one-off meetings and archived meeting note summaries
- **meeting brief** — short summary of a meeting's purpose and schedule displayed beside its room launch action
- **meeting note summary** — read-only record of past decisions and follow-up counts linked to a prior session

The `/meetings` route (`xgFc7Z7DEUrQrMF7QU8q6n`) is read-focused. It displays upcoming sessions such as `Weekly planning` (`Weekly · 09:00 · Toronto`, `2 bots`), offers `Open meeting room` to enter `/meeting-room`, offers `New meeting` to open `/schedule`, and links to `/automations` via `Schedule a single bot instead`. No external calendar server or public website backend participates in this slice.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/meetings/`, `docs/mocks/notifications/meetings-feedback/`), with no implemented application source code. All components, types, and stores listed below are proposed design types; the concrete frontend framework, backend runtime language, and local database engine remain `<TO SUPPLY>`.

- **`MeetingsPage`** — proposed frontend page component rendering `/meetings` across `Std7` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`) and `long` paginated states.
- **`MeetingsApiClient`** — proposed typed HTTP/IPC client calling the loopback workspace API and falling back to the local read cache when `offline`.
- **`MeetingsController`** — proposed local API controller exposing `GET /api/meetings` and enforcing owner authorization before returning directory data.
- **`ListMeetingsQuery`** — proposed query object carrying page cursor, page size, and sort order (`Newest first`).
- **`ListMeetingsQueryHandler`** — proposed application handler loading upcoming meetings, meeting briefs, and past note summaries from `MeetingReadStore`.
- **`MeetingDirectoryItem`** — proposed read model representing a scheduled meeting (`MeetingId`, `Title`, `ScheduleSummary`, `BotCount`, `Brief`, `Status`).
- **`MeetingNoteSummary`** — proposed read model summarizing a completed session (`NoteId`, `MeetingId`, `RecordedAt`, `DecisionCount`, `ActionCount`, `SummaryText`).
- **`MeetingDirectoryStatus`** — proposed enumeration of directory presentation states: `Populated`, `Empty`, `OfflineCached`, `Forbidden`, `Failed`.
- **`MeetingReadStore`** — proposed local persistence gateway reading encrypted local meeting records and cached offline snapshots.

**Failures and state transitions**

- **Empty directory (`empty`)** — when `MeetingReadStore` returns zero meetings, `MeetingsPage` transitions to `Empty` (`No meetings scheduled`) and presents `Open Schedule` (`New meeting` recovery) routing to `/schedule`.
- **Paginated long list (`long`)** — when stored meetings exceed one page (for example `1,248` items), `ListMeetingsQueryHandler` returns bounded slices (`1–1 of 1,248 · Meetings`) with `Next page` pagination.
- **Offline mode (`offline`)** — when the local service is unreachable due to disconnection, `MeetingsApiClient` serves the cached snapshot under the `Offline · Saved copy` banner with `Reconnect` recovery.
- **Service failure (`error`)** — when `GET /api/meetings` fails, `MeetingsPage` confirms saved work remains on this device and renders `Try again`.
- **Unauthorized access (`forbidden`)** — `[Proposed production policy]` `MeetingsController` rejects non-owner requests with HTTP `403`, hiding directory payloads and rendering `Access required` with `View settings`.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-022` | `L1-008` | `/meetings` (`xgFc7Z7DEUrQrMF7QU8q6n`) must list upcoming scheduled meetings (`Weekly planning`) and past meeting notes, linking into `/meeting-room` and `/schedule`. |

## Diagrams

### System context

The workspace owner browses scheduled meetings and past notes inside the local Life OS workspace, which operates strictly on the owner's machine without external network dependencies.

![C4 system context for browsing meetings and notes](diagrams/c4-context.png)

### Containers

The request moves from the Life OS Workspace App to the loopback Local Workspace API, which reads meeting schedules and archived notes from the local workspace database.

![C4 container view for browsing meetings and notes](diagrams/c4-container.png)

### Components

Inside the local API, `MeetingsController` dispatches `ListMeetingsQuery` to `ListMeetingsQueryHandler`, which assembles directory items and past note summaries from `MeetingReadStore`.

![C4 component view for browsing meetings and notes](diagrams/c4-component.png)

### Class structure

`ListMeetingsQueryHandler` handles `ListMeetingsQuery`, reads through `MeetingReadStore`, and returns `MeetingDirectoryResult` composed of `MeetingDirectoryItem` and `MeetingNoteSummary` records.

![Class diagram for browsing meetings and notes](diagrams/class-structure.png)

### Behaviour — browse meetings and open room or scheduler

`MeetingsPage` requests the directory via `MeetingsApiClient`, renders upcoming meetings and notes, and routes the owner to `/meeting-room` or `/schedule` upon action activation.

![Sequence diagram for browsing meetings and navigating to room or scheduler](diagrams/sequence-browse-meetings.png)

### Behaviour — empty directory and failure recovery

`MeetingsPage` handles empty results with `Open Schedule` recovery, serves cached data with `Reconnect` when offline, offers `Try again` on local service failure, and hides protected records on `403` authorization failure.

![Sequence diagram for empty directory and failure recovery on meetings](diagrams/sequence-browse-meetings-empty-and-failures.png)

## Series and sessions (026–028)

Store recurring series as Toronto dates, times and recurrence rules. Recheck participants on each start. A live room records owner notes and local reference responses. End a session by snapshotting minutes and advancing recurring dates. Promote an individual note by creating a personal task.
