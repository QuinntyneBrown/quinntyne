# Browse the chaptered videos library

## Overview

The chaptered videos library at `/videos` (`sR141bPnTByMkpsua7V5eM`) manages local reference videos such as `Studio lighting walkthrough`, `Architecture review`, and `Location scouting`. Each video exposes sequential chapter markers (`Chapter 1 of 3` advancing via `Next chapter`), supports adding new local videos through `add-video`, and hands off the active video context directly to `/chat` via `Discuss in Chat`, paired with navigation to `/documents`.

Key terms used across this slice:

- **chaptered video** — locally cataloged reference video identified by slug (`studio-lighting-walkthrough`, `architecture-review`, `location-scouting`), title, ordered `VideoChapter` markers, and current chapter index
- **chapter advancement** — playback state transition triggered by `Next chapter` that moves the active chapter index forward by one (`Chapter 1 of 3` to `Chapter 2 of 3`, represented by the `chapter` mock state) and seeks the local media player to the chapter timestamp
- **video chat reference** — typed context payload (`videoId`, `title`, `activeChapterIndex`, `chapterLabel`) passed when `Discuss in Chat` routes to `/chat`

The repository currently holds static HTML mocks under `docs/mocks/pages/videos/`, `docs/mocks/dialogs/add-video/`, and `docs/mocks/notifications/videos-feedback/`. No production frontend or local backend service exists yet; all components, controllers, handlers, entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/videos/{default,loading,empty,error,offline,forbidden,edge,long,chapter,view-5-architecture-review,view-5-studio-lighting-walkthrough,view-5-location-scouting}.html`, `docs/mocks/dialogs/add-video/{default,busy,invalid,failed}.html`, and `docs/mocks/notifications/videos-feedback/added-to-library.html`. The proposed production slice spans the video library UI, chapter player controller, `add-video` dialog, local API, and local catalog store.

### Proposed frontend components

- **`VideosLibraryPage`** — route component for `/videos` implementing `Std7` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`), `Long`, `Chapter`, and per-video views (`view-5-architecture-review`, `view-5-studio-lighting-walkthrough`, `view-5-location-scouting`). Selecting any recently opened video loads its player and chapter list, exposes `Discuss in Chat` routing to `/chat` with reference context, and links to `/documents`.
- **`ChapteredVideoPlayer`** — player control tracking `ActiveChapterIndex` (`1` through `Chapters.length`) and `PlaybackPositionSeconds`. Activating `Next chapter` invokes `AdvanceChapter()` on the video state, updates playback position to the next chapter's start offset, highlights the active chapter indicator (`Chapter 2 of 3`), and persists playback position locally. Supported local codecs and media streaming transport are `<TO SUPPLY>`.
- **`AddVideoDialog`** — modal dialog (`add-video`) accepting a required `Title` field across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Title` enters `Invalid` (`Enter a value for title.`) and blocks addition. Submitting a valid `Title` locks duplicate submits in `Busy`, saves the video locally, closes the dialog, and emits the `added-to-library` notification. A local disconnect enters `Failed`, preserves the entered `Title`, and provides `Try again`.
- **`VideosApiClient`** — typed loopback client calling `GET /api/library/videos`, `GET /api/library/videos/{slug}`, `PATCH /api/library/videos/{id}/chapter`, and `POST /api/library/videos`.

### Proposed backend and domain components

- **`VideosController`** — local API controller exposing video list, detail, chapter-progress update, and video creation endpoints. Under proposed production policy, loopback host verification and runtime owner authorization execute prior to handler dispatch.
- **`GetVideosLibraryQuery`** and **`GetVideosLibraryQueryHandler`** — query and handler loading recently opened `LibraryVideo` summaries along with the selected video's ordered `VideoChapter` markers and current playback chapter index.
- **`AdvanceVideoChapterCommand`** and **`AdvanceVideoChapterCommandHandler`** — command and handler loading the `LibraryVideo`, advancing its `CurrentChapterIndex` within bounds (`1..Chapters.length`), updating `PlaybackPositionSeconds`, and persisting progress locally.
- **`CreateVideoCommand`** and **`CreateVideoCommandHandler`** — command and handler validating nonblank `Title`, deriving a slug, creating a `LibraryVideo`, and persisting it locally.
- **`LibraryVideo`** and **`VideoChapter`** — domain entity and value object representing a local video and its ordered chapters (`ChapterIndex`, `Label`, `StartSeconds`). `LibraryVideo.AdvanceToNextChapter()` enforces chapter bounds (`1..Chapters.length`) and updates playback offset deterministically.
- **`VideoLibraryRepository`** — proposed local persistence and trusted-folder media resolver (`<TO SUPPLY>` concrete storage backend and metadata extractor).

### Domain state transitions and failure handling

- **Chapter progression transitions:** `Chapter 1 of N -> Chapter 2 of N` on `Next chapter` (`chapter` state), advancing both playback timestamp and highlighted chapter label; when already on chapter `N`, `AdvanceToNextChapter()` clamps at chapter `N` (or loops if specified; wrap behavior is `<TO SUPPLY>`).
- **Video addition transitions:** `Default -> Invalid` on blank `Title` (`Enter a value for title.`, zero persistence); `Default -> Busy` on valid submit; `Busy -> Closed` on commit emitting `added-to-library`; `Busy -> Failed` on disconnect preserving `Title` with `Try again`.
- **Chat handoff:** Activating `Discuss in Chat` passes `ChatVideoReference` (`videoId`, `slug`, `title`, `activeChapterIndex`) directly into `/chat`.
- **Page resilience (`Std7` + `Long`):** Handles `Empty` (no videos added yet), `Long` (extended scrollable list across `XS`–`XL`), `Error` (`Try again`), `Offline` (read-only cached catalog with `Reconnect` and disabled `Add video`), and `Forbidden` (`View settings`).
- **Proposed production policies:** Runtime `403` enforcement and trusted local folder path canonicalization and traversal confinement (rejecting `..`, NUL bytes, and symlinks outside validated roots) remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-004`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-010` | `L1-004` | `/videos` (`sR141bPnTByMkpsua7V5eM`) must manage local reference videos (`architecture-review`, `studio-lighting-walkthrough`, `location-scouting`) with chapter advancement, video addition, and chat handoff. |

## Diagrams

### System context

The workspace owner browses chaptered local reference videos, steps through chapters, adds videos, and discusses active videos in `/chat` inside the local Life OS workspace host.

![C4 system context for browsing the chaptered videos library](diagrams/c4-context.png)

### Containers

`VideosLibraryPage`, `ChapteredVideoPlayer`, and `AddVideoDialog` communicate over loopback with the local API, which reads video metadata and chapter offsets from the local workspace store and validated local video folders.

![C4 container view for browsing the chaptered videos library](diagrams/c4-container.png)

### Components

Inside the local API, `VideosController` dispatches catalog queries to `GetVideosLibraryQueryHandler`, chapter steps to `AdvanceVideoChapterCommandHandler`, and additions to `CreateVideoCommandHandler`.

![C4 component view for browsing the chaptered videos library](diagrams/c4-component.png)

### Class structure

`LibraryVideo` owns ordered `VideoChapter` markers and enforces bounded `AdvanceToNextChapter()` transitions, while `ChatVideoReference` carries the active video and chapter into `/chat`.

![Class diagram for browsing the chaptered videos library](diagrams/class-structure.png)

### Behaviour — select video, advance chapter, and hand off to chat

Selecting a video loads its chapter markers, activating `Next chapter` advances the playback position and chapter highlight (`chapter` state), and activating `Discuss in Chat` opens `/chat` with `ChatVideoReference` available.

![Sequence diagram for selecting a video, advancing chapters, and handing off to chat](diagrams/sequence-play-and-advance-chapter.png)

### Behaviour — add a video to the local library

Opening `add-video` blocks blank `Title` submission in `Invalid` (`Enter a value for title.`), locks duplicate submissions in `Busy`, persists the new `LibraryVideo` locally with `added-to-library`, and preserves typed input in `Failed` on disconnect.

![Sequence diagram for adding a video to the local library](diagrams/sequence-add-video.png)

## Playback (014)

Store reference titles separately from source files. Attach a trusted MP4 or WebM path, then recheck the approved directory on every byte-range request. Use three equal sections as initial chapter markers for unchaptered files. Pass the video ID to Chat.
