# Configure workspace settings

## Overview

Quinntyne Life OS is a local-first workspace for managing personal schedules, software projects, AI bots, and a photography studio on a single owner device. Within the `settings-and-preferences` subsystem (`L1-016`), the `/settings` route (`nA8F5SxWWXG7JkRbdYbE1j`) centralizes device preferences, safety invariants, external execution providers, messaging sidecars, and filesystem roots alongside a paired navigation link to `/health` and operational links to `/review`.

Key terms used in this design follow these definitions:

- **workspace preference** — owner-configurable UI or operational toggle governing week start day, local notification visibility, dashboard restoration, or light and dark theme appearance
- **policy invariant** — non-bypassable safety rule that enforces owner approval before external actions and excludes private records from model prompts
- **trusted folder stage** — pending registration record for a local directory submitted from `/settings` that grants zero bot or indexer access until path validation completes
- **secure credential store** — operating system secret vault that holds provider and channel credentials outside plaintext workspace configuration files

The approved Magic Patterns screen (`kXZogrSDS6AkdxRvcYGnM4` / `nA8F5SxWWXG7JkRbdYbE1j`) and local HTML mock inventory define the five configuration tabs, theme toggle, trusted-folder staging dialog, and resilience states. Safeguards marked `[Proposed production policy]` remain proposals for review covering pre-persistence input validation, exclusive operating system credential vault storage for `Providers` and `Channels`, and workspace preference backup and restore.

## Description

The repository currently implements this slice only as static HTML prototype screens and lightweight review scripts; no production frontend or backend application code exists yet.

- **Implemented prototype baseline (`docs/mocks/`)** — `docs/mocks/pages/settings/*.html` (`13` page states mapped in `docs/mocks/manifest.json`, with `empty` marked not applicable because configuration forms always render their controls), `docs/mocks/dialogs/add-a-trusted-folder/*.html` (`default`, `busy`, `invalid`, `failed`), `docs/mocks/notifications/settings-feedback/*.html` (`folder-staged-for-validation`, `info`, `success`, `warning`, `danger`, `with-action`, `stacked`, `persistent`), and `docs/mocks/assets/mock.js` (handling light and dark theme switching via `?theme=light|dark`, `[data-theme-toggle]`, and the `T` shortcut outside editable fields).
- **`SettingsPageComponent` (proposed frontend page)** — renders `/settings` with the `Settings | Health` navigation bar, the five section tabs (`Workspace`, `Policy`, `Providers`, `Channels`, `Storage`), and the `Local operation` aside linking to `Service health` (`/health`), `Review decisions` (`/review`), and `Backups and trusted roots` (`tab-storage`).
- **`ThemePreferenceController` (proposed frontend controller)** — switches `light` and `dark` theme tokens across workspace screens when the owner activates the theme button or presses `T` outside text inputs, and synchronizes persisted theme preference updates through `SettingsApiClient`.
- **`TrustedFolderDialogComponent` (proposed frontend modal)** — implements the `add-a-trusted-folder` modal opened by `Choose folder` on the `Storage` tab, capturing `Local root`, locking duplicate submits during `busy` (`Stage folder …`), binding `aria-invalid="true"` and `aria-describedby` on `invalid` (`Enter a value for local root.`), and preserving user input with `Try again` on `failed`.
- **`SettingsApiClient` (proposed frontend HTTP/IPC client)** — issues typed local loopback requests for preference reads, preference mutations, credential updates, trusted-folder staging, and preference archive export or import.
- **`SettingsController` (proposed backend endpoint controller)** — exposes `/api/settings`, `/api/settings/credentials`, `/api/settings/trusted-folders`, and `/api/settings/backups` on the local workspace host, verifying owner write authorization before dispatching commands.
- **`UpdateWorkspaceSettingsCommandHandler` (proposed application handler)** — validates incoming `Workspace`, `Policy`, and `Storage` toggles under `[Proposed production policy]`, rejects attempts to disable locked policy invariants (`Require approval before external actions` and `Keep private records out of prompts`), and commits valid changes to `WorkspaceSettingsAggregate`.
- **`UpdateConnectionCredentialCommandHandler` (proposed application handler)** — enforces `[Proposed production policy]` for `Providers` (`Enable local Tutti worker`, `Allow external model requests`) and `Channels` (`Connect email for drafts`, `Enable WhatsApp sidecar`) by writing secrets exclusively through `OsCredentialVaultAdapter` and storing only opaque key references in workspace metadata.
- **`StageTrustedFolderCommandHandler` (proposed application handler)** — validates that `Local root` is nonblank, creates a `StagedTrustedFolder` record in `PendingValidation` state without activating filesystem watchers or bot read grants, and returns the `folder-staged-for-validation` feedback event.
- **`PreferenceBackupService` (proposed application service)** — implements `[Proposed production policy]` backup and restore of non-secret workspace preferences as schema-validated archive manifests while excluding credential material held in the operating system vault.
- **`WorkspaceSettingsAggregate` and `SettingsSectionTab` (proposed domain model)** — owns preference fields (`mondayWeekStart`, `showLocalNotifications`, `restoreLastDashboard`, `theme`), policy flags (`requireApprovalBeforeExternalActions = true`, `allowSelectedFilesAsContext`, `keepPrivateRecordsOutOfPrompts = true`), provider/channel toggles, and storage toggles (`enableScheduledBackups`, `watchApprovedRoots`).
- **`SqliteSettingsRepository` and `OsCredentialVaultAdapter` (proposed infrastructure adapters)** — persist validated non-secret settings to the local workspace database and store secret material in the operating system keychain.

Domain state transitions govern view readiness, preference persistence, and folder staging:

- **View and permission state machine (`SettingsViewState`)** — transitions from `Loading` to `Ready` (`default` and `tab-workspace`..`tab-storage`), `PartialDegraded` (`partial`, where the `Local operation` panel renders `Local operation unavailable · The local worker missed this update.` with `Retry` while all five configuration tabs remain operable), `OfflineReadOnly` (`offline`, showing `Offline · Saved copy`, disabling checkboxes, and exposing `Reconnect`), `OwnerReadOnly` (`read-only`, showing `Only the workspace owner can change these records.` with `Check access` and disabling all toggles and folder staging), `Forbidden` (`forbidden`, hiding settings panels behind `Access required` with `View settings`), or `Error` (`error`, confirming saved work remains on the device with `Try again`).
- **Preference and credential mutation lifecycle (`SettingsMutationState`)** — moves from `Clean` to `Validating` on change submission; invalid values transition to `Invalid` with zero persistence (`L2-057` AC4), unreachable local service transitions to `SyncFailed` (`danger` toast `Settings could not sync. The local copy is safe.` with `Retry`), and valid inputs transition to `Persisted` (`Preference updated` with `Undo` or `View`).
- **Trusted-folder staging lifecycle (`TrustedFolderLifecycle`)** — moves from `Unregistered` to `Submitting` (`busy`) when `Stage folder` is activated; blank `Local root` transitions to `Invalid` (`Enter a value for local root.`, `L2-057` AC2), service disconnection transitions to `FailedRetryable` while preserving the typed path (`Pictures/Portfolio`), and valid submission transitions to `StagedForValidation` emitting `folder-staged-for-validation` while withholding read and write permissions until separate path verification succeeds.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-016`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-057` | `L1-016` | `/settings` (`nA8F5SxWWXG7JkRbdYbE1j`) must manage workspace configuration across 5 tabs (`Workspace`, `Policy`, `Providers`, `Channels`, `Storage`), theme preferences, safety policies, and staged validation of trusted local folders. |

## Diagrams

### System context

The workspace owner configures preferences, safety policies, connection toggles, and staged folder roots in the local Life OS workspace, which delegates secret storage to the operating system credential vault and reads local filesystem metadata during folder staging and preference backup.

![C4 system context for configuring workspace settings](diagrams/c4-context.png)

### Containers

The browser-rendered Life OS Workspace App communicates over loopback with the Local Host API, which persists non-secret preferences in the local workspace store, stores provider and channel secrets in the OS credential vault under `[Proposed production policy]`, and writes preference backup archives to approved local storage.

![C4 container view for configuring workspace settings](diagrams/c4-container.png)

### Components

Inside the Local Host API and application layer, `SettingsController` authorizes owner mutations and dispatches commands to handlers for preference updates, OS credential storage, preference backup and restore, and trusted-folder staging.

![C4 component view for configuring workspace settings](diagrams/c4-component.png)

### Class structure

`WorkspaceSettingsAggregate` encapsulates the five configuration sections and locked policy invariants, while command handlers coordinate `SqliteSettingsRepository`, `OsCredentialVaultAdapter`, and `PreferenceBackupService` across proposed production types.

![Class diagram for configuring workspace settings](diagrams/class-structure.png)

### Behaviour — update workspace preferences, credentials, and backups

When the workspace owner updates section toggles or provider and channel credentials on `/settings`, `SettingsController` enforces write permission (`read-only` callers receive HTTP `403`), validates inputs prior to persistence under `[Proposed production policy]`, routes secrets exclusively to `OsCredentialVaultAdapter`, and supports preference backup and restore (`L2-057` AC1, AC3, AC4).

![Sequence diagram for updating workspace settings, credentials, and backups](diagrams/sequence-update-settings-and-credentials.png)

### Behaviour — stage a trusted folder and handle degraded settings states

On the `Storage` tab, submitting `add-a-trusted-folder` rejects blank `Local root` values with `Enter a value for local root.`, preserves typed input on `failed` service disconnection, stages valid roots as `StagedForValidation` emitting `folder-staged-for-validation` without immediate access, and keeps configuration tabs interactive when local worker status enters `partial` state (`L2-057` AC2, AC3).

![Sequence diagram for staging a trusted folder and handling degraded states](diagrams/sequence-stage-trusted-folder-and-degraded-states.png)

## Local preferences (061)

Store workspace preferences in SQLite. Use operating system keyring entries per workspace for provider and channel secrets. Only return configured status. Keep mandatory approval and private-record restrictions in effect regardless of preferences.
