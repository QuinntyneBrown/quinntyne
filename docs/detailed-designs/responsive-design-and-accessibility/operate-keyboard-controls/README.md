# Operate keyboard controls

## Overview

Quinntyne Life OS and its public web properties support full keyboard operation without a pointer device across all 53 screens, all 63 workspace dialogs, and every media viewer. A visitor or workspace owner enters any page through a `Skip to content` control targeting `<main>`, triggers global workspace shortcuts without colliding with text entry, navigates photographic frames by arrow keys, and operates the public portfolio lightbox through keyboard commands and bounded touch gestures.

This feature sits in the responsive design and accessibility subsystem (`L1-018`) and defines shortcut scoping, editable-field guards, workspace frame review controls, public media cycling, and lightbox zoom-reset and swipe rules.

- **skip link** — first keyboard-focusable anchor on a document that transfers focus directly to the `<main>` landmark
- **editable-field guard** — event check that suppresses single-key shortcuts when focus resides inside `<input>`, `<textarea>`, `<select>`, or `[contenteditable="true"]`
- **staged Escape dismissal** — two-step `Escape` sequence in `1Lightbox` that clears zoom before closing the overlay
- **cyclic index wrapping** — modulo navigation where advancing past item `N` wraps to item `1` and retreating before item `1` wraps to item `N`
- **swipe threshold** — horizontal touch distance strictly above `48px` required to change slides in an unzoomed `1Lightbox`

The local workspace application handles global search (`Ctrl+K` / `Cmd+K`), theme persistence (`T`), and `/photograph` curation (`ArrowLeft`, `ArrowRight`, `P`) against the loopback workspace host. The personal public website (`0Photography`) and photography portfolio (`1SelectedWork`, `1Lightbox`) execute all keyboard and touch interactions strictly in the browser with zero workspace backend.

## Description

This vertical slice spans global DOM keydown routing, skip-link transfer, workspace search launching, `/photograph` frame curation, and client-only public media navigation. No production application codebase exists in the repository yet; every production class below is a **proposed type** contrasted with the **existing static mock baseline**.

### Existing repository baseline (static mocks)

- **`docs/mocks/assets/mock.js`** — binds global `keydown` handlers for `t` (theme toggle), `Escape` (dismissing `[data-dismiss-on-escape]`, `.modal`, or `.side.show`), and `Ctrl+K` / `Cmd+K` (activating `[aria-label="Search"]`). On `photograph`, it binds `ArrowLeft`, `ArrowRight`, and lowercase `p` to static state links. Known mock gaps relative to `L2-065`: lowercase-only matching for `t` and `p`, broad `[contenteditable]` selector instead of `[contenteditable="true"]`, and absence of `0Photography`, `1SelectedWork`, and `1Lightbox` static scripts.
- **`docs/mocks/assets/ui.css`** — defines `.skip-link` (`top: var(--space-4)` on `:focus-visible`) and `.q :focus-visible` (`outline: 3px solid var(--life-ink-cd5738); outline-offset: 3px`).
- **`docs/mocks/pages/today/default.html` and `docs/mocks/pages/photograph/default.html`** — render `<a class="skip-link" href="#main">Skip to content</a>` as the first body element, `<main class="content" id="main">`, and `/photograph` frame links `frame-1`..`frame-17` with `[aria-pressed]` pick toggles.

### Proposed production components and types

- **`SkipLinkController`** *(proposed)* — ensures `Skip to content` is the first focusable element across all 53 screens, transfers keyboard focus directly to `<main tabindex="-1">` on activation, and preserves focus visibility without trapping `Tab`.
- **`EditableFieldGuard`** *(proposed)* — inspects `event.target` and composed shadow targets against `<input>`, `<textarea>`, `<select>`, and `[contenteditable="true"]`. When matched, it blocks single-key shortcuts (`T`, `P`) so typed characters enter the field uninterrupted while permitting `Escape` where dialog or menu dismissal applies.
- **`GlobalShortcutRouter`** *(proposed)* — workspace application keyboard dispatcher active on all 39 routes. It normalizes letter keys case-insensitively (`T`/`t`, `P`/`p`), ignores modified chords when plain single keys are expected, routes `Ctrl+K` / `Cmd+K` to `WorkspaceSearchLauncher`, routes `Escape` to the active dialog, drawer, or menu, and routes `T` outside editable fields to `ThemePreferenceController`.
- **`WorkspaceSearchLauncher`** *(proposed)* — opens `search-workspace`, focuses its search `<input>`, queries the loopback `WorkspaceSearchApi`, and coordinates `Escape` closure back to the triggering control.
- **`PhotographFrameNavigator`** *(proposed)* — workspace controller on `/photograph` handling `ArrowLeft` and `ArrowRight` across frames (`frame-1`..`frame-17`) and `P` outside editable fields to toggle `Picked` / `unpicked` state via the loopback `PhotoCurationApi`.
- **`PublicShowcaseKeyController`** *(proposed; static public sites only)* — client-side controller for `0Photography` modal and `1SelectedWork`, handling cyclic `ArrowLeft` / `ArrowRight` wrapping (`1..3` on `0Photography` and `1..N` on `1SelectedWork`) and `Escape` modal dismissal with zero backend traffic.
- **`LightboxInteractionController`** *(proposed; static photography portfolio only)* — owns the `1Lightbox` state machine (`Closed`, `OpenUnzoomed`, `OpenZoomed`). It wraps `ArrowLeft`, `ArrowRight`, and thumbnail activations cyclically across `1..N`, resets zoom unconditionally to `OpenUnzoomed` on every slide change, and enforces two-stage `Escape` (`OpenZoomed` -> `OpenUnzoomed`, then `OpenUnzoomed` -> `Closed` returning to `1Gallery`).
- **`SwipeGestureRecognizer`** *(proposed; static photography portfolio only)* — measures horizontal touch delta (`endX - startX`) on the active `1Lightbox` image. It emits `AdvanceNext` or `RetreatPrevious` only when state is `OpenUnzoomed` and `|deltaX| > 48px`; gestures with `|deltaX| <= 48px` (including exact `48px`) or gestures while `OpenZoomed` (for example `120px`) return a no-op outcome.
- **`FocusIndicatorPolicyRule`** *(proposed; proposed production policy)* — stylesheet and audit contract verifying that every interactive element renders a visible focus indicator (`>= 2px` outline with `>= 3:1` contrast) and that zero unintended keyboard traps exist across all 53 screens.
- **`WorkspaceSearchApi` and `PhotoCurationApi`** *(proposed; workspace loopback backend only)* — loopback-only local workspace endpoints backing `search-workspace` lookups, theme preference storage, and `/photograph` pick persistence. Neither exists on public static sites.
- **Frontend framework binding** — `<TO SUPPLY>`.

### Domain state transitions and failure handling

- **Shortcut scope arbitration:** `GlobalShortcutRouter` evaluates active `ShortcutScope` in strict precedence: `EditableField` suppresses `T` and `P` so characters insert into inputs (including `edit-description` on `/photograph`); `ModalOverlay` captures `Escape` to dismiss the open modal and blocks background route shortcuts; `PhotographViewer` enables `ArrowLeft`, `ArrowRight`, and `P`; `GlobalWorkspace` enables `Ctrl+K` / `Cmd+K`, `T`, and drawer `Escape`.
- **`1Lightbox` state machine:**
  - `Closed` -> `OpenUnzoomed` (on selecting image `k` from `1SelectedWork` or `1Gallery`).
  - `OpenUnzoomed` -> `OpenZoomed` (on zoom toggle).
  - `OpenZoomed` -> `OpenUnzoomed` (on zoom toggle, first `Escape` press, or any arrow/thumbnail slide change).
  - `OpenUnzoomed` -> `Closed` (on second/unzoomed `Escape` press or close button, returning to `1Gallery`).
- **Failure and boundary paths:**
  - If `PhotoCurationApi` rejects a `P` pick toggle (due to `read-only` permission or loopback service failure), `PhotographFrameNavigator` reverts the optimistic toggle, retains the authoritative frame state, and surfaces a recoverable error notification.
  - If `Ctrl+K` / `Cmd+K` is pressed while a modal or mobile drawer is already open, `GlobalShortcutRouter` ignores the trigger to prevent stacked overlays.
  - If a horizontal touch gesture in `1Lightbox` has `|deltaX| <= 48px` or fires in `OpenZoomed`, `SwipeGestureRecognizer` suppresses slide change so pinch/pan gestures never skip slides.

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines level-1 requirement `L1-018`.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-065` | `L1-018` | Every screen, dialog, and media viewer must support complete keyboard operation without requiring a pointer device. All app and public pages must expose `Skip to content` as the first keyboard focusable control. Across all 39 app routes, `Ctrl+K` / `Cmd+K` must open `search-workspace`, `Escape` must dismiss the active dialog/drawer/menu, and `T` must toggle light/dark theme only when focus is outside editable fields (`<input>`, `<textarea>`, `<select>`, `[contenteditable="true"]`). On `/photograph`, `ArrowLeft`/`ArrowRight` must navigate frames (`frame-1`..`frame-17`) and `P` must toggle pick state outside editable fields. On `0Photography` modal, `1SelectedWork`, and `1Lightbox`, `ArrowLeft`/`ArrowRight` must cycle cyclically; on `1Lightbox`, `Escape` must unzoom first if zoomed and return to `1Gallery` when unzoomed, selecting any thumbnail or arrow must reset zoom to unzoomed, and horizontal swipe `> 48px` must advance only when unzoomed. **`[Proposed production policy]`** All interactive elements must display a visible focus indicator (`>= 2px` outline with `>= 3:1` contrast) and zero unintended keyboard traps shall exist. |

## Diagrams

### System context

The workspace owner operates all 39 Life OS routes, workspace search, and `/photograph` frame review by keyboard against the local workspace host. Public visitors navigate `0Photography`, `1SelectedWork`, and `1Lightbox` via keyboard and touch strictly inside the browser against static public properties with zero workspace backend.

![C4 system context for operating keyboard controls](diagrams/c4-context.png)

### Containers

The workspace frontend exchanges search, theme preference, and photograph pick commands with the loopback workspace host. The personal website and photography portfolio bundles run entirely in the browser with no workspace API container.

![C4 container view for operating keyboard controls](diagrams/c4-container.png)

### Components

Inside the workspace frontend, `SkipLinkController`, `EditableFieldGuard`, `GlobalShortcutRouter`, `WorkspaceSearchLauncher`, and `PhotographFrameNavigator` enforce keyboard routing and editable-field isolation. Inside the static public frontends, `SkipLinkController`, `PublicShowcaseKeyController`, `LightboxInteractionController`, and `SwipeGestureRecognizer` operate purely in the client runtime.

![C4 component view for operating keyboard controls](diagrams/c4-component.png)

### Class structure

`GlobalShortcutRouter` delegates target inspection to `EditableFieldGuard` and tracks `ShortcutScope`, while `LightboxInteractionController` owns `LightboxZoomState` and consumes `SwipeOutcome` values from `SwipeGestureRecognizer`. `FocusIndicatorPolicyRule` captures the proposed production policy for visible focus rings and trap-free navigation.

![Class diagram for operating keyboard controls](diagrams/class-structure.png)

### Behaviour — global workspace shortcuts and editable-field guard

Pressing `Tab` and activating `Skip to content` focuses `<main>`. Pressing `Ctrl+K` / `Cmd+K` opens `search-workspace` against the loopback search service and closes on `Escape`. Pressing `T` outside editable controls toggles light and dark themes, whereas typing `t` or `p` inside an editable input inserts text without triggering theme or pick actions.

![Sequence diagram for global workspace shortcuts and editable-field guard](diagrams/sequence-workspace-shortcuts-and-editable-guard.png)

### Behaviour — photograph frame navigation and pick toggle

On `/photograph`, `ArrowLeft` and `ArrowRight` advance or retreat across `frame-1`..`frame-17`, and `P` outside editable fields persists a pick toggle through the loopback `PhotoCurationApi`. When the local service rejects the write or reports read-only mode, the viewer preserves the prior pick state and presents a recoverable notice.

![Sequence diagram for photograph frame navigation and pick toggle](diagrams/sequence-photograph-frame-navigation.png)

### Behaviour — public lightbox two-stage Escape, zoom reset, and swipe threshold

Strictly inside the static photography portfolio browser runtime with zero workspace backend, `1Lightbox` clears zoom on the first `Escape` press and returns to `1Gallery` on the second `Escape` press. Selecting arrows or thumbnails while zoomed resets zoom and wraps cyclically `1..N`, while touch swipes advance only when unzoomed with absolute horizontal delta strictly greater than `48px`.

![Sequence diagram for public lightbox two-stage Escape, zoom reset, and swipe threshold](diagrams/sequence-lightbox-escape-and-swipe.png)

## Browser delivery

Use the supplied vector geometry for all three specimens. Keep the internal identity board outside public assets. Bind skip links to focusable main landmarks and trap dialog focus. Check the viewport matrix with Chromium and evaluate contrast against the shared theme tokens.
