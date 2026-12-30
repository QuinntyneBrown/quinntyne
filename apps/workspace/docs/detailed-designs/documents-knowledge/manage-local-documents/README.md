# Manage the local documents library

## Overview

The local documents library at `/documents` (`pZYvtTRJyxoSWxkd7PVuqj`) provides a private, on-device reference library for browsing, reading, editing, and adding local documents such as `Studio session checklist`, `Consulting proposal`, and `January household plan`. Each open document exposes an inline notes editor, respects `read-only` access guards, and offers a direct `Discuss in Chat` handoff into `/chat` alongside navigation to `/videos`.

Key terms used across this slice:

- **library document** — locally stored reference document identified by a slug (`studio-session-checklist`, `consulting-proposal`, `january-household-plan`), title, body text, and last-opened timestamp
- **inline document editor** — embedded editing pane on `/documents` transitioning through `Viewing`, `Editing`, `Invalid`, `Submitting`, and `Saved` states while remaining disabled under `ReadOnly` access
- **chat handoff context** — typed reference payload (`documentId`, `title`, and excerpt reference) carried from `Discuss in Chat` on `/documents` to `/chat`

The repository currently holds static HTML mocks under `docs/mocks/pages/documents/`, `docs/mocks/dialogs/add-document/`, and `docs/mocks/notifications/documents-feedback/`. No production frontend or local backend service exists yet; all components, controllers, handlers, entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/documents/{default,loading,empty,error,offline,forbidden,edge,long,invalid,submitting,success,read-only,view-5-consulting-proposal,view-5-studio-session-checklist,view-5-january-household-plan}.html`, `docs/mocks/dialogs/add-document/{default,busy,invalid,failed}.html`, and `docs/mocks/notifications/documents-feedback/added-to-library.html`. The proposed production slice connects the documents library UI to local document storage and chat-handoff routing.

### Proposed frontend components

- **`DocumentsLibraryPage`** — route component for `/documents` implementing `Std7` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`), `Long`, `ReadOnly`, and item selection views (`view-5-consulting-proposal`, `view-5-studio-session-checklist`, `view-5-january-household-plan`). Selecting a recently opened item loads its content pane and exposes `Discuss in Chat` linking to `/chat` with document context, plus sibling navigation to `/videos`. In `ReadOnly`, the page renders the `Read only` banner (`Only the workspace owner can change these records.`) with `Check access` and disables `Add document` and inline editing controls.
- **`InlineDocumentEditor`** — editor component managing `DocumentEditorState` (`Viewing`, `Editing`, `Invalid`, `Submitting`, `Success`, `ReadOnly`). Clearing document text and saving transitions to `Invalid`, blocks submission, and displays `Enter a value for document text.` linked to the editor. Saving valid text transitions through `Submitting` (locking duplicate writes) to `Success` (`Checklist saved locally` with `Open Documents`).
- **`AddDocumentDialog`** — modal dialog (`add-document`) collecting a required `Title` field across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Title` enters `Invalid` (`Enter a value for title.`). Submitting a valid `Title` transitions through `Busy`, saves locally, closes the dialog, and emits the `added-to-library` notification. A disconnect enters `Failed`, preserves the typed `Title`, and provides `Try again`.
- **`DocumentsApiClient`** — typed loopback client calling `GET /api/library/documents`, `GET /api/library/documents/{slug}`, `POST /api/library/documents`, and `PUT /api/library/documents/{id}/content`.

### Proposed backend and domain components

- **`DocumentsController`** — local API controller exposing document list, detail, create, and inline content update endpoints. Under proposed production policy, loopback host verification and runtime write-permission checks run prior to dispatch, returning HTTP `403` when a caller with `ReadOnly` access attempts creation or editing.
- **`GetDocumentsLibraryQuery`** and **`GetDocumentsLibraryQueryHandler`** — query and handler returning recently opened `LibraryDocument` summaries and the selected document's full text.
- **`UpdateDocumentContentCommand`** and **`UpdateDocumentContentCommandHandler`** — command and handler validating nonblank `BodyText`, enforcing write permission, updating `LibraryDocument`, and persisting locally.
- **`CreateDocumentCommand`** and **`CreateDocumentCommandHandler`** — command and handler validating nonblank `Title`, deriving a unique slug, constructing a `LibraryDocument`, and persisting it locally.
- **`LibraryDocument`** — domain entity holding `Id`, `Slug`, `Title`, `BodyText`, `LastOpenedAt`, and `UpdatedAt`. Its `UpdateBody(text)` method rejects blank text.
- **`DocumentLibraryRepository`** — proposed local persistence and trusted-folder file adapter (`<TO SUPPLY>` concrete file format and storage backend).

### Domain state transitions and failure handling

- **Inline editing transitions:** `Viewing -> Editing` on text modification; `Editing -> Invalid` when body text is blank (`Enter a value for document text.`, zero persistence); `Editing -> Submitting` on valid save (blocking concurrent saves); `Submitting -> Success` on local commit; `Submitting -> Editing` with preserved text and retry notice on local failure; `ReadOnly` locks editor and `Add document` controls.
- **Document addition transitions:** `Default -> Invalid` on blank `Title` (`Enter a value for title.`); `Default -> Busy` on valid submit; `Busy -> Closed` on commit with `added-to-library`; `Busy -> Failed` on disconnect preserving `Title` and offering `Try again`.
- **Chat handoff:** Activating `Discuss in Chat` passes `{ source: "documents", documentId, title }` to `/chat` without mutating document state.
- **Proposed production policies:** Runtime `403` enforcement backing `read-only` and `forbidden` states, trusted local folder path canonicalization and traversal confinement (rejecting `..`, NUL bytes, and out-of-root symlinks), and `200 ms` busy / `30 s` timeout budgets remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-004`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-009` | `L1-004` | `/documents` (`pZYvtTRJyxoSWxkd7PVuqj`) must provide a local reference library for adding, browsing, reading, and editing documents (`consulting-proposal`, `studio-session-checklist`, `january-household-plan`) with direct handoff to `/chat`. |

## Diagrams

### System context

The workspace owner reads, edits, adds, and discusses local reference documents inside the local Life OS workspace host, bounded to validated local folders on the owner's device.

![C4 system context for managing the local documents library](diagrams/c4-context.png)

### Containers

`DocumentsLibraryPage` and `AddDocumentDialog` communicate over loopback with the local API, which stores document metadata and text within the local workspace store and validated local document directories.

![C4 container view for managing the local documents library](diagrams/c4-container.png)

### Components

Inside the local API, `DocumentsController` dispatches library queries to `GetDocumentsLibraryQueryHandler`, inline edits to `UpdateDocumentContentCommandHandler`, and additions to `CreateDocumentCommandHandler`.

![C4 component view for managing the local documents library](diagrams/c4-component.png)

### Class structure

`LibraryDocument` enforces nonblank title and body text invariants, `DocumentEditorState` captures inline edit transitions including `ReadOnly`, and `ChatDocumentReference` models the handoff payload to `/chat`.

![Class diagram for managing the local documents library](diagrams/class-structure.png)

### Behaviour — open a document and hand off to chat

Selecting a document from recently opened items loads its body text from local storage and exposes `Discuss in Chat`, which routes to `/chat` carrying the selected `ChatDocumentReference`.

![Sequence diagram for opening a document and handing off to chat](diagrams/sequence-open-and-handoff-document.png)

### Behaviour — edit document text inline with validation and read-only guard

Saving inline edits rejects blank document text in `Invalid` (`Enter a value for document text.`), transitions valid edits through `Submitting` to `Success`, and disables editing (with proposed `403` backend rejection) when the caller holds `ReadOnly` access.

![Sequence diagram for inline document editing, validation, and read-only enforcement](diagrams/sequence-edit-document-inline.png)

### Behaviour — add a document to the local library

Opening `add-document` blocks blank `Title` input in `Invalid` (`Enter a value for title.`), locks duplicate submissions in `Busy`, persists the new `LibraryDocument` locally with `added-to-library`, and preserves typed input in `Failed` on disconnect.

![Sequence diagram for adding a document to the local library](diagrams/sequence-add-document.png)

## Local reference storage (013)

Use protected SQLite records for titles and text, keyed by stable ID. Keep the selected reference in the URL. Require a matching revision to save. Render a read-only view when the service disallows edits. Pass only the reference ID to Chat.
