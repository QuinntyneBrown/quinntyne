# Manage categorized personal life records

## Overview

The life records workspace at `/life-records` (`d2VXGdvTroZV1t5UshrCUc`) organizes private personal and household notes across seven distinct areas: `Health`, `Nutrition`, `Shopping`, `Finance`, `Outings`, `Consulting`, and `People`. Each area renders only its own records, binds its primary creation trigger to an area-specific dialog (`add-to-<area>`), and supports editing existing entries via `edit-record`.

Key terms used across this slice:

- **life record area** — fixed seven-value category (`Health`, `Nutrition`, `Shopping`, `Finance`, `Outings`, `Consulting`, `People`) partitioning private entries into separate tabs (`tab-health` through `tab-people`)
- **life record entry** — private owner text record scoped to one life record area (`Evening walk · 30 min`, `Next check-in · Friday`) and excluded from bot prompts by default
- **area creation dialog** — modal dialog specialized to the active tab (`add-to-health`, `add-to-nutrition`, `add-to-shopping`, `add-to-finance`, `add-to-outings`, `add-to-consulting`, or `add-to-people`) accepting a required `Entry` field

The repository currently holds static HTML mocks under `docs/mocks/pages/life-records/`, `docs/mocks/dialogs/add-to-*/`, `docs/mocks/dialogs/edit-record/`, and `docs/mocks/notifications/life-records-feedback/`. No production frontend or local backend service exists yet; all components, controllers, handlers, entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/life-records/{default,loading,empty,error,offline,forbidden,edge,long,tab-health,tab-nutrition,tab-shopping,tab-finance,tab-outings,tab-consulting,tab-people}.html`, `docs/mocks/dialogs/{edit-record,add-to-health,add-to-nutrition,add-to-shopping,add-to-finance,add-to-outings,add-to-consulting,add-to-people}/{default,busy,invalid,failed}.html`, and `docs/mocks/notifications/life-records-feedback/entry-saved.html`. The proposed vertical slice connects the tabbed life-records interface to local storage.

### Proposed frontend components

- **`LifeRecordsPage`** — route component for `/life-records` implementing `Std7` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`), `Long`, and all seven area tab states (`tab-health`..`tab-people`). Switching tabs filters the displayed list strictly to the active `LifeRecordArea` and rebinds the primary `Add record` trigger to the matching `add-to-<area>` dialog identifier. It also provides navigation to `/today`, `/calendar`, `/family`, and `/business`.
- **`LifeRecordEntryDialog`** — reusable modal dialog backing both `edit-record` and the seven `add-to-<area>` dialogs across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Entry` blocks saving and renders `Enter a value for entry.` linked to the `Entry` field. Submitting a nonblank value locks duplicate submits in `Busy`, persists locally, closes the dialog, and emits the `entry-saved` notification. When the local service fails (`Failed`), the dialog preserves the typed `Entry` text and displays `Try again`.
- **`LifeRecordsApiClient`** — typed loopback client calling `GET /api/life-records?area={area}`, `POST /api/life-records`, and `PUT /api/life-records/{id}`.

### Proposed backend and domain components

- **`LifeRecordsController`** — local API controller exposing `GET /api/life-records`, `POST /api/life-records`, and `PUT /api/life-records/{id}`. Under proposed production policy, loopback host verification and runtime owner authorization run prior to handler dispatch.
- **`ListLifeRecordsByAreaQuery`** and **`ListLifeRecordsByAreaQueryHandler`** — query and handler returning only `LifeRecord` rows matching the requested `LifeRecordArea` enum value, supporting pagination or virtualization for `Long` lists (`<TO SUPPLY>` page size).
- **`CreateLifeRecordCommand`** and **`CreateLifeRecordCommandHandler`** — command and handler validating nonblank `EntryText` and valid `LifeRecordArea`, constructing a `LifeRecord`, and persisting it locally.
- **`UpdateLifeRecordCommand`** and **`UpdateLifeRecordCommandHandler`** — command and handler loading an existing `LifeRecord`, validating nonblank `EntryText`, updating its content and timestamp, and committing locally.
- **`LifeRecord`** — domain entity holding `Id`, `Area` (`LifeRecordArea`), `EntryText`, `PrivacyScope` (`PrivateOwnerOnly`), `CreatedAt`, and `UpdatedAt`. Its constructor and `UpdateEntry(entryText)` method reject blank text.
- **`LifeRecordRepository`** — proposed local persistence adapter over the embedded database (`<TO SUPPLY>`).

### Domain state transitions and failure handling

- **Tab selection transitions:** Selecting any of the seven `LifeRecordArea` tabs updates `ActiveArea`, triggers `ListLifeRecordsByAreaQuery(ActiveArea)`, displays only records in that area, and updates the primary add dialog target to `add-to-{areaSlug}`.
- **Entry create and edit transitions:** `Default -> Invalid` on blank `Entry` (`Enter a value for entry.`, zero mutations); `Default -> Busy` on valid submit; `Busy -> Closed` on commit with `entry-saved` notification; `Busy -> Failed` on local service failure (preserving typed `Entry` and showing `Try again`).
- **Page resilience (`Std7` + `Long`):** Handles `Empty` (area has zero records), `Long` (extended list scrolling cleanly across `XS`–`XL`), `Error` (`Try again`), `Offline` (read-only cached area view with `Reconnect` and disabled add/edit controls), and `Forbidden` (`View settings`).
- **Proposed production policies:** AES-256-GCM encryption at rest with OS keychain master keys for sensitive personal/health/finance entries, default exclusion from bot prompts (`Keep private records out of prompts`), runtime `403` enforcement, and `<= 150 ms` (p95) filtered query latency across `10,000` records remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-003`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-007` | `L1-003` | `/life-records` (`d2VXGdvTroZV1t5UshrCUc`) must organize private life entries across 7 tabs (`Health`, `Nutrition`, `Shopping`, `Finance`, `Outings`, `Consulting`, `People`), supporting area-specific creation and editing. |

## Diagrams

### System context

The workspace owner records and updates private life entries across seven personal areas inside the local Life OS workspace host.

![C4 system context for managing categorized personal life records](diagrams/c4-context.png)

### Containers

`LifeRecordsPage` and `LifeRecordEntryDialog` in the browser UI communicate over loopback with the local API, which stores private area-scoped entries in the local workspace store.

![C4 container view for managing categorized personal life records](diagrams/c4-container.png)

### Components

Inside the local API, `LifeRecordsController` dispatches area queries to `ListLifeRecordsByAreaQueryHandler` and mutations to `CreateLifeRecordCommandHandler` and `UpdateLifeRecordCommandHandler`, backed by `LifeRecordRepository`.

![C4 component view for managing categorized personal life records](diagrams/c4-component.png)

### Class structure

`LifeRecord` is scoped by the seven-value `LifeRecordArea` enum and `PrivacyScope`, while dedicated query and command handlers enforce nonblank entry validation and area filtering.

![Class diagram for managing categorized personal life records](diagrams/class-structure.png)

### Behaviour — browse life record areas and bind area dialog

Selecting any of the seven area tabs (`Health` through `People`) fetches only entries for that area, renders `Default`, `Long`, or `Empty` views, and binds the primary `Add record` control to the matching `add-to-<area>` dialog.

![Sequence diagram for browsing life record area tabs](diagrams/sequence-browse-life-record-area.png)

### Behaviour — create or edit a life record with failure preservation

Submitting `add-to-<area>` or `edit-record` validates nonblank `Entry` input (blocking blank text with `Enter a value for entry.`), commits locally with `entry-saved`, and preserves typed input with `Try again` if the local service disconnects.

![Sequence diagram for creating or editing a life record](diagrams/sequence-save-life-record.png)

## Local private entries (011)

Use AES-256-GCM for the entry text, a fresh nonce per write and the category as authenticated data. Protect the database key with Windows CurrentUser DPAPI. Only the wrapped key is stored beside the entries, inside SQLite. Use standard input and output pipes for key transfer. Fail closed when key protection is unavailable. In-memory tests use an ephemeral key. Private entries are excluded from search and prompts.
