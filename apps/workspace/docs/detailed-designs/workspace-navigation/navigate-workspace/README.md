# Navigate and search the workspace

## Overview

Quinntyne Life OS is a single-owner, local-first workspace organized into 39 application routes across personal life, repositories, photography, bots, meetings, sites, approvals, library, and settings. This feature defines the persistent shell that frames every workspace route, delivers global keyboard search, manages responsive layout navigation, applies light and dark themes, and displays workspace feedback notifications.

Key terms used across this slice:

- **workspace shell** — persistent navigation chrome, top bar, skip link, and main content region rendered across all 39 Life OS routes
- **global search sheet** — modal dialog (`search-workspace`) opened from any route with `Ctrl+K` or `Cmd+K` to locate pages, records, and bots
- **notification group** — route-scoped feedback channel rendering dismissible status and alert messages across seven visual states (`info`, `success`, `warning`, `danger`, `with-action`, `stacked`, and `persistent`)
- **responsive breakpoint** — viewport width threshold governing shell geometry: `XS` (`< 576px`), `SM` (`>= 576px`), `MD` (`>= 768px`), `LG` (`>= 992px`), and `XL` (`>= 1200px`)

The repository currently contains static HTML, CSS, and JavaScript prototype files under `docs/mocks/` that illustrate these interactions with seeded values. No production frontend runtime or local API service exists yet; every application type described below is a proposed production component. The workspace shell connects only to the local host bound to loopback (`127.0.0.1` and `::1`). Public static websites (`0Home`..`0Contact` and `1SelectedWork`..`1Inquiry`) remain isolated static artifacts with zero workspace backend.

## Description

The repository contains implemented prototype files under `docs/mocks/assets/mock.js`, `docs/mocks/assets/ui.css`, `docs/mocks/assets/tokens.css`, `docs/mocks/dialogs/search-workspace/` (`default`, `busy`, `invalid`, `no-results`, `scroll`), and 39 notification mock folders under `docs/mocks/notifications/`. All types below are proposed production components that implement the feature as a vertical slice from browser shell to local search and preference services.

### Proposed frontend components

- **`WorkspaceShellComponent`** — root layout component rendering the `Skip to content` anchor targeting `<main>`, the persistent sidebar rail on `MD`–`XL` viewports, the collapsible mobile drawer (`Open menu` / `Close menu`) on `XS` (`< 576px`) and compact `SM` viewports, the top search trigger (`Search` / `⌘ K`), and the routed page outlet. It enforces zero horizontal overflow across `XS` through `XL` viewports.
- **`KeyboardShortcutService`** — global key listener binding `Ctrl+K` / `Cmd+K` to open `SearchWorkspaceDialog`, `Escape` to close the active drawer or modal, and `T` to toggle theme preference only when focus is outside `<input>`, `<textarea>`, `<select>`, and `[contenteditable="true"]`.
- **`ThemePreferenceStore`** — client state holder switching `data-theme` between `Light` and `Dark`, synchronizing with the local preference endpoint, and exposing accessible toggle state.
- **`SearchWorkspaceDialog`** — modal dialog managing the `SearchDialogState` machine (`Closed`, `Default`, `Busy`, `Invalid`, `NoResults`, `Scroll`). It traps `Tab` / `Shift+Tab` focus inside the sheet, restores focus to the trigger on `Escape` or close, blocks lookup when the query is blank (`Enter a value for find a page or bot.`), displays `No matches` with a `Clear search` recovery control on zero results, and provides a scrollable list in `Scroll` state.
- **`NotificationCenterComponent`** — live-region overlay rendering active items from all 39 notification groups across `Info`, `Success`, `Warning`, `Danger`, `WithAction`, `Stacked`, and `Persistent` states without obscuring primary navigation. Under proposed production policy, `Info`, `Success`, and `WithAction` announce via `role="status"` (`aria-live="polite"`), while `Danger` announces via `role="alert"` (`aria-live="assertive"`).
- **`WorkspaceShellApiClient`** — typed local HTTP/IPC client issuing loopback-only search queries and theme preference reads and updates.

### Proposed backend and domain components

- **`WorkspaceSearchController`** — local API controller exposing `GET /api/workspace/search` and `PUT /api/workspace/preferences/theme`. Under proposed production policy, it validates loopback `Host` and `Origin` headers before dispatching requests.
- **`SearchWorkspaceQuery`** and **`SearchWorkspaceQueryHandler`** — query object and handler validating nonblank input, querying the local search index across routes, records, and bots, and returning ranked `SearchResultItem` records or an empty match set.
- **`UpdateThemePreferenceCommand`** and **`UpdateThemePreferenceCommandHandler`** — command and handler persisting the selected `ThemeMode` (`Light` or `Dark`) in local preferences.
- **`WorkspaceSearchIndex`** — domain query service maintaining searchable route metadata (all 39 routes), configured bot entries (`Quinntyne`, `Shutter`), and indexed local entities. Under proposed production policy, search latency targets `<= 150 ms` (p95) across `10,000` records; exact indexing engine implementation is `<TO SUPPLY>`.
- **`PreferenceRepository`** — local storage adapter persisting workspace theme preference; underlying embedded database technology is `<TO SUPPLY>`.

### Domain state transitions and failure handling

- **Responsive drawer transitions:** At `< 576px`, activating `Open menu` sets `DrawerState` from `Collapsed` to `Expanded`, marks `<main>` inert, and focuses `Close menu`. Activating `Close menu`, pressing `Escape`, or resizing to `>= 992px` restores `Collapsed` and returns focus to `Open menu`.
- **Search dialog transitions:** `Closed -> Default` on `Ctrl+K` / `Cmd+K`; `Default -> Invalid` on blank submission with field-linked error (`Enter a value for find a page or bot.`); `Default -> Busy` during query dispatch; `Busy -> Scroll` when results fill the list; `Busy -> NoResults` on zero hits (`No matches` + `Clear search` resetting to `Default`); `Any -> Closed` on `Escape` or route selection, restoring trigger focus.
- **Notification dismissal:** Activating `Dismiss` removes the toast and shifts focus to the next toast or back to the page trigger. `Persistent` notices stay visible until dismissed or until the underlying condition clears.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-001`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-001` | `L1-001` | The application must render a persistent local-first workspace shell across all 39 routes, providing domain navigation, global keyboard search (`search-workspace`), feedback notifications across all 39 notification groups, keyboard shortcuts, and responsive layouts across XS (`<576px`), SM (`>=576px`), MD (`>=768px`), LG (`>=992px`), and XL (`>=1200px`) viewports. |

## Diagrams

### System context

The workspace owner navigates, searches, and receives feedback inside the local Life OS workspace host on the owner's device, completely isolated from public static sites.

![C4 system context for navigating and searching the workspace](diagrams/c4-context.png)

### Containers

The browser UI communicates exclusively over loopback with the local API, which reads the workspace search index and local preference store.

![C4 container view for navigating and searching the workspace](diagrams/c4-container.png)

### Components

Inside the local API, `WorkspaceSearchController` dispatches search queries to `SearchWorkspaceQueryHandler` and theme updates to `UpdateThemePreferenceCommandHandler`, backed by `WorkspaceSearchIndex` and `PreferenceRepository`.

![C4 component view for navigating and searching the workspace](diagrams/c4-component.png)

### Class structure

`SearchWorkspaceDialog` and `NotificationCenterComponent` track explicit state enums (`SearchDialogState`, `NotificationVariant`, `ThemeMode`), while backend handlers process typed queries and commands against `WorkspaceSearchIndex` and `PreferenceRepository`.

![Class diagram for navigating and searching the workspace](diagrams/class-structure.png)

### Behaviour — global workspace search

Pressing `Ctrl+K` or `Cmd+K` opens `SearchWorkspaceDialog` with trapped focus, dispatches `SearchWorkspaceQuery` to the local API, renders scrollable matches, and navigates to the selected route while restoring focus cleanly on dismissal.

![Sequence diagram for global workspace search](diagrams/sequence-search-workspace.png)

### Behaviour — search validation and empty recovery

Submitting a blank search input transitions the dialog to `Invalid` without calling the backend, whereas a valid query with zero matches transitions to `NoResults` with a `Clear search` recovery action.

![Sequence diagram for search validation and no-results recovery](diagrams/sequence-search-validation-and-empty.png)

### Behaviour — theme shortcut, mobile drawer, and notifications

Pressing `T` outside an editable field toggles light and dark themes and persists the preference locally; at `< 576px` the shell toggles the mobile navigation drawer, and `NotificationCenterComponent` displays and dismisses notifications across all 39 groups.

![Sequence diagram for theme toggle, responsive drawer, and notifications](diagrams/sequence-toggle-theme-and-notifications.png)

## Browser implementation (002–004)

A shared ES module declares grouped destinations. The server accepts only these paths. Native anchors preserve history and deep links. Below desktop width the same navigation moves into a modal drawer. Native dialogs contain focus. Theme preference stays in the browser. Search combines destinations with saved workspace records. Feedback uses a live region with dismissible links.

## Today rail (002)

Frame sfRFouruLXRFqXPJZNrUL3 at 1280 × 900 places Personal at y=88. The default Today mock reserves 27 px above the 31 px mark and 30 px below. Its two-pixel gap belongs to shortcut rows only. Exclude the brand link from that spacing while keeping the existing colors, mobile drawer and 41 px shortcut pitch. Test both themes at the narrow and wide rail widths.
Issue 003. Locate the exact event and task names inside the named Search workspace dialog. Retain agenda and task target assertions on the destination pages. This changes test scope only. No UI, Magic Patterns, mock or token changes.
