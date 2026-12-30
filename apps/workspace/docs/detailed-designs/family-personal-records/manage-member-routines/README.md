# Manage individual member routines

## Overview

The member profile screen at `/member` (`s418d43eTctcZGiaAudEzR`) displays an individual household member's daily routines and next shared event. The owner switches among `Alex` (default), `Jordan`, and `Sam`, checks off daily routines, adds new routines via `new-routine`, and returns to `/family` via `All members`.

Key terms used across this slice:

- **member profile** — scoped household view for one person (`alex`, `jordan`, or `sam`) displaying heading, daily routines, next shared event, and a bot-privacy notice
- **daily routine** — checkable recurring habit item belonging to a single household member (`Pack a water bottle`, `Read for 20 minutes`)
- **member switcher** — route parameter or selector transitioning `/member` between `Alex`, `Jordan`, and `Sam` without leaving the profile layout

The repository currently holds static HTML mocks under `docs/mocks/pages/member/`, `docs/mocks/dialogs/new-routine/`, and `docs/mocks/notifications/member-feedback/`. No production frontend or local backend service exists yet; all components, controllers, handlers, entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/member/{default,jordan,sam,loading,empty,error,offline,forbidden,edge}.html`, `docs/mocks/dialogs/new-routine/{default,busy,invalid,failed}.html`, and `docs/mocks/notifications/member-feedback/routine-added.html`. The proposed production slice spans the member profile UI, `new-routine` dialog, local API, domain model, and local persistence.

### Proposed frontend components

- **`MemberProfilePage`** — route component for `/member` implementing `Std7` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`) plus member-scoped states (`alex` default, `jordan`, `sam`). Switching among `Alex`, `Jordan`, and `Sam` reloads the heading, daily routines list, and next shared event (`Tuesday · 16:00 Family skating`). The page displays the privacy notice stating that member routines remain private records unless explicitly shared, provides an `All members` link back to `/family`, and links to `/today`, `/calendar`, `/business`, and `/life-records`.
- **`DailyRoutinesChecklist`** — interactive list rendering each `MemberRoutine` with a toggle control that persists completion status locally.
- **`NewRoutineDialog`** — modal dialog (`new-routine`) collecting a required `Routine` input across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Routine` enters `Invalid`, blocks saving, and displays `Enter a value for routine.` linked to the field. Submitting a nonblank routine enters `Busy`, saves locally, closes the dialog, and emits the `routine-added` notification. A local disconnect enters `Failed`, preserves the typed routine, and offers `Try again`.
- **`MemberApiClient`** — typed loopback client calling `GET /api/family/members/{slug}`, `POST /api/family/members/{slug}/routines`, and `PATCH /api/family/routines/{id}/completion`.

### Proposed backend and domain components

- **`MemberController`** — local API controller exposing `GET /api/family/members/{slug}`, `POST /api/family/members/{slug}/routines`, and `PATCH /api/family/routines/{id}/completion`. Under proposed production policy, loopback host checks and runtime owner authorization execute prior to dispatch.
- **`GetMemberProfileQuery`** and **`GetMemberProfileQueryHandler`** — query and handler resolving `slug` (defaulting to `alex`), loading the `FamilyMember` record, the member's `MemberRoutine` list, and the next shared household event (`UpcomingSharedEvent`).
- **`CreateMemberRoutineCommand`** and **`CreateMemberRoutineCommandHandler`** — command and handler validating nonblank `RoutineTitle`, constructing a `MemberRoutine` scoped to `MemberId`, and saving it locally.
- **`ToggleRoutineCompletionCommand`** and **`ToggleRoutineCompletionCommandHandler`** — command and handler toggling a `MemberRoutine` between `Pending` and `Done`.
- **`MemberRoutine`** — domain entity holding `Id`, `MemberId`, `Title`, `Status` (`Pending` or `Done`), and `ExplicitlySharedWithBots` (`false` by default). Its factory rejects blank `Title`, and `ToggleCompletion()` alternates `Status`.
- **`MemberRoutineRepository`** — proposed persistence adapter over the local embedded database (`<TO SUPPLY>`).

### Domain state transitions and failure handling

- **Member switching transitions:** Changing the route slug (`alex`, `jordan`, `sam`) transitions `ActiveMemberSlug` and updates the heading, checklist, and next shared event atomically.
- **Routine lifecycle:** `MemberRoutine` is created in `Pending` with `ExplicitlySharedWithBots = false` and transitions bidirectionally between `Pending` and `Done`.
- **Dialog and page resilience (`Std7`):** Blank `Routine` triggers `Invalid` (`Enter a value for routine.`) without mutating storage; valid submit locks in `Busy` and emits `routine-added` on commit or preserves input in `Failed` on disconnect (`Try again`). `Empty`, `Error` (`Try again`), `Offline` (read-only cached routines + `Reconnect`), and `Forbidden` (`View settings`) follow the standard workspace contract. Activating `All members` returns directly to `/family`.
- **Proposed production policies:** Runtime `403` enforcement, AES-256-GCM encryption at rest, and strict prompt-exclusion enforcement for unshared private routines remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-003`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-006` | `L1-003` | `/member` (`s418d43eTctcZGiaAudEzR`) must display an individual family member's profile (`Alex` default, `jordan`, `sam`), checkable daily routines, and upcoming shared event (`Family skating`), with routine creation. |

## Diagrams

### System context

The workspace owner views individual household member routines and shared events inside the local Life OS workspace host.

![C4 system context for managing individual member routines](diagrams/c4-context.png)

### Containers

`MemberProfilePage` in the browser UI loads scoped member profiles and persists daily routines through the loopback local API backed by the local workspace store.

![C4 container view for managing individual member routines](diagrams/c4-container.png)

### Components

Inside the local API, `MemberController` dispatches profile queries to `GetMemberProfileQueryHandler` and routine mutations to `CreateMemberRoutineCommandHandler` and `ToggleRoutineCompletionCommandHandler`.

![C4 component view for managing individual member routines](diagrams/c4-component.png)

### Class structure

`MemberProfileSnapshot` pairs a household member's identity with `MemberRoutine` entities and an `UpcomingSharedEvent`, while handlers enforce nonblank titles and `RoutineStatus` toggles.

![Class diagram for managing individual member routines](diagrams/class-structure.png)

### Behaviour — switch member profile, toggle routine, and return to family

Switching between `Alex`, `Jordan`, and `Sam` reloads the member heading, routines checklist, and upcoming `Family skating` event; checking a routine toggles `RoutineStatus`, and activating `All members` returns to `/family`.

![Sequence diagram for switching member profiles and toggling routines](diagrams/sequence-switch-member-and-toggle-routine.png)

### Behaviour — create a member daily routine

Opening `new-routine` validates nonblank `Routine` input (blocking blank values in `Invalid` with `Enter a value for routine.`), locks duplicate submissions in `Busy`, persists locally with `routine-added`, and preserves input in `Failed` on disconnect.

![Sequence diagram for adding a member daily routine](diagrams/sequence-add-member-routine.png)

## Daily routine state (010)

Scope routines by member ID and store the most recent completion date. The API compares it to the current Toronto date on each retrieval. Use the same calendar membership for upcoming shared events.
