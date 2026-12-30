# Create local website

## Overview

Quinntyne Life OS initializes new static websites strictly as local workspace drafts before any page editing or local build occurs. This feature covers the `/new-site` route (`jFMFBFyNufCWLef96Ubzqd`) in the Publishing subsystem (`L1-012`). The feature previews three static site templates (`Portfolio`, `Catalog`, and `Personal`), validates site name and bare hostname format, prevents duplicate hostnames, and creates a local-only website draft without registering domains, provisioning public hosting, or deploying a workspace backend on public sites (zero workspace backend on public sites).

Local domain terms used in this document carry the following meanings:

- **site template** — starter static page blueprint (`Portfolio`, `Catalog`, or `Personal`) defining initial local pages and copy placeholders
- **bare hostname** — lowercase DNS hostname without scheme prefix (`http://` or `https://`), port, or path segment (for example `prints.quinton.com`)
- **local site draft** — newly created `WebsiteDraft` initialized in `Draft` state exclusively on the owner's device

Because `/new-site` is a configuration form (`StdForm`), its form controls are always open and `empty` is not applicable. Selecting `Catalog`, `Portfolio`, or `Personal` updates the template preview (`view-6-catalog`, `view-6-portfolio`, `view-6-personal`) immediately.

## Description

No runtime application code exists in the repository at the current revision; the repository contains specifications under `docs/specs/` and static HTML mocks under `docs/mocks/`. Every frontend component, controller, command, handler, repository, and domain model below is a proposed design type rather than implemented code. Local storage technology remains `<TO SUPPLY>`.

### Frontend proposed types

- **`NewSitePage`** — proposed page component for `/new-site`. It renders inputs for `Site name` and `Hostname`, selectable template cards (`Catalog`, `Portfolio`, `Personal`), a live template preview panel (`view-6-portfolio`, `view-6-catalog`, `view-6-personal`), `Cancel` and `Create site` actions, and the local-only notice confirming domain registration and public hosting remain separate. It implements `StdForm` states (`default`, `loading`, `error`, `offline`, `forbidden`, `edge`, `invalid`, `submitting`, `success`, `read-only`) plus `duplicate`.
- **`TemplatePreviewPresenter`** — proposed UI helper returning static page blueprints and capability descriptions for `Portfolio`, `Catalog` (product pages with email enquiries, orders and payments outside the site), and `Personal` without requiring a network round-trip.
- **`SitesApiClient`** — proposed typed loopback HTTP client calling `POST /api/sites`.

### Backend proposed types

- **`SitesController`** — proposed loopback controller exposing `POST /api/sites`. It verifies owner write permission (returning `403` when `read-only` or `forbidden`) and performs zero external DNS, registrar, or hosting calls.
- **`CreateLocalWebsiteCommand` and `CreateLocalWebsiteCommandHandler`** — proposed command pair normalizing the hostname to lowercase, validating nonblank `Site name`, enforcing bare hostname syntax (rejecting protocols such as `https://`, slashes, whitespace, or invalid labels), checking uniqueness against existing local sites (returning `duplicate` with message `Enter a unique hostname without a protocol or path.`), scaffolding starter static pages from `SiteTemplateBlueprint`, and persisting the new `WebsiteDraft` locally.
- **`WebsiteDraft`** — proposed domain aggregate holding `SiteId`, `SiteName`, `Hostname` (`BareHostname`), `Template` (`SiteTemplateKind`), `LifecycleState` (`Draft`), and `Pages` (`List<WebsitePageDraft>`). Its factory method `CreateDraft(...)` guarantees static-only starter pages with zero workspace API references.
- **`BareHostname`** — proposed value object validating DNS label syntax and rejecting schemes, ports, query strings, and path segments.
- **`SiteTemplateBlueprint`** — proposed domain service supplying initial static page definitions for `Portfolio`, `Catalog`, and `Personal`.
- **`IWebsiteRepository`** — proposed repository contract providing `ExistsByHostname(hostname)` and `Save(draft)` against `LocalWorkspaceStore`.

### Resilience and policy behavior

- On `invalid` or `duplicate` (including a hostname matching `photography.quinton.com` or containing a protocol or path), `NewSitePage` blocks submission with `Enter a unique hostname without a protocol or path.` and preserves all entered values.
- On `submitting`, `NewSitePage` disables `Create site` to prevent duplicate creation.
- On `read-only`, `NewSitePage` displays the owner-only banner and disables all form fields, template choices, and `Create site`; `SitesController` rejects direct POST requests with `403`.
- On `error` or `offline`, entered fields remain intact and recovery actions (`Try again` or `Reconnect`) are offered.
- `[Proposed production policy]` Creating a local website draft shall append an immutable audit event to `/activity`, and starter templates shall enforce static-only HTML output with zero workspace API endpoints.

## Requirements

The feature realizes the following level-2 (L2) requirement, refining `L1-012`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-035` | `L1-012` | `/new-site` (`jFMFBFyNufCWLef96Ubzqd`) must create local-only site drafts from `Portfolio`, `Catalog`, or `Personal` templates with hostname format validation and duplicate prevention. |

## Diagrams

### System context

The workspace owner creates a local-only website draft inside Quinntyne Life OS with zero external domain registrar or hosting provider interaction.

![C4 system context for creating a local website](diagrams/c4-context.png)

### Containers

`Life OS Workspace App` previews templates locally and sends site creation commands to `Local Workspace API`, which checks uniqueness and persists the new draft in `Local Workspace Store`.

![C4 container view for creating a local website](diagrams/c4-container.png)

### Components

Inside `Local Workspace API`, `SitesController` dispatches `CreateLocalWebsiteCommand` to `CreateLocalWebsiteCommandHandler`, which validates `BareHostname`, loads starter pages from `SiteTemplateBlueprint`, and persists `WebsiteDraft`.

![C4 component view for creating a local website](diagrams/c4-component.png)

### Class structure

`CreateLocalWebsiteCommandHandler` constructs `BareHostname`, pulls starter pages from `SiteTemplateBlueprint`, checks uniqueness via `IWebsiteRepository`, and creates `WebsiteDraft` in `Draft` state.

![Class diagram for creating a local website](diagrams/class-structure.png)

### Behaviour — preview template and create local website draft

Selecting `Portfolio`, `Catalog`, or `Personal` updates the preview immediately (`view-6-*`); submitting a valid unique hostname scaffolds a local static draft and returns to `/sites` without registering a domain or publishing publicly.

![Sequence diagram for previewing a template and creating a local website](diagrams/sequence-preview-template-and-create-site.png)

### Behaviour — reject duplicate or malformed hostname and enforce read-only guard

Duplicate hostnames, protocol/path inputs, and `read-only` sessions block site creation without mutating local storage and preserve typed inputs on validation or persistence failure.

![Sequence diagram for rejecting duplicate or invalid hostnames and enforcing read-only mode](diagrams/sequence-handle-duplicate-and-invalid-hostname.png)

## Local publishing runtime (038–043)

Store template pages and revisions in SQLite. Use a sandboxed preview. Require owner checks, enforce public permission for every frame, and render escaped HTML and metadata-free JPEGs to a reproducible ZIP with fixed entry timestamps. Store the archive and draft snapshot together. Recheck permissions on download. Restore only local draft content after confirmation.
