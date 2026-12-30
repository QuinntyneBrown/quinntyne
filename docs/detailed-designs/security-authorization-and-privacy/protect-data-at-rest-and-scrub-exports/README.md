# Protect data at rest and scrub exports

## Overview

Within the `security-authorization-and-privacy` subsystem (`L1-017`), Quinntyne Life OS safeguards private records, provider secrets, original photographic masters, static website bundles, and historical audit events stored on the owner's workstation. Non-destructive editing on `/photograph` preserves original camera masters untouched while `[Proposed production policy]` adds cryptographic protection at rest, operating system secret isolation, export metadata scrubbing, and tamper-evident audit chaining with zero external telemetry.

Key terms used in this design follow these definitions:

- **immutable photographic master** — original imported image file (such as `QB_4201.ARW`) stored read-only with a verified `SHA-256` digest that edits, previews, and exports never overwrite
- **database encryption at rest** — transparent `AES-256-GCM` or SQLCipher AES-256 encryption of local workspace tables holding personal records, client billing ledgers, and bot conversations using master keys stored in the operating system keychain
- **EXIF and metadata scrubbing** — build-time stripping of GPS coordinates, private EXIF/IPTC camera metadata, unpublished drafts, client outbox drafts, and internal workspace notes from public static bundles
- **hash-chained audit ledger** — append-only `/activity` table in which each event stores a `SHA-256` digest over the preceding entry hash and canonical event payload so retroactive tampering is detectable

Non-destructive master protection on `/photograph` (`Original | Protected`, `The original stays untouched.`, `Keep copy` saving a separate derivative copy) and `/release` private-data exclusion summaries (`Excluded · Chat, private notes, source files, GPS, customer information and the local API.`) come from the approved design and local mock baseline. The four production data-protection controls — `AES-256-GCM` / SQLCipher encryption at rest, OS keychain secret storage without plaintext fallback, `SHA-256`-verified read-only masters plus automated EXIF/GPS scrubbing, and `SHA-256` hash-chained `/activity` records with zero third-party telemetry — carry `[Proposed production policy]` status for review.

## Description

The repository currently illustrates protected originals, masked settings notices, release exclusions, and read-only activity inspection through static HTML mocks; all cryptographic storage engines, keychain adapters, master checksum sealers, EXIF scrubbers, and hash-chain verifiers are proposed production types.

- **Implemented prototype baseline (`docs/mocks/`)** — `docs/mocks/pages/photograph/*.html` (`QB_4201.ARW`, `Original | Protected`, `The original stays untouched.`, notification `saved-an-edited-copy-for-review`), `docs/mocks/pages/settings/{tab-providers,tab-channels}.html` (`Credentials belong in the operating system’s secure store.`), `docs/mocks/pages/release/default.html` (`Excluded · Chat, private notes, source files, GPS, customer information and the local API.`), and `docs/mocks/pages/activity/default.html` with read-only `event-details` dialog.
- **`PhotographReviewPageComponent` and `ActivityLogPageComponent` (proposed frontend views)** — display `Original` / `Compare` / `Edited copy` views on `/photograph` without mutating the master asset, mask configured provider and channel secret indicators on `/settings`, and expose read-only `/activity` event details and chain integrity status.
- **`EncryptedWorkspaceStore` and `OsKeychainMasterKeyProvider` (proposed infrastructure persistence layer)** — implement `[Proposed production policy]` encryption at rest by retrieving or provisioning a `256-bit` master key in the operating system keychain and opening the local workspace database (`life_records`, `clients`, `estimates`, `chat_messages`, `bot_memories`) under `AES-256-GCM` / SQLCipher AES-256 (`L2-063` control 1).
- **`SecretVaultService` and `RedactingConfigSerializer` (proposed secret-protection components)** — enforce `[Proposed production policy]` (`L2-063` AC3) by writing `/settings` (`Providers`, `Channels`) credentials solely to OS secure secret storage, returning masked display descriptors (such as `Configured in OS vault`) to UI queries, and ensuring workspace JSON config files, preference backups, and diagnostic logs contain zero plaintext secret occurrences.
- **`ImmutableMasterVault` (proposed photography domain/infrastructure service)** — enforces `[Proposed production policy]` (`L2-063` AC1) by marking imported master files (`QB_4201.ARW`) read-only on disk, recording their baseline `SHA-256` digest on import, writing `Keep copy` edits (`saved-an-edited-copy-for-review`) to separate derivative files, and re-verifying the master `SHA-256` digest before and after edits and exports.
- **`StaticExportSanitizer` and `ExifMetadataScrubber` (proposed release pipeline components)** — enforce `[Proposed production policy]` (`L2-063` AC2) during `/release` builds and `/history` static folder exports by excluding unpublished drafts, client outbox records, chat logs, and internal workspace notes, and decoding/re-encoding or stripping image containers to remove GPS, private EXIF, and IPTC metadata tags unless explicitly allowlisted.
- **`HashChainedActivityLedger` and `TelemetryEgressBlocker` (proposed audit and privacy components)** — enforce `[Proposed production policy]` (`L2-063` AC4) by persisting every state-changing workspace, bot, approval, rights, and release event in `/activity` with `entryHash = SHA-256(previousHash || canonicalEventJson)`, exposing `VerifyChainIntegrity()` to detect any modified or deleted historical row, and shipping zero third-party analytics or telemetry clients.

Domain state transitions govern master file integrity, export sanitization, and audit hash-chain verification:

- **Photographic master integrity lifecycle (`MasterIntegrityState`)** — moves from `Importing` to `SealedImmutable` (file permissions set read-only and baseline `SHA-256` persisted); non-destructive editing creates a sibling `DerivativeCopySaved` record and re-checks the master digest (`VerifiedIntact` when byte-for-byte identical, or `IntegrityMismatchAlert` aborting export if disk corruption occurs).
- **Static release sanitization lifecycle (`ReleaseSanitizationState`)** — moves a candidate `/release` or `/history` bundle from `StagedRawAssets` through `PrivateRecordsExcluded` (omitting workspace notes, unpublished drafts, and outbox messages) and `ExifGpsScrubbed` (stripping GPS/EXIF/IPTC headers) to `VerifiedSanitizedBundle` (or `SanitizationBlocked` if any private tag or note remains).
- **Audit ledger integrity lifecycle (`AuditChainState`)** — initializes with a deterministic `GenesisAnchor`, appends each state-changing event as `ChainedEntry(seq, prevHash, entryHash)` without update or delete endpoints, and transitions during integrity audits to `ChainValid` (all recomputed `SHA-256` links match) or `TamperFlagged` (identifying the exact sequence number where a row was altered or removed).

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-017`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-063` | `L1-017` | Original photographic masters (`/photograph`) must remain non-destructive and protected whenever edits or exports are generated. **`[Proposed production policy]`** Production deployments must enforce four additional data-protection controls: 1. **Encryption at rest:** Local workspace databases containing personal/health/finance records (`/life-records`), client/billing ledgers (`/clients`, `/estimates`), and private chats/memories must be encrypted at rest using `AES-256-GCM` (or SQLCipher AES-256) with master keys held in the OS secure keychain. 2. **Secret storage:** Provider and channel credentials configured in `/settings` (`Providers`, `Channels`) must be stored exclusively in OS secure secret storage (never plaintext JSON/env files), masked in UI readouts, and excluded from exports and logs. 3. **Immutable masters & EXIF scrubbing:** Original photo files must be stored read-only with `SHA-256` checksums verified on import and export; `/release` static builds and `/history` exports must strip GPS/EXIF/IPTC private metadata and omit unpublished drafts, client outbox messages, and internal notes unless explicitly allowlisted. 4. **Tamper-evident audit log & zero third-party telemetry:** `/activity` must persist every state-changing workspace, bot, approval, rights, and release event in an append-only `SHA-256` hash-chained ledger; zero personal data or usage analytics shall be transmitted to external telemetry endpoints. |

## Diagrams

### System context

The workspace owner manages private records, credentials, photographic masters, static builds, and audit history inside the local Life OS workspace, relying on the operating system secure keychain and local filesystem with zero connection to external telemetry services.

![C4 system context for protecting data at rest and scrubbing exports](diagrams/c4-context.png)

### Containers

The Local Host API encrypts workspace tables via SQLCipher/`AES-256-GCM` backed by keys in the OS secure keychain, stores provider/channel secrets exclusively in the OS vault, seals read-only photographic masters on disk, writes EXIF-scrubbed static bundles locally, and appends `SHA-256`-chained audit entries.

![C4 container view for protecting data at rest and scrubbing exports](diagrams/c4-container.png)

### Components

`SecretVaultService`, `EncryptedWorkspaceStore`, `ImmutableMasterVault`, `StaticExportSanitizer`, `ExifMetadataScrubber`, and `HashChainedActivityLedger` enforce the four `[Proposed production policy]` data-protection controls across workspace mutations and local builds.

![C4 component view for protecting data at rest and scrubbing exports](diagrams/c4-component.png)

### Class structure

`MasterPhotoRecord`, `ImmutableMasterVault`, `ExifMetadataScrubber`, `StaticExportSanitizer`, `SecretVaultService`, `EncryptedWorkspaceStore`, and `ChainedActivityEntry` define the typed structure for master integrity, export scrubbing, encryption at rest, and tamper-evident auditing.

![Class diagram for protecting data at rest and scrubbing exports](diagrams/class-structure.png)

### Behaviour — preserve immutable `SHA-256` photographic masters and scrub EXIF/private notes on export

Importing `QB_4201.ARW` seals the master read-only with its `SHA-256` digest, saving an edited copy on `/photograph` writes a separate derivative while re-verifying the master `SHA-256` byte-for-byte, and `/release` or `/history` export strips GPS/EXIF/IPTC metadata and omits workspace notes, drafts, and outbox items (`L2-063` AC1, AC2).

![Sequence diagram for immutable SHA-256 masters and EXIF-scrubbed static exports](diagrams/sequence-immutable-masters-and-exif-scrubbed-export.png)

### Behaviour — encrypt records at rest, isolate keychain secrets, and verify the `SHA-256` audit hash chain

Saving credentials on `/settings` writes secrets solely to the OS secure store (leaving zero plaintext in config, backups, or logs), workspace mutations persist through `AES-256-GCM`/SQLCipher using an OS keychain master key and append a `SHA-256`-chained `/activity` record with zero telemetry egress, and integrity verification flags any tampered historical row (`L2-063` AC3, AC4).

![Sequence diagram for encrypted storage, OS secret isolation, and SHA-256 audit chain verification](diagrams/sequence-encrypted-storage-keychain-and-hash-chain-audit.png)


## Local implementation

Protect selected fields with a DPAPI-wrapped key and store credentials separately in the OS keyring. Keep masters immutable and produce metadata-free derivatives. See [verification results](../../../verification.md).
