# Validate and confine trusted folders

## Overview

Within the `security-authorization-and-privacy` subsystem (`L1-017`), Quinntyne Life OS accesses the host filesystem only through owner-approved local directory roots. Two workspace workflows accept directory paths from the owner — staging a new trusted root via `add-a-trusted-folder` on `/settings` (`Storage` tab) and updating a tracked software repository directory via `local-folder` on `/project` — while every downstream filesystem reader or exporter operates inside those validated boundaries.

Key terms used in this design follow these definitions:

- **staged folder root** — candidate directory submitted in `add-a-trusted-folder` that awaits path verification and remains inaccessible to bots, file watchers, and indexers until promoted to an active trusted root
- **denylisted system path** — filesystem root (`/` or drive root) or operating system credential directory (`~/.ssh`, `~/.aws`, `~/.gnupg`, or OS keychain paths) forbidden from workspace staging or access
- **real-path canonicalization** — operating system resolution of relative segments, directory junctions, and symbolic links to an absolute physical path prior to containment checks
- **trusted-root confinement** — security invariant verifying that a canonicalized target path resides strictly beneath an active, validated trusted folder root before opening any file handle

Staged folder registration on `/settings` (`add-a-trusted-folder` emitting `folder-staged-for-validation`) and non-destructive working-directory updates on `/project` (`local-folder` emitting `folder-updated` without moving files on disk) come from the approved design and local mock inventory. Safeguards marked `[Proposed production policy]` remain proposals for review covering real-path canonicalization, strict confinement across all workspace filesystem operations, rejection of `..` traversal segments, NUL bytes, and external symlinks with `/activity` logging, and denylist blocking of `/` and OS credential directories.

## Description

The repository currently implements `add-a-trusted-folder` and `local-folder` as static HTML mock dialogs; all path canonicalizers, denylist evaluators, confinement sandboxes, and filesystem audit hooks are proposed production types.

- **Implemented prototype baseline (`docs/mocks/`)** — `docs/mocks/pages/settings/tab-storage.html` (`Choose folder`, `No additional roots selected.`), `docs/mocks/dialogs/add-a-trusted-folder/{default,busy,invalid,failed}.html` (`Local root`, `Access is limited to confirmed folders on this device.`, `Stage folder`), `docs/mocks/notifications/settings-feedback/folder-staged-for-validation.html`, and `docs/mocks/dialogs/local-folder/{default,busy,invalid,failed}.html` (`Working directory`, `Only approved local folders can be read. Changing this path won’t move any files.`, `Save path`).
- **`TrustedFolderStageDialog` and `ProjectLocalFolderDialog` (proposed frontend modals)** — submit candidate directory strings from `/settings` and `/project`, render `invalid` summaries (`Enter a value for local root.` / `Enter a value for working directory.`) when blank or rejected by path policy, block duplicate submits during `busy`, and retain typed paths on `failed`.
- **`TrustedFolderController` and `ProjectFolderController` (proposed backend controllers)** — expose local loopback endpoints for staging trusted folders, completing root validation, and updating repository working directories.
- **`StageTrustedFolderHandler` and `TrustedRootValidator` (proposed application services)** — evaluate submitted `Local root` paths against `SensitivePathDenylist` under `[Proposed production policy]` (`L2-062` AC3), rejecting `/`, drive roots, `~/.ssh`, `~/.aws`, `~/.gnupg`, and OS keychain paths with `invalid` before staging; non-restricted paths persist as `StagedForValidation` (`folder-staged-for-validation`) with `botAccessAllowed = false` and `indexerAccessAllowed = false` (`L2-062` AC1) until asynchronous directory existence and canonical confinement checks promote the root to `ValidatedActive`.
- **`UpdateProjectWorkingDirectoryHandler` (proposed application handler)** — validates the `Working directory` submitted in `local-folder` on `/project`, confirming through `ConfinedFilesystemGateway` that the resolved real directory exists within an active `ValidatedActive` trusted root before updating repository metadata (`folder-updated`) without moving or deleting files on disk.
- **`ConfinedFilesystemGateway` and `CanonicalPathResolver` (proposed infrastructure security boundary)** — mediate every workspace filesystem operation under `[Proposed production policy]` (photo import on `/photography`, document and video reads on `/documents` and `/videos`, repository inspection on `/repositories` and `/project`, backup archives on `/settings` and `/health`, and static site exports on `/release` and `/history`); the gateway rejects NUL bytes (`\0`) and `..` traversal tokens, resolves symlinks via OS `realpath`, verifies strict prefix containment inside `ValidatedActive` roots, and logs any violation to `ActivityAuditWriter` (`/activity`) before returning an access-denied error (`L2-062` AC2).

Domain state transitions govern trusted-folder lifecycle and per-operation path confinement:

- **Trusted folder registration lifecycle (`TrustedFolderStatus`)** — begins upon submission in `add-a-trusted-folder`: blank or denylisted paths (`/`, `~/.ssh`, `~/.aws`, `~/.gnupg`, keychain directories) reject immediately to `InvalidRejected` with zero database record; eligible paths persist as `StagedForValidation` (emitting `folder-staged-for-validation`, zero bot or indexer read access); passing real-path directory verification transitions the record to `ValidatedActive` (enabling confined reads/exports), whereas failing verification transitions to `ValidationFailed`; owner removal transitions `ValidatedActive` to `Revoked`.
- **Filesystem access confinement evaluation (`PathConfinementDecision`)** — evaluates every file operation from `RawPathInput` through `LexicalGuard` (denying `\0` or `..` segments) and `RealPathResolution` (resolving symlinks and junctions) to either `ConfinedAccessGranted` (canonical target sits inside at least one `ValidatedActive` root) or `ConfinementViolationDenied` (canonical target escapes approved roots or points into a `StagedForValidation` root, aborting disk access and recording a security event in `/activity`).

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-017`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-062` | `L1-017` | Adding a local folder via `/settings` (`add-a-trusted-folder`) must stage the folder for validation (`folder-staged-for-validation`) before granting workspace read/write access, and updating a repository path via `/project` (`local-folder`) must validate the target directory before saving (`folder-updated`). **`[Proposed production policy]`** Every filesystem operation (photo import, document/video library read, repository inspection, backup export, static site export) must canonicalize paths via real-path resolution, enforce confinement strictly within validated trusted folder roots, reject `..` traversal segments, NUL bytes, and symlinks resolving outside trusted roots, and deny staging of filesystem root (`/`) or sensitive OS credential directories (`~/.ssh`, `~/.aws`, `~/.gnupg`, OS keychain paths). |

## Diagrams

### System context

The workspace owner stages trusted roots on `/settings` and updates repository paths on `/project` inside the local Life OS workspace, which confines all workspace, bot, library, photography, and static-export filesystem operations to verified directories on the host operating system filesystem.

![C4 system context for validating and confining trusted folders](diagrams/c4-context.png)

### Containers

The Workspace UI submits folder paths to the Local Host API, where application handlers and the confined filesystem gateway verify active trusted-root records in the workspace store before touching host directories and log confinement denials to the activity store.

![C4 container view for validating and confining trusted folders](diagrams/c4-container.png)

### Components

`StageTrustedFolderHandler` and `UpdateProjectWorkingDirectoryHandler` validate paths through `SensitivePathDenylist` and `TrustedRootValidator`, while `ConfinedFilesystemGateway` and `CanonicalPathResolver` enforce real-path containment for every workspace file consumer and report violations to `ActivityAuditWriter`.

![C4 component view for validating and confining trusted folders](diagrams/c4-component.png)

### Class structure

`TrustedFolderRoot` models the `StagedForValidation` to `ValidatedActive` lifecycle, while `SensitivePathDenylist`, `CanonicalPathResolver`, and `ConfinedFilesystemGateway` enforce real-path confinement across workspace services.

![Class diagram for validating and confining trusted folders](diagrams/class-structure.png)

### Behaviour — stage a trusted folder, block denylisted roots, and validate `/project` paths

Submitting `/` or `~/.ssh` in `add-a-trusted-folder` fails denylist validation (`invalid`) without staging; submitting a non-restricted path creates a `StagedForValidation` record (`folder-staged-for-validation`) that blocks bot and indexer reads until `TrustedRootValidator` activates the root, after which `local-folder` on `/project` validates confined working directories (`folder-updated`) without moving files (`L2-062` AC1, AC3).

![Sequence diagram for staging trusted folders, blocking sensitive roots, and validating project paths](diagrams/sequence-stage-and-validate-trusted-folder.png)

### Behaviour — enforce real-path confinement and block traversal or symlink escapes

When any workspace service (photo import, document read, repository inspection, backup, or static export) requests a file path under `[Proposed production policy]`, `ConfinedFilesystemGateway` rejects `..` segments, NUL bytes, `StagedForValidation` roots, and symlinks resolving outside `ValidatedActive` roots, logging an auditable denial in `/activity` before returning an error (`L2-062` AC1, AC2).

![Sequence diagram for enforcing real-path confinement and rejecting symlink or traversal escapes](diagrams/sequence-confine-filesystem-access.png)

## Staging and validation (066)

Canonicalize an existing absolute directory, reject sensitive paths, stage it in SQLite, then require explicit validation. Resolve both lexical and canonical names against the same approved root before access. Record denied access in activity without including user-supplied paths.
