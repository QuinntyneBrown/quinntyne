# Adapt viewport layouts

## Overview

Quinntyne Life OS spans 53 screens across four properties: 39 local-first workspace application routes (`kXZogrSDS6AkdxRvcYGnM4`), seven personal public website screens (`sAqBkJNBPaXGaqf4D76iVT`), six photography portfolio screens (`h4TRcp6wwoWg5vNibS1813`), and one brand identity board (`w4PxVUez94HjZe4iigq2xa`). Every screen, all 63 workspace dialogs, and all 39 notification groups operate across phone, tablet, laptop, and desktop displays without horizontal page scrolling, clipped text, or unreachable controls.

This feature sits in the responsive design and accessibility subsystem (`L1-018`) and defines how layout geometry, navigation chrome, grids, dialogs, and toast stacks adapt across five standardized viewport tiers.

- **viewport tier** — named width band (`XS`, `SM`, `MD`, `LG`, `XL`) that selects column counts, navigation chrome, and overlay bounds
- **horizontal page overflow** — layout failure where `document.documentElement.scrollWidth` exceeds `window.innerWidth`
- **mobile navigation drawer** — dismissible off-canvas sidebar overlay that replaces the persistent workspace rail below `576px`
- **contained scroll region** — inner wrapper that scrolls wide tables, tab bars, or long dialog bodies without widening the root document
- **touch target** — interactive control bounding box evaluated for pointer and finger accuracy on narrow viewports

The local workspace application runs on a single-owner loopback host (`127.0.0.1` / `::1`) and loads route data from local workspace services. The personal public website, the photography portfolio, and the brand identity board are static HTML, CSS, and client-side script outputs with zero workspace backend connection.

## Description

This vertical slice spans browser viewport observation, CSS layout token selection, responsive navigation chrome, dialog and notification geometry, and optional local workspace layout preferences. No production application source code exists in the repository yet; every production class and controller below is a **proposed type** distinguished from the **existing static mock baseline**.

### Existing repository baseline (static mocks)

- **`docs/mocks/assets/tokens.css`** — defines starter responsive custom properties (`--layout-breakpoint-sm: 40rem` [`640px`], `--layout-breakpoint-md: 48rem` [`768px`], `--layout-breakpoint-lg: 64rem` [`1024px`], `--layout-breakpoint-xl: 80rem` [`1280px`], `--layout-columns`, `--target-min: 1.5rem` [`24px`], and `--target-comfortable: 2.75rem` [`44px`]).
- **`docs/mocks/assets/ui.css`** — implements `.q` workspace layout rules, `.side` drawer styling, `.sheet` / `.modal` bottom-sheet adaptation, and `.notice` toast sizing using `@media(max-width:1023px)` and `@media(max-width:660px)` rather than the five-tier matrix (`576px`, `768px`, `992px`, `1200px`).
- **`docs/mocks/assets/mock.js`** — toggles `.side.show`, updates `aria-expanded` on `[aria-label="Open menu"]`, sets `inert` on the main container while the drawer or a modal is open, and listens to `window.matchMedia('(min-width:1024px)')` to dismiss the open drawer on resize.
- **`docs/mocks/pages/*`, `docs/mocks/dialogs/*`, `docs/mocks/notifications/*`** — provide 1,066 static HTML review states across 39 workspace pages, 63 dialogs, and 39 notification groups. Public screens (`0Home`..`0Contact`, `1SelectedWork`..`1Inquiry`, `2Identity`) are not yet present in `docs/mocks/`.

### Proposed production components and types

- **`BreakpointEvaluator`** *(proposed)* — browser service that evaluates `window.innerWidth` against the five canonical tiers: `XS` (`< 576px`), `SM` (`>= 576px` and `< 768px`), `MD` (`>= 768px` and `< 992px`), `LG` (`>= 992px` and `< 1200px`), and `XL` (`>= 1200px`). It publishes a typed `ViewportGeometrySnapshot` on initial mount and on debounced resize or orientation events.
- **`ResponsiveShellController`** *(proposed)* — workspace application shell controller across all 39 routes. It maps `ViewportTier` to `NavigationSurfaceMode` (`MobileDrawerClosed`, `MobileDrawerOpen`, `CompactRail`, `PersistentSidebar`) and coordinates sidebar collapse transitions without retaining stale `inert` locks.
- **`MobileNavigationDrawer`** *(proposed)* — workspace drawer component active on `XS` (`< 576px`) and compact `SM` viewports. It exposes an `Open menu` toggle, displays a dismissible drawer with `Close menu` and `Escape` dismissal, marks background siblings `inert`, and automatically closes when the viewport widens into `LG` or `XL`.
- **`ResponsiveGridAdapter`** *(proposed)* — shared layout primitive used by both the workspace application and static public pages. It constrains photo grids (`1`–`2` columns on `XS`, `2` on `SM`, `2`–`3` on `MD`, `3`–`4` on `LG`, `4+` on `XL`), switches `/calendar` between single-day (`view-5-0`..`view-5-6`) on `XS` and 7-day grid on `LG`/`XL`, keeps prose measure within `60–75ch` on `0About` and `1About`, preserves `>= 16px` clear space around `2Identity` specimens, and wraps wide tables in contained horizontal scroll containers.
- **`ResponsiveDialogContainer`** *(proposed)* — dialog shell for all 63 workspace dialogs (`scroll` and standard variants). It enforces per-tier bounds: `>= 92%` width sheet with internal vertical scroll on `XS`, `<= 540px` on `SM`, `<= 640px` with `<= 80vh` body cap on `MD`, `<= 720px` on `LG`, and `<= 760px` on `XL`, keeping header and primary/cancel actions continuously reachable.
- **`ToastStackLayoutManager`** *(proposed)* — layout manager for all 39 notification groups. It caps visible stacked notifications to `3` with full-width edge inset on `XS`, anchors corner stacks without obscuring primary controls on `SM`/`MD`, and constrains toast width to `<= 420px` on `LG`/`XL`.
- **`TouchTargetAuditRule`** *(proposed; proposed production policy)* — layout verification rule enforcing `>= 44×44px` interactive targets on `XS` and `SM` viewports (`< 768px`), or WCAG 2.2 AA `24×24px` minimum with non-overlapping spacing for dense inline links.
- **`OverflowAuditGuard`** *(proposed)* — automated verification guard checking `document.documentElement.scrollWidth <= window.innerWidth` and zero clipped or overlapped controls at `360px`, `576px`, `768px`, `992px`, and `1280px`.
- **`WorkspaceShellApi` and `WorkspaceLayoutPreferenceService`** *(proposed; workspace loopback backend only)* — loopback-only local workspace endpoints serving screen payloads and persisted shell preferences (`sidebarCollapsed`, active calendar day) for the 39 workspace routes. Neither exists on the public personal site, photography portfolio, or identity board.
- **Frontend framework binding** — `<TO SUPPLY>` (the specifications do not mandate a single frontend component framework; proposed types target standard DOM, CSS custom properties, and typed TypeScript modules).

### Domain state transitions and failure handling

- **Navigation surface transitions:** `MobileDrawerClosed` transitions to `MobileDrawerOpen` on `Open menu` activation (setting `aria-expanded="true"` and background `inert`). `MobileDrawerOpen` transitions to `MobileDrawerClosed` on `Close menu`, `Escape`, route navigation, or viewport expansion past the drawer threshold (restoring focus to `Open menu` and clearing `inert`). Crossing into `MD` activates `CompactRail`; crossing into `LG` or `XL` activates `PersistentSidebar`.
- **Overflow and clipping failure path:** When dynamic content (such as long titles in `long` or `edge` states, wide tables, or long URLs) exceeds container width, `ResponsiveGridAdapter` applies `minmax(0, 1fr)`, `overflow-wrap: anywhere`, and contained horizontal wrappers so root `scrollWidth` remains `<= innerWidth`. If a verification run detects `scrollWidth > innerWidth`, a clipped dialog footer, or a touch target below `44×44px` (`[Proposed production policy]`), `OverflowAuditGuard` records a `LayoutViolation` and fails the acceptance check.
- **Public static boundary failure prevention:** Public screens (`0Home`..`0Contact`, `1SelectedWork`..`1Inquiry`, `2Identity`) compute all breakpoint reflow strictly via static CSS media queries and client-side DOM measurement without issuing any HTTP request to a workspace backend.

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines level-1 requirement `L1-018`.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-064` | `L1-018` | All **53 screens** (39 Life OS app routes, 7 personal public screens, 6 photography portfolio screens, and 1 identity board), all **63 dialogs**, and all **39 notification groups** must render cleanly across all five breakpoints (`XS` through `XL`) without horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`), clipped text, or inaccessible controls. |

## Diagrams

### System context

Both the workspace owner and public visitors access Quinntyne properties across phone, tablet, laptop, and desktop viewports. The workspace application runs on the owner's local loopback host, whereas the personal website, photography portfolio, and brand identity board operate as standalone static web properties without any workspace backend.

![C4 system context for adapting viewport layouts](diagrams/c4-context.png)

### Containers

The local workspace pairs a browser single-page application with a loopback-only workspace host and local store. The public personal site and photography portfolio deploy solely as static HTML, CSS, and client-side script bundles served from a static host, preserving complete runtime isolation from the workspace backend.

![C4 container view for adapting viewport layouts](diagrams/c4-container.png)

### Components

Inside the workspace frontend, `BreakpointEvaluator` drives `ResponsiveShellController`, `MobileNavigationDrawer`, `ResponsiveGridAdapter`, `ResponsiveDialogContainer`, and `ToastStackLayoutManager`. Inside the static public frontends, `BreakpointEvaluator` and `ResponsiveGridAdapter` execute client-side without calling any workspace API.

![C4 component view for adapting viewport layouts](diagrams/c4-component.png)

### Class structure

`BreakpointEvaluator` produces `ViewportGeometrySnapshot` values typed by `ViewportTier`, driving `ResponsiveShellController`, `MobileNavigationDrawer`, `ResponsiveDialogContainer`, and `ToastStackLayoutManager`. `OverflowAuditGuard` and `TouchTargetAuditRule` inspect rendered geometry against `L2-064` bounds, including the proposed production policy for `>= 44×44px` touch targets.

![Class diagram for adapting viewport layouts](diagrams/class-structure.png)

### Behaviour — mobile navigation drawer and breakpoint resize

On an `XS` viewport (`360px`), activating `Open menu` transitions `MobileNavigationDrawer` to `MobileDrawerOpen`, locks the main region with `inert`, and focuses `Close menu`. Dismissing with `Escape` or widening the viewport to `LG` (`992px`) cleanly clears `inert`, collapses the drawer, and restores persistent sidebar navigation while keeping workspace shell state synchronized with the local loopback host.

![Sequence diagram for mobile navigation drawer and breakpoint resize](diagrams/sequence-mobile-drawer-and-resize.png)

### Behaviour — responsive dialog, toast bounds, and public static reflow

Opening a `scroll` dialog (`search-workspace`) adapts modal width and height across `XS` (`>= 92%` sheet), `MD` (`<= 640px`, `<= 80vh`), and `XL` (`<= 760px`) while capping stacked toasts to `3` on `XS`. On the public photography portfolio (`1Gallery`), viewport resize reflows columns purely inside the browser with zero workspace backend traffic, and `OverflowAuditGuard` flags any overflow or proposed touch-target violation.

![Sequence diagram for responsive dialog, toast bounds, and public static reflow](diagrams/sequence-dialog-and-public-reflow-alternate.png)

## Browser delivery

Use the supplied vector geometry for all three specimens. Keep the internal identity board outside public assets. Bind skip links to focusable main landmarks and trap dialog focus. Check the viewport matrix with Chromium and evaluate contrast against the shared theme tokens.
