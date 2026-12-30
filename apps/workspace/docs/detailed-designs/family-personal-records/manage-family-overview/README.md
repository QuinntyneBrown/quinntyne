# Manage the household family overview

## Overview

The household family overview at `/family` (`h8NiVfXjq64VHYzEqJLW3S`) presents household member profiles (`Alex`, `Jordan`, `Sam`), shared family events, and household planning summaries in one local view. Selecting a member opens that member's routine profile on `/member`, and the `new-family-member` dialog adds new household members locally.

Key terms used across this slice:

- **household member** — family profile record holding a display name, derived initials badge, active focus summary, and stable slug used to route into `/member`
- **shared family event** — household-scoped calendar entry (`16:00 Family skating`) surfaced on `/family` with a `View week` link to `/calendar`
- **household summary link** — shortcut from `/family` into household areas such as `Recurring costs`, `Shopping`, `Nutrition`, and `Plan a weekend outing` on `/life-records`

The repository currently holds static HTML mocks under `docs/mocks/pages/family/` and `docs/mocks/dialogs/new-family-member/`. No production frontend or local backend service exists yet; all components, controllers, handlers, entities, and repositories described below are proposed production types.

## Description

Implemented prototype artifacts reside at `docs/mocks/pages/family/{default,loading,empty,error,offline,forbidden,edge,long}.html` and `docs/mocks/dialogs/new-family-member/{default,busy,invalid,failed}.html`. The proposed production slice spans the family overview page, member-creation dialog, local API, domain model, and embedded store.

### Proposed frontend components

- **`FamilyOverviewPage`** — route component for `/family` implementing `Std7` (`Default`, `Loading`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`) plus `Long`. It renders household member cards (`Alex`, `Jordan`, `Sam`), the shared family calendar section (`Family calendar` linking to `/calendar`), and household planning links (`Recurring costs`, `Shopping`, `Nutrition`, `Plan a weekend outing` linking to `/life-records`), plus navigation to `/today` and `/business`. Activating any member card routes to `/member?member={slug}` scoped to that member.
- **`HouseholdListContainer`** — scrollable layout wrapper handling `Long` household datasets across `XS` (`< 576px`) through `XL` (`>= 1200px`) viewports without horizontal overflow or clipped rows. Under proposed production policy, datasets exceeding `100` rows use virtualization or pagination; page size is `<TO SUPPLY>`.
- **`NewFamilyMemberDialog`** — modal dialog (`new-family-member`) collecting a required `Name` field across `Default`, `Busy`, `Invalid`, and `Failed` states. Submitting a blank `Name` enters `Invalid` and shows `Enter a value for name.` without persisting. Valid submission enters `Busy` (blocking duplicates), creates the member locally, and updates the member grid. A local disconnect enters `Failed`, preserves the entered name, and offers `Try again`.
- **`FamilyApiClient`** — typed loopback client calling `GET /api/family` and `POST /api/family/members`.

### Proposed backend and domain components

- **`FamilyController`** — local API controller exposing `GET /api/family` and `POST /api/family/members`. Under proposed production policy, loopback host verification and runtime owner authorization execute before handler dispatch.
- **`GetFamilyOverviewQuery`** and **`GetFamilyOverviewQueryHandler`** — query and handler loading all `FamilyMember` records, upcoming `SharedFamilyEvent` items, and `HouseholdSummaryCategory` links into a `FamilyOverviewSnapshot`.
- **`CreateFamilyMemberCommand`** and **`CreateFamilyMemberCommandHandler`** — command and handler validating nonblank `Name`, generating a normalized slug and initials, constructing a `FamilyMember`, and saving it via `FamilyMemberRepository`.
- **`FamilyMember`** — domain entity holding `Id`, `Slug`, `Name`, `Initials`, `FocusSummary`, and `CreatedAt`. Its factory rejects blank or whitespace-only `Name`.
- **`FamilyMemberRepository`** and **`HouseholdOverviewReadRepository`** — proposed persistence adapters over the local embedded database (`<TO SUPPLY>`).

### Domain state transitions and failure handling

- **Overview states (`Std7` + `Long`):** `Loading -> Default` for normal household sizes; `Loading -> Long` for extended member and schedule lists with unclipped vertical scrolling across `XS`–`XL`; `Loading -> Empty` when zero members exist (offering `Add member`); `Loading -> Error` on local service failure (`Try again`); `Any -> Offline` on disconnect (read-only cached household view with `Reconnect` and disabled `Add member`); `Loading -> Forbidden` on denied access (`View settings`).
- **Member creation transitions:** `Default -> Invalid` on blank `Name` (`Enter a value for name.`); `Default -> Busy` on valid submit; `Busy -> Closed` on commit; `Busy -> Failed` on local service disconnect with preserved `Name` and `Try again`.
- **Proposed production policies:** Runtime `403` enforcement, AES-256-GCM encryption at rest for private household records, and `> 100`-item list virtualization remain proposed production policies.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines level-1 (L1) requirement `L1-003`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-005` | `L1-003` | `/family` (`h8NiVfXjq64VHYzEqJLW3S`) must display household members (`Alex`, `Jordan`, `Sam`), shared family events, and household summaries, supporting long lists and member creation. |

## Diagrams

### System context

The workspace owner views household members, shared events, and household plans inside the local Life OS workspace host.

![C4 system context for managing the household family overview](diagrams/c4-context.png)

### Containers

`FamilyOverviewPage` in the browser UI loads household data and creates new members through the loopback local API backed by the local workspace store.

![C4 container view for managing the household family overview](diagrams/c4-container.png)

### Components

Inside the local API, `FamilyController` dispatches overview reads to `GetFamilyOverviewQueryHandler` and member creation to `CreateFamilyMemberCommandHandler`, persisted via `FamilyMemberRepository`.

![C4 component view for managing the household family overview](diagrams/c4-component.png)

### Class structure

`FamilyOverviewSnapshot` aggregates `FamilyMember`, `SharedFamilyEvent`, and `HouseholdSummaryCategory` records, while `CreateFamilyMemberCommandHandler` validates and persists new `FamilyMember` entities.

![Class diagram for managing the household family overview](diagrams/class-structure.png)

### Behaviour — load family overview and open member profile

Loading `/family` retrieves household members, shared events, and summaries—rendering `Default`, scrollable unclipped `Long` lists across `XS`–`XL`, or `Empty` recovery—and selecting a member card navigates directly to `/member` scoped to that member.

![Sequence diagram for loading the family overview and opening a member profile](diagrams/sequence-load-family-overview.png)

### Behaviour — add a household family member

Opening `new-family-member` validates nonblank `Name` (blocking blank input with `Enter a value for name.`), locks duplicate submissions in `Busy`, persists the new `FamilyMember` locally, and preserves input on disconnect in `Failed`.

![Sequence diagram for adding a household family member](diagrams/sequence-add-family-member.png)

## Local profiles (009)

Store household members with integer IDs. The profile URL uses the ID, including when names coincide. Show a real empty state on first use. Acceptance fixtures create Alex, Jordan and Sam through the owner interface. The calendar can associate a personal event with one member.
