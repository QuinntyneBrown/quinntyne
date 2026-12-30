# Protect data and restore backups

## Overview

Quinntyne Life OS stores personal, studio, payment, rights, and workspace configuration records locally on the owner's machine while producing local static website releases (`/release`, `/history`) and private client proof packages (`/delivery`).

Key terms used in this slice:

- **crash-safe persistence** — storage durability discipline (`RPO = 0`) flushing committed writes synchronously to stable storage before acknowledging success so immediate process termination (`SIGKILL`) loses zero committed records
- **atomic staging** — filesystem release pattern writing all build or delivery files into an isolated staging directory, verifying a `SHA-256` manifest, and swapping the directory into place atomically so interrupted builds leave prior releases intact
- **verifiable backup and restore** — encrypted local archive workflow (`RTO <= 5 min`) guarded by `SHA-256` manifest verification before live workspace data is modified

This feature sits in the performance, reliability, and observability subsystem (`L1-019`) and fulfills `L2-072`. The entirety of `L2-072` is a **`[Proposed production policy]`** for review extending the local prototype's `/health` `Recovery` guidance, `/settings` `Storage` tab, `/release` and `/history` local build views, `/delivery` package view, and `/work-queue` job list with measurable durability, crash reconciliation, and backup integrity guarantees.

Exported static site builds produced by `/release` and `/history` are self-contained local static folders containing zero workspace backend dependency when later hosted publicly.

## Description

This vertical slice spans transactional storage durability, atomic filesystem staging for builds and deliveries, startup crash reconciliation, and encrypted backup and restore workflows.

**Implemented prototype artifacts**

- **`docs/mocks/pages/health/default.html`** — static `/health` mock rendering the `Recovery` panel (`Test a backup in a separate folder before replacing local data.`), `Backup settings` link to `/settings`, and `Inspect jobs` link to `/work-queue`.
- **`docs/mocks/pages/settings/tab-storage.html`** — static `/settings` `Storage` tab exposing `Enable scheduled backups`, `Watch approved roots`, `Choose folder`, and `Backups and trusted roots`.
- **`docs/mocks/pages/release/default.html`, `docs/mocks/pages/history/default.html`, and `docs/mocks/pages/delivery/ready.html`** — static mocks representing local-only website release builds (`photography.quinton.com`), release build history, and private client proof packages.
- **`docs/mocks/pages/work-queue/default.html` and `docs/mocks/pages/activity/long.html`** — static mocks illustrating local worker runs and the chronological `/activity` action log.

**Proposed production types and components**

- **`BackupSettingsView` and `BackupApiClient`** — `[Proposed production policy]` frontend controls hosted under `/settings` (`Storage`) and reached from `/health` (`Backup settings`) to create encrypted backup archives, select a backup archive for restoration, and display checksum verification or completion status.
- **`BackupController`, `CreateBackupCommandHandler`, and `RestoreBackupCommandHandler`** — `[Proposed production policy]` loopback API controller and command handlers coordinating encrypted archive creation and checksum-gated restoration (`<= 5 min` for `<= 1 GB` workspace metadata).
- **`DurableWorkspaceStore`** — `[Proposed production policy]` transactional persistence engine configured with write-ahead logging (WAL) and `PRAGMA synchronous = FULL` (or atomic temp-file write + `fsync` + POSIX rename for file-backed artifacts; concrete embedded database binding `<TO SUPPLY>`). Every committed record (tasks, approvals, `/estimates` payments, `/rights` permissions, `/settings` preferences) flushes to durable storage before returning success (`RPO = 0`).
- **`AtomicStagingManager` and `StagingState`** — `[Proposed production policy]` filesystem staging service shared by `/release` static builds, `/delivery` proof packages, and `/history` static exports. State transitions follow `Prepared -> Writing -> Verifying -> Swapped` (atomically replacing the target symlink or directory only after `SHA-256` verification) or `Prepared | Writing | Verifying -> Orphaned -> CleanedUp` on startup after a mid-build crash, leaving prior releases such as `r001` byte-for-byte intact.
- **`StartupRecoveryCoordinator`** — `[Proposed production policy]` boot-time recovery routine running before the loopback API accepts traffic. It sweeps orphaned staging directories, scans `/work-queue` for any `BackgroundJob` left in `JobStatus.Running` after an ungraceful shutdown, reconciles each interrupted job to `JobStatus.Failed` (with retry action) or resumable `JobStatus.Queued`, and appends an audit entry to `/activity`.
- **`EncryptedBackupArchive`, `BackupManifest`, `ArchiveIntegrityVerifier`, and `RestoreOutcome`** — `[Proposed production policy]` backup domain models and verifier. `EncryptedBackupArchive` encrypts workspace metadata archives using keys held in the OS secure keychain (`<TO SUPPLY>` cipher envelope parameters) and signs/lists every member's `SHA-256` digest in `BackupManifest`. `ArchiveIntegrityVerifier` validates every checksum in an isolated restore staging area before touching live data; any modified byte yields `RestoreOutcome.AbortedChecksumMismatch` and leaves live workspace state untouched.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-072` | `L1-019` | **`[Proposed production policy]`** The system must protect local workspace integrity against process crashes, disk interruptions, failed builds, and corrupted backups with measurable durability and recovery guarantees: - **Crash-safe persistence (`RPO = 0`):** All committed workspace writes (records, tasks, approvals, payments, rights, settings) must use transactional WAL journaling with `FULL` synchronous flush or atomic temp-file write + `fsync` + rename so committed data survives unexpected process termination. - **Atomic staging for builds & deliveries:** `/release` static builds, `/delivery` proof packages, and `/history` static exports must write to an isolated staging directory and atomically swap into the target folder only after completion and checksum verification; interrupted builds must leave previous builds intact and clean up orphaned staging folders on startup. - **Interrupted job recovery:** On startup after an unexpected crash, any `/work-queue` job left in `running` state must be automatically reconciled to `failed` (with retry action) or resumable `queued` state and recorded in `/activity`. - **Verifiable backup and restore (`RTO <= 5 min`):** Backup workflows linked from `/health` (`Backup settings`) and `/settings` (`Storage`) must generate encrypted, `SHA-256`-manifested local backup archives; restore must validate archive checksums before touching live data, reject tampered/corrupted archives without modifying live state, and complete restoration of a `<= 1 GB` workspace metadata archive within `<= 5 min`. |

## Diagrams

### System context

The workspace owner commits local workspace data, executes local static builds and client deliveries, and runs encrypted backup and restore workflows inside Quinntyne Life OS, backed solely by local durable storage and the OS secure keychain.

![C4 system context for protecting data and restoring backups](diagrams/c4-context.png)

### Containers

Inside the local loopback host, the workspace SPA invokes the local workspace API and startup recovery runtime, which write synchronously to the WAL database, atomically swap staged build/delivery directories, and store encrypted `SHA-256`-manifested backup archives in local storage.

![C4 container view for protecting data and restoring backups](diagrams/c4-container.png)

### Components

`DurableWorkspaceStore`, `AtomicStagingManager`, `StartupRecoveryCoordinator`, `CreateBackupCommandHandler`, `RestoreBackupCommandHandler`, and `ArchiveIntegrityVerifier` enforce `RPO = 0`, atomic swaps, crash reconciliation, and checksum-verified restoration.

![C4 component view for protecting data and restoring backups](diagrams/c4-component.png)

### Class structure

`AtomicStagingManager` manages `StagingDirectory` lifecycle states (`StagingState`), `StartupRecoveryCoordinator` reconciles interrupted `BackgroundJob` entries and writes `ActivityAuditEntry` records, and `RestoreBackupCommandHandler` relies on `ArchiveIntegrityVerifier` to check `BackupManifest` digests before mutating `DurableWorkspaceStore`.

![Class diagram for protecting data and restoring backups](diagrams/class-structure.png)

### Behaviour — crash-safe persistence and startup recovery after SIGKILL

A committed write such as a payment in `/estimates` or permission in `/rights` flushes synchronously through WAL `FULL` sync (`RPO = 0`) before returning success; following an immediate `SIGKILL`, `StartupRecoveryCoordinator` replays the WAL, reconciles any interrupted `running` `/work-queue` job to `failed` or `queued` with an `/activity` entry, and removes orphaned staging directories (`L2-072`).

![Sequence diagram for crash-safe persistence and startup recovery](diagrams/sequence-crash-safe-commit-and-startup-recovery.png)

### Behaviour — atomic release and delivery staging with crash protection

`/release` static builds, `/delivery` proof packages, and `/history` exports write into an isolated staging directory, verify `SHA-256` checksums, and swap atomically into the target folder; if a crash occurs midway while prior release `r001` exists, `r001` remains byte-for-byte intact and startup cleanup deletes the partial staging folder (`L2-072`).

![Sequence diagram for atomic release and delivery staging](diagrams/sequence-atomic-release-and-delivery-staging.png)

### Behaviour — encrypted backup creation and checksum-verified restore

From `Backup settings` (`/health` -> `/settings` `Storage`), creating a backup produces an encrypted `SHA-256`-manifested local archive, and restoring a valid `<= 1 GB` archive completes within `<= 5 min` (`RTO <= 5 min`); if even one byte is modified, `ArchiveIntegrityVerifier` detects the checksum mismatch and aborts without modifying live data (`L2-072`).

![Sequence diagram for encrypted backup creation and verified restore](diagrams/sequence-encrypted-backup-and-verified-restore.png)

## Recovery (076)

Create a consistent SQLite snapshot in the local workspace directory. Encrypt with a fresh AES-GCM key wrapped by Windows DPAPI and verify the SHA-256 digest before attaching the snapshot. Restore application tables inside one transaction while preserving audit evidence. Discard credentials from backup scope. Reconcile running jobs on startup.


## Local implementation

Use synchronous FULL journaling in WAL mode, transactional output records with verified digests and encrypted chunked snapshots. Reconcile interrupted jobs at startup. See [verification results](../../../verification.md).
