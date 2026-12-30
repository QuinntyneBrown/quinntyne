# Review photograph and edit non-destructively

## Overview

Within the photography collections and media management subsystem (`L1-009`), this feature provides the `/photograph` single-frame reviewer (`fSYHg8PtzXTHGpS76reF3c`) for inspecting frames (`QB_4201.ARW` across `frame-1`..`frame-17`), toggling pick status, comparing non-destructive edits against the original, editing image descriptions, and handing off a frame to `Shutter` or `/rights`.

- **original master** — immutable source photograph file (for example `QB_4201.ARW`) stored read-only so viewing, comparing, editing, and exporting never overwrite or degrade it
- **edited copy** — separate non-destructive derivative version saved for review (for example `Soft contrast`) while keeping the original master untouched
- **image description** — human-readable caption and alternative text (`Add an image description before publishing.`) required before public portfolio usage

The viewer supports three comparison modes (`Original`, `Compare`, `Edited copy`), a Zoom/Fit toggle (`view-5-true` / `view-5-false`), keyboard frame navigation (`ArrowLeft` / `ArrowRight`), and keyboard pick toggling (`P` outside text inputs). Throughout every view, the interface affirms `The original stays untouched.`. Under a proposed production policy (`L1-009`, `L2-027` AC 4), original photographic master files shall remain stored immutably with cryptographic integrity verification (`SHA-256`) so source files are never overwritten or degraded. No external image editor or public website backend participates in this slice.

## Description

The repository currently holds specifications (`docs/specs/L1.md`, `docs/specs/L2.md`) and static HTML mocks (`docs/mocks/pages/photograph/`, `docs/mocks/dialogs/edit-description/`, `docs/mocks/notifications/photograph-feedback/`), with no implemented application source code. All components, commands, entities, and stores below are proposed design types; the concrete UI framework, RAW/image rendering library, and local database engine remain `<TO SUPPLY>`.

- **`PhotographReviewPage`** — proposed frontend page component rendering `/photograph` across `Std7` (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`), view tabs (`tab-original`, `tab-compare`, `tab-edited-copy`), Zoom/Fit toggle states (`view-5-true`, `view-5-false`), frame sequence states (`frame-1`..`frame-17`), and `unpicked` status. It handles `ArrowLeft`/`ArrowRight` frame navigation and ignores `P` while keyboard focus resides inside `<input>`, `<textarea>`, `<select>`, or `[contenteditable="true"]`. It links to `/collection`, `/rights` (`Review usage rights`), `/chat` (`Ask Shutter about this photo`), `/photography`, `/studio`, `/clients`, `/estimates`, and `/delivery`.
- **`EditDescriptionDialog`** — proposed modal dialog (`edit-description`) supporting `default`, `busy`, `invalid`, and `failed` states for editing `Image description`.
- **`PhotographApiClient`** — proposed typed loopback client querying frame details, toggling pick state, saving separate edited copies, and updating descriptions.
- **`PhotographsController`** — proposed local API controller exposing `GET /api/photography/frames/{frameId}`, `PATCH /api/photography/frames/{frameId}/pick`, `POST /api/photography/frames/{frameId}/edited-copies`, and `PATCH /api/photography/frames/{frameId}/description`.
- **`PhotographReviewService`** — proposed application service coordinating frame retrieval, pick toggles, non-destructive edited-copy creation (`Keep copy`), and validated description updates.
- **`PhotographFrame`** — proposed domain aggregate holding `FrameId`, `CollectionId`, `FileName`, `FrameIndex`, `TotalFrames`, `PickStatus` (`Picked`, `Unpicked`), `ImageDescription`, `OriginalMasterRef` (read-only), and zero or more `EditedCopyVariant` children. Its `UpdateDescription(text)` method rejects blank descriptions.
- **`ViewerDisplayMode`** — proposed enumeration: `Original`, `Compare`, `EditedCopy`.
- **`ZoomMode`** — proposed enumeration: `Fit` (`view-5-false`), `Zoomed` (`view-5-true`).
- **`PickStatus`** — proposed enumeration: `Picked`, `Unpicked`.
- **`EditedCopyVariant`** — proposed entity storing `CopyId`, `ParentFrameId`, `PresetName` (for example `Soft contrast`), `PreviewPath`, and `CreatedAtIso` without mutating `OriginalMasterRef`.
- **`MasterIntegrityGuard`** — proposed `[Proposed production policy]` domain/infrastructure policy service computing and comparing `SHA-256` checksums of original master files before and after preview rendering, edited-copy creation, and export.
- **`ImmutableMasterStore`** — proposed local filesystem adapter opening original photographic masters strictly read-only and writing edited copies exclusively into a separate derivative path.
- **`PhotographRepository`** — proposed persistence gateway loading frame sequence neighbors and saving pick status, `EditedCopyVariant` records, and `ImageDescription` metadata.

**Domain state transitions and failure handling**

- **Keyboard navigation and pick toggle** — `ArrowLeft` / `ArrowRight` advance or retreat across `frame-1`..`frame-17` while resetting stale zoom state. Pressing `P` outside editable inputs toggles `PickStatus` between `Picked` and `Unpicked` (`Mark as pick`).
- **Non-destructive edited copy (`Keep copy`)** — `SaveEditedCopy` writes a new `EditedCopyVariant` to a separate derivative location, verifies original immutability (`MasterIntegrityGuard` under `[Proposed production policy]`), and emits `saved-an-edited-copy-for-review`. Any attempt to open the original master for write is architecturally impossible in `ImmutableMasterStore`.
- **Description validation and failure (`edit-description`)** — submitting a nonblank `Image description` persists metadata and emits `description-saved`. Submitting blank or whitespace-only text enters `invalid` (`Check one field · Enter a value for image description.`) without modifying metadata. Local service disconnection enters `failed` (`Could not finish this action`), preserves the entered description, and offers `Try again`.
- **Master integrity mismatch (`[Proposed production policy]`)** — if `MasterIntegrityGuard` detects a checksum mismatch on an original master, edited-copy generation halts cleanly, emits an error alert, and logs the integrity event without altering files.
- **Offline, error, and forbidden states** — `offline` allows read-only inspection of cached derivatives with `Reconnect` and disables mutations; `error` offers `Try again`; `[Proposed production policy]` `forbidden` returns HTTP `403` and hides photograph media.

## Requirements

The feature realizes the following level-2 (L2) requirement. The L2 requirement refines its parent level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-027` | `L1-009` | `/photograph` (`fSYHg8PtzXTHGpS76reF3c`) must provide single-frame inspection (`QB_4201.ARW`, `frame-1`..`frame-17`) with `Original`, `Compare`, and `Edited copy` views, Zoom/Fit toggle, keyboard navigation/picking, description editing, and strict original-file immutability. |

## Diagrams

### System context

The workspace owner inspects single frames, previews non-destructive edits, and updates image descriptions strictly inside the local Life OS workspace, which reads original masters read-only from local storage with zero external uploads.

![C4 system context for reviewing a photograph and non-destructive editing](diagrams/c4-context.png)

### Containers

The Life OS Workspace App renders derivatives and comparison modes through the loopback Local Workspace API, which reads immutable masters from the Local Media Vault, stores edited copies separately, and updates metadata in the Local Workspace Store.

![C4 container view for reviewing a photograph and non-destructive editing](diagrams/c4-container.png)

### Components

`PhotographsController` delegates to `PhotographReviewService`, which updates `PhotographFrame` in `PhotographRepository`, reads originals read-only via `ImmutableMasterStore`, and enforces `[Proposed production policy]` checksum verification through `MasterIntegrityGuard`.

![C4 component view for reviewing a photograph and non-destructive editing](diagrams/c4-component.png)

### Class structure

`PhotographFrame` owns its `PickStatus`, `ImageDescription`, read-only `OriginalMasterRef`, and child `EditedCopyVariant` entities, while `PhotographReviewService` enforces non-destructive copy creation and `[Proposed production policy]` master integrity checks.

![Class diagram for reviewing a photograph and non-destructive editing](diagrams/class-structure.png)

### Behaviour — navigate frames, switch comparison views, and toggle pick

`PhotographReviewPage` handles `ArrowLeft`/`ArrowRight` across `frame-1`..`frame-17`, switches `Original`, `Compare`, and `Edited copy` modes plus Zoom/Fit toggles, and toggles `Picked`/`unpicked` when `P` is pressed outside editable inputs.

![Sequence diagram for navigating frames, switching views, and toggling picks](diagrams/sequence-navigate-and-toggle-pick.png)

### Behaviour — save a non-destructive edited copy with original immutability

Activating `Keep copy` writes a separate `EditedCopyVariant` without modifying the original master, runs `[Proposed production policy]` `SHA-256` integrity verification, and emits `saved-an-edited-copy-for-review`, halting cleanly on integrity or service failure.

![Sequence diagram for saving a non-destructive edited copy](diagrams/sequence-save-edited-copy.png)

### Behaviour — edit image description with validation and failure preservation

`EditDescriptionDialog` validates nonblank `Image description` and emits `description-saved`, blocks blank input with `Enter a value for image description.`, and preserves typed text with `Try again` if the local service disconnects.

![Sequence diagram for editing photograph description](diagrams/sequence-edit-description.png)

## Local photographic records

The browser file picker supplies owner-selected bytes to loopback. Validate type and image dimensions, preserve a checksummed master in SQLite and generate metadata-free JPEG derivatives. Use a separate frame ID for every record and preserve collection membership. Store gallery drafts as ordered frame IDs.
