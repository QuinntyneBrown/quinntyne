# Inspect lightbox photograph

## Overview

The photography portfolio lightbox (`1Lightbox`, Magic Patterns design `h4TRcp6wwoWg5vNibS1813`, screen ID `gTSjtgz1bnfuQafoEqDVdt`) provides full-screen single-frame inspection with cyclic slide navigation, zoom reset guarantees, staged keyboard dismissal, and touch-swipe thresholds.

Key terms used in this slice:

- **full-screen lightbox viewer** — modal inspection surface on `1Lightbox` presenting a single portfolio photograph with cyclic navigation, thumbnail strip, position counter (`1..N`), descriptive `alt` text, and zoom toggle
- **two-stage Escape dismissal** — keyboard rule in which `Escape` exits zoom while keeping `1Lightbox` open when zoomed, and closes `1Lightbox` back to `1Gallery` when unzoomed
- **unzoomed swipe threshold** — horizontal touch displacement boundary (`|deltaX| > 48 px` while unzoomed) governing cyclic slide advancement

Visitors launch `1Lightbox` from `1SelectedWork` (on exact slide `A` or `B`) or `1Gallery` (on exact image `k`). Every image switch via arrows, keyboard `ArrowLeft`/`ArrowRight`, thumbnail clicks, or valid touch swipes wraps cyclically (`N -> 1` and `1 -> N`), completes locally within `100 ms` with zero layout shift, and resets zoom immediately so stale zoomed state never carries to another photograph.

This feature sits inside the `photography-portfolio` subsystem (`L1-014`). The lightbox operates strictly in the visitor's browser over prebuilt static derivative images (`<= 2400 px` display previews and thumbnails), with zero Life OS workspace backend calls and zero raw master file access.

## Description

No production lightbox code exists in the repository yet. The design separates implemented mock assets from proposed runtime types.

**Implemented repository assets (current baseline):**
- `docs/mocks/assets/tokens.css` and `docs/mocks/assets/ui.css` — semantic dark backdrop tokens (`--color-bg-backdrop`), focus-visible ring rules, high-contrast overrides, and `prefers-reduced-motion` rules.
- `docs/mocks/assets/mock.js` — workspace prototype keyboard pattern demonstrating `ArrowLeft`/`ArrowRight` frame navigation and `Escape` dismissal (for local workspace mocks only; not a public site bundle).

**Proposed runtime types (not yet implemented in code):**
- **`LightboxOverlay`** *(proposed)* — accessible modal UI component (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`) rendering the active photograph, visible `alt` text caption, `k / N` position counter, previous/next arrow buttons, thumbnail strip, zoom toggle button, and close button. It traps keyboard focus while open and restores focus to the launching trigger on close.
- **`LightboxStateMachine`** *(proposed)* — in-browser domain state machine owning `LightboxViewerState`, `currentIndex` (`1..N`), `totalCount` (`N`), and `zoomLevel`. It enforces cyclic wrap, mandatory zoom reset on any index change, and two-stage `Escape` transitions.
- **`TouchSwipeRecognizer`** *(proposed)* — pointer/touch gesture recognizer measuring horizontal displacement `deltaX = endX - startX` and enforcing the strict `> 48 px` threshold (`49 px` advances or retreats; `<= 48 px`, including exact `48 px`, makes no change; any swipe while `OpenZoomed`, such as `120 px`, is ignored).
- **`LightboxViewerState`** *(proposed)* — enumeration of modal states: `Closed`, `OpenUnzoomed`, and `OpenZoomed`.
- **`SwipeDecision`** *(proposed)* — enumeration of gesture outcomes: `NextSlide`, `PreviousSlide`, and `Ignored`.
- **`LightboxSlide`** *(proposed)* — immutable value object carrying `frameId`, `position` (`1..N`), `displaySrc`, `thumbnailSrc`, `width`, `height`, `aspectRatio`, and non-empty `altText`.
- **`PortfolioNavigationService`** *(proposed)* — client-side router returning control to `1Gallery` when `1Lightbox` closes from `OpenUnzoomed`.

**Domain state transitions and failure handling:**
- Opening from `1SelectedWork` or `1Gallery` transitions `Closed -> OpenUnzoomed(index = k)`.
- Activating the zoom toggle switches `OpenUnzoomed(k) <-> OpenZoomed(k)`.
- Navigating to any different frame via next/previous arrow, `ArrowLeft`/`ArrowRight`, thumbnail selection, or valid unzoomed swipe transitions `(OpenUnzoomed | OpenZoomed)(k) -> OpenUnzoomed(nextIndex)`, where `nextIndex` wraps `N -> 1` on forward and `1 -> N` on backward navigation. Zoom resets synchronously before rendering the next frame.
- Pressing `Escape` while in `OpenZoomed(k)` transitions `OpenZoomed(k) -> OpenUnzoomed(k)` without closing the viewer.
- Pressing `Escape` while in `OpenUnzoomed(k)` transitions `OpenUnzoomed(k) -> Closed`, returns to `1Gallery`, and restores focus to the originating frame control.
- Swipe handling checks `state === OpenUnzoomed` and `Math.abs(deltaX) > 48`; if `state === OpenZoomed` or `Math.abs(deltaX) <= 48`, `TouchSwipeRecognizer` returns `Ignored` and preserves the current slide.
- If a display derivative fails to load, `LightboxOverlay` preserves the reserved stage geometry (`CLS = 0`), displays the slide's `altText` fallback, and keeps arrows, thumbnails, zoom reset, and `Escape` dismissal functional.
- Under `L2-054`, responsive XS–XL layout, accessible control names, descriptive `alt` text, and WCAG AA contrast apply across all portfolio screens, while programmatic form error binding (`aria-invalid` / `aria-describedby` on `1Inquiry`) and modal focus-trap / `prefers-reduced-motion: reduce` (`<= 10 ms`) policies remain `[Proposed production policy]` items for review.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-051` | `L1-014` | The full-screen portfolio lightbox (`1Lightbox`) must support cyclic navigation (arrows, keyboard `ArrowLeft`/`ArrowRight`, and thumbnails), position count (`1..N`), `alt` text display, zoom toggle with automatic reset on image change, two-stage `Escape` dismissal, and unzoomed horizontal swipe detection strictly above `48px`. |
| `L2-054` | `L1-014` | All six photography portfolio screens must maintain responsive layouts across XS–XL viewports, complete keyboard and screen-reader accessibility, WCAG AA light/dark contrast, and smooth non-shifting media transitions. |

## Diagrams

### System context

A portfolio visitor inspects full-screen photography inside the static Photography Portfolio site served over HTTPS from a static file host, with zero Life OS workspace backend involvement.

![C4 system context for inspecting a lightbox photograph](diagrams/c4-context.png)

### Containers

The browser executes `1Lightbox` inside the static portfolio web app using prebuilt derivative previews and thumbnails from the static bundle; no server API handles zoom, swipe, or slide state.

![C4 container view for inspecting a lightbox photograph](diagrams/c4-container.png)

### Components

Inside the static portfolio web app, `LightboxOverlay` delegates state transitions to `LightboxStateMachine`, touch gesture thresholding to `TouchSwipeRecognizer`, and dismissal routing to `PortfolioNavigationService`.

![C4 component view for inspecting a lightbox photograph](diagrams/c4-component.png)

### Class structure

`LightboxOverlay` coordinates `LightboxStateMachine` and `TouchSwipeRecognizer`, modeling `LightboxViewerState`, `SwipeDecision`, and composed `LightboxSlide` items.

![Class diagram for inspecting a lightbox photograph](diagrams/class-structure.png)

### Behaviour — cyclic navigation and mandatory zoom reset

Switching frames by arrow button, keyboard `ArrowLeft`/`ArrowRight`, or thumbnail wraps cyclically (`N -> 1`, `1 -> N`) and synchronously resets `OpenZoomed` to `OpenUnzoomed` within `100 ms` with zero layout shift (`L2-051`, `L2-054`).

![Sequence diagram for cyclic navigation and zoom reset in lightbox](diagrams/sequence-navigate-and-reset-zoom.png)

### Behaviour — two-stage Escape dismissal

Pressing `Escape` while zoomed transitions `OpenZoomed -> OpenUnzoomed` and stays open on the active image; pressing `Escape` while unzoomed closes `1Lightbox` and returns the visitor to `1Gallery` (`L2-051`, `L2-054`).

![Sequence diagram for two-stage Escape dismissal in lightbox](diagrams/sequence-two-stage-escape-dismissal.png)

### Behaviour — touch swipe threshold and zoomed-state guard

`TouchSwipeRecognizer` advances or retreats cyclically only when `OpenUnzoomed` and `|deltaX| > 48 px` (such as `49 px`); gestures with `|deltaX| <= 48 px` (including `48 px`) or any gesture while `OpenZoomed` (such as `120 px`) are ignored (`L2-051`).

![Sequence diagram for touch swipe guard in lightbox](diagrams/sequence-touch-swipe-guard.png)

## Public runtime

Build the supplied Magic Patterns screens as isolated, client-only static assets with local images and fonts. Navigation uses in-memory state. The rendered HTML snapshots also serve as phone and desktop mocks in both color schemes. No private service, analytics or browser persistence is required.
