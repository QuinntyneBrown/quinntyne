# Manage the personal business and consulting overview

## Overview

The business overview at `/business` (`xer45AHtUU8oZ2wFFUsPPA`) consolidates Quinntyne's consulting engagements, photography studio business links, and weekly planning entry point into one local screen. It allows adding new consulting engagements through `new-engagement`, routes directly to `/studio`, `/estimates`, and `/meeting-room`, and degrades gracefully when one underlying feed fails (`partial` state).

Key terms used across this slice:

- **consulting engagement** — locally tracked consulting work item (`Platform architecture review`, `Angular design workshop`, `Telemetry integration`) holding a name and pipeline stage (`Discovery`, `Proposal`, `Delivery`)
- **photography business summary** — status panel linking `/business` to studio work (`/studio`) and client quotes and invoices (`/estimates`)
- **weekly planning card** — shortcut panel on `/business` linking directly to `/meeting-room` (`Meet`) for coordinating deliverables with `Quinntyne` and `Shutter`

The repository currently holds static HTML mocks under `docs/mocks/pages/business/` and `docs/mocks/dialogs/new-engagement/`. No production frontend or local backend service exists yet; all components, controllers, handlers, entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/business/{default,loading,empty,error,offline,forbidden,edge,partial,long}.html` and `docs/mocks/dialogs/new-engagement/{default,busy,invalid,failed}.html`. The proposed production slice spans the business overview page, `new-engagement` dialog, local API aggregation, domain model, and local storage.

### Proposed frontend components

- **`BusinessOverviewPage`** — route component for `/business` implementing `Std8` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`, `Partial`) plus `Long`. It renders the `Consulting pipeline` list, the `Photography business` panel linking to `/studio` (`Studio pipeline`) and `/estimates` (`Quotes and invoices`), the `Weekly planning` panel linking to `/meeting-room` (`Meet`), and personal sub-navigation to `/today`, `/calendar`, `/family`, and `/life-records`.
- **`BusinessFeedFallbackPanel`** — localized degradation component rendered in `Partial` state when either the photography business feed or consulting feed fails (`Photography business unavailable`), keeping healthy panels visible and offering an inline `Retry` action.
- **`NewEngagementDialog`** — modal dialog (`new-engagement`) collecting a required `Name` field across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Name` enters `Invalid` and displays `Enter a value for name.` linked to the input. Submitting a valid `Name` locks duplicate submits in `Busy`, persists the engagement locally, and refreshes the consulting pipeline. A local disconnect enters `Failed`, preserves the typed name, and exposes `Try again`.
- **`BusinessApiClient`** — typed loopback client calling `GET /api/business/overview`, `GET /api/business/feeds/{feedKey}` (for localized `Retry`), and `POST /api/business/engagements`.

### Proposed backend and domain components

- **`BusinessController`** — local API controller exposing `GET /api/business/overview`, `GET /api/business/feeds/{feedKey}`, and `POST /api/business/engagements`. Under proposed production policy, loopback host validation and runtime owner authorization execute prior to handler dispatch.
- **`GetBusinessOverviewQuery`** and **`GetBusinessOverviewQueryHandler`** — query and handler independently loading consulting engagements (`ConsultingEngagementRepository`) and photography studio/estimate counts (`StudioBusinessSummaryReadRepository`). If either feed throws or times out while the sibling succeeds, the handler returns a `BusinessOverviewSnapshot` marking only the failed feed `Unavailable` so `/business` enters `Partial` rather than full-page `Error`.
- **`CreateConsultingEngagementCommand`** and **`CreateConsultingEngagementCommandHandler`** — command and handler validating nonblank `Name`, creating a `ConsultingEngagement` initialized in `Discovery` stage, and saving it locally.
- **`ConsultingEngagement`** — domain entity holding `Id`, `Name`, `Stage` (`EngagementStage`: `Discovery`, `Proposal`, `Delivery`), `Category` (`Consulting`), and `CreatedAt`. Its constructor enforces nonblank `Name`.
- **`ConsultingEngagementRepository`** and **`StudioBusinessSummaryReadRepository`** — proposed persistence adapters over the local embedded database (`<TO SUPPLY>`).

### Domain state transitions and failure handling

- **Overview resilience states (`Std8` + `Long`):** `Loading -> Default` when all feeds succeed; `Loading -> Partial` when one feed (such as `Photography business`) fails while sibling panels remain interactive with inline `Retry`; `Loading -> Long` when consulting engagements grow into extended scrollable lists; `Loading -> Empty` when zero engagements exist; `Loading -> Error` on total local service loss (`Try again`); `Any -> Offline` on disconnect (cached read-only view with `Reconnect`); `Loading -> Forbidden` on denied access (`View settings`).
- **Engagement creation transitions:** `Default -> Invalid` on blank `Name` (`Enter a value for name.`); `Default -> Busy` on valid submit; `Busy -> Closed` on commit; `Busy -> Failed` on disconnect preserving `Name` with `Try again`.
- **Navigation transitions:** `Studio pipeline` routes to `/studio`; `Quotes and invoices` routes to `/estimates`; `Meet` routes to `/meeting-room`.
- **Proposed production policies:** Runtime `403` enforcement, AES-256-GCM encryption at rest for client/business summaries, and `> 100`-item virtualization for `Long` lists (`<TO SUPPLY>` page size) remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-003`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-008` | `L1-003` | `/business` (`xer45AHtUU8oZ2wFFUsPPA`) must summarize consulting engagements, photography business status, and weekly planning links, supporting engagement creation and graceful partial-data rendering. |

## Diagrams

### System context

The workspace owner reviews consulting engagements, photography business status, and weekly planning links inside the local Life OS workspace host.

![C4 system context for managing the personal business and consulting overview](diagrams/c4-context.png)

### Containers

`BusinessOverviewPage` in the browser UI loads independent consulting and studio feeds and creates engagements through the loopback local API backed by the local workspace store.

![C4 container view for managing the personal business and consulting overview](diagrams/c4-container.png)

### Components

Inside the local API, `BusinessController` dispatches overview aggregation to `GetBusinessOverviewQueryHandler` and engagement creation to `CreateConsultingEngagementCommandHandler`, reading consulting and studio summaries independently.

![C4 component view for managing the personal business and consulting overview](diagrams/c4-component.png)

### Class structure

`BusinessOverviewSnapshot` pairs `ConsultingEngagement` entities with `PhotographyBusinessSummary`, `WeeklyPlanningLink`, and per-feed `FeedAvailability` flags so partial failures stay isolated.

![Class diagram for managing the personal business and consulting overview](diagrams/class-structure.png)

### Behaviour — load business overview, partial retry, and domain links

Loading `/business` fetches consulting and photography feeds independently, rendering healthy panels alongside an inline `Retry` control if one feed degrades (`Partial`), and routes summary links directly to `/studio`, `/estimates`, and `/meeting-room`.

![Sequence diagram for loading the business overview, handling partial degradation, and navigating](diagrams/sequence-load-business-overview.png)

### Behaviour — create a consulting engagement

Opening `new-engagement` validates nonblank `Name` (blocking blank input in `Invalid` with `Enter a value for name.`), locks duplicate submissions in `Busy`, persists the engagement locally, and preserves input in `Failed` on disconnect.

![Sequence diagram for creating a consulting engagement](diagrams/sequence-create-engagement.png)

## Independent feeds (012)

Load consulting engagements and studio assignments in separate panels. Isolate network failures to the affected panel. Store engagement names as protected local entries. Derive the photography summary from assignment stages and estimate versions.
