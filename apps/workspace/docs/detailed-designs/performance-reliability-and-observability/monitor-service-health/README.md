# Monitor service health

## Overview

Quinntyne Life OS operates as a local-first workspace on the owner's device without requiring an external account. This slice monitors local runtime readiness on `/health` (`hs3FSDjEt6VrGSK8NzM8Uz`) and governs privacy-preserving local diagnostic logging.

Key terms used in this slice:

- **service health panel** — workspace screen at `/health` (`hs3FSDjEt6VrGSK8NzM8Uz`) reporting local runtime readiness and recovery navigation
- **subsystem probe** — bounded local health check querying one workspace dependency and returning a timestamped readiness status
- **structured local logging** — diagnostic JSON-line recording written exclusively to local storage after redacting sensitive fields

The `/health` route pairs with `/settings` through the shared `Settings | Health` navigation bar and sits inside the performance, reliability, and observability subsystem (`L1-019`). In the approved mock baseline (`L2-068`), `/health` displays five local service rows (`Private host`, `Local database`, `Tutti worker`, `Static renderer`, `Mail channel`), supports manual status refresh emitting `service-status-refreshed`, and displays a `Recovery` panel linking to `Backup settings` (`/settings`), `Inspect jobs` (`/work-queue`), and `/sites`.

The proposed production policy in `L2-073` extends `/health` with measurable observability targets for review: a `<= 2 s` manual refresh budget across core subsystem checks, bounded rotating local JSON logs capped at `<= 50 MB` (`<= 10 MB` per file across `5` retained files), mandatory redaction of secrets and private payloads before disk write, and zero external telemetry transmission.

## Description

This vertical slice spans the `/health` interface, the local health endpoint, subsystem probes, and the local structured log pipeline.

**Implemented prototype artifacts**

- **`docs/mocks/pages/health/{default,loading,empty,error,offline,forbidden,edge,partial}.html`** — static HTML mock states covering `Std8` for screen `hs3FSDjEt6VrGSK8NzM8Uz`. The `default` state renders the five service rows (`Private host` as `Loopback only · Ready`, `Local database` as `Workspace store · Ready`, `Tutti worker` as `Configure an execution profile · Disconnected`, `Static renderer` as `Runs on demand · Idle`, and `Mail channel` as `External sending disabled · Off`) alongside the `Recovery` panel (`Test a backup in a separate folder before replacing local data.`, `Backup settings`, and `Inspect jobs`).
- **`docs/mocks/notifications/health-feedback/service-status-refreshed.html`** — static notification mock (`role="status"`, `aria-live="polite"`) confirming `Service status refreshed` with `Open Health` and `Dismiss` links.
- **`docs/mocks/assets/mock.js`** — client-side review runtime implementing theme toggling (`T` key and `[data-theme-toggle]`), `Ctrl/Cmd+K` search launch, mobile navigation drawer toggling, and notification dismissal (`[data-dismiss]`).

**Proposed production types and components**

- **`HealthPageView`** — frontend route component for `/health` paired with `/settings` via `Settings | Health` tabs. It renders the service rows, last-checked timestamps, `Recovery` panel, `Refresh` button, and all eight `Std8` page states (`default`, `loading`, `empty`, `error`, `offline`, `forbidden`, `edge`, `partial`).
- **`HealthApiClient`** — typed local HTTP/IPC client calling `GET /api/health` and `POST /api/health/refresh` on loopback (`127.0.0.1` / `::1`) with a `2 s` refresh deadline.
- **`HealthController`** — loopback API controller exposing `GET /api/health` and `POST /api/health/refresh`, enforcing owner access policy before dispatching commands.
- **`RefreshServiceHealthCommand` and `RefreshServiceHealthHandler`** — application command and handler executing all registered probes concurrently within the `<= 2 s` `[Proposed production policy]` SLA, assembling a `ServiceHealthSnapshot`, and recording the outcome through `StructuredLogWriter`.
- **`SubsystemHealthRegistry` and `ISubsystemProbe`** — registry and probe interface implemented by `PrivateHostProbe`, `LocalDatabaseProbe`, `TrustedFoldersProbe`, `WorkQueueProbe`, `BotProvidersProbe`, `StaticRendererProbe`, `MailChannelProbe`, and `BackupFreshnessProbe`.
- **`ServiceHealthSnapshot`, `SubsystemCheckResult`, `HealthStatus`, and `ServiceReadinessTag`** — domain read models and state enumerations. `HealthStatus` holds `Healthy`, `Degraded`, and `Unavailable` (`[Proposed production policy]`); `ServiceReadinessTag` maps UI badges (`Ready`, `Disconnected`, `Idle`, `Off`).
- **`HealthPageState`** — UI state enumeration (`Loading`, `Default`, `Partial`, `Empty`, `Error`, `Offline`, `Forbidden`, `Edge`) governing transitions: `Loading` transitions to `Default` when all sections load, `Partial` when service rows succeed and the `Recovery` panel fails (`Recovery unavailable` with `Retry`), `Empty` when no services are connected (`No services connected` with `Open Settings` routing to `/settings`), `Error` when the local service fails to respond (`Try again`), `Offline` when cached status is displayed (`Offline · Saved copy` with `Reconnect`), and `Forbidden` when caller authorization fails (`Access required` with `View settings`).
- **`StructuredLogWriter`, `RedactionFilter`, `LogRotationPolicy`, and `LogEntry`** — `[Proposed production policy]` local-only observability components. `RedactionFilter` scrubs API keys, bearer tokens, passwords, client emails, health and finance payloads, and personal note bodies before serialization. `StructuredLogWriter` appends valid JSON lines (`timestamp`, `level`, `subsystem`, `correlation_id`, `event`, `duration_ms`, `outcome`) to a local log directory (`<TO SUPPLY>`), rotates files at `10 MB`, retains at most `5` files (`<= 50 MB` total), and opens zero outbound network sockets.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-068` | `L1-019` | `/health` (`hs3FSDjEt6VrGSK8NzM8Uz`) is paired with `/settings` via the shared `Settings \| Health` navigation bar and must display local service readiness (`Private host`, `Local database`, `Tutti worker`, `Static renderer`, `Mail channel`), manual status refresh, and backup recovery links. |
| `L2-073` | `L1-019` | The `/health` screen (`hs3FSDjEt6VrGSK8NzM8Uz`, `Std8`) must monitor local service status across core workspace subsystems, support manual `Refresh` emitting `service-status-refreshed`, and provide direct recovery navigation to `Backup settings`. **`[Proposed production policy]`** Production observability must meet three measurable rules: - **Subsystem health checks:** `/health` must report `healthy`, `degraded`, or `unavailable` status plus last-checked timestamp for local database/storage, validated trusted folders, background work queue, configured bot providers, and latest backup freshness, completing manual `Refresh` within `<= 2s`. - **Bounded structured local logs:** Services must emit structured JSON logs (`timestamp`, `level`, `subsystem`, `correlation_id`, `event`, `duration_ms`, `outcome`) locally with automatic rotation capped at `<= 10 MB` per file and `5` retained files (`<= 50 MB` total local disk footprint). - **Strict redaction & zero external telemetry:** A mandatory redaction filter must scrub API keys, bearer tokens, passwords, client emails, health/finance payloads, and personal note bodies before log persistence, and zero logs, crash reports, or metrics shall be sent to external third-party services. |

## Diagrams

### System context

The workspace owner inspects local service readiness and triggers recovery navigation inside the local Life OS workspace, which reads local storage and filesystem roots without transmitting telemetry to external services.

![C4 system context for monitoring service health](diagrams/c4-context.png)

### Containers

The Life OS single-page application requests health snapshots over loopback from the local workspace API, which probes local database storage, trusted folders, worker state, and backup metadata while writing redacted JSON logs strictly to local disk.

![C4 container view for monitoring service health](diagrams/c4-container.png)

### Components

Inside the local workspace API, `HealthController` dispatches `RefreshServiceHealthCommand` to `RefreshServiceHealthHandler`, which runs probes through `SubsystemHealthRegistry` and records scrubbed diagnostic events through `RedactionFilter` and `StructuredLogWriter`.

![C4 component view for monitoring service health](diagrams/c4-component.png)

### Class structure

`RefreshServiceHealthHandler` coordinates `SubsystemHealthRegistry` and `ISubsystemProbe` implementations to produce a `ServiceHealthSnapshot` of `SubsystemCheckResult` entries, while `StructuredLogWriter` enforces `RedactionFilter` and `LogRotationPolicy` on each `LogEntry`.

![Class diagram for monitoring service health](diagrams/class-structure.png)

### Behaviour — manual service health refresh

Activating `Refresh` on `/health` executes all local subsystem probes in parallel within the `2 s` budget (`L2-073`), updates service rows and timestamps (`L2-068`), emits `service-status-refreshed`, and writes a redacted structured log record.

![Sequence diagram for manual service health refresh](diagrams/sequence-refresh-health.png)

### Behaviour — partial degradation, empty state, and recovery routing

When a single subsystem degrades or the `Recovery` panel fails (`partial`), healthy service rows remain visible alongside a targeted recovery link (`Backup settings` to `/settings`, `Inspect jobs` to `/work-queue`, or `Retry`); when no services are connected (`empty`) or the local host fails (`error`), the view routes cleanly to `Open Settings` or `Try again`.

![Sequence diagram for degraded and partial health recovery](diagrams/sequence-degraded-and-partial-recovery.png)

### Behaviour — redacted structured local logging and rotation

Every workspace service event passes through `RedactionFilter` to strip credentials and private payloads before `StructuredLogWriter` writes a structured JSON line, rotates files at `10 MB`, prunes files past `5` retained copies (`<= 50 MB` total), and performs zero external telemetry transmission (`L2-073`).

![Sequence diagram for redacted structured local logging and rotation](diagrams/sequence-redacted-structured-logging.png)

## Local probes (072, 077)

Use independent health and recovery requests. Check SQLite, approved roots, queue and backup freshness. Write metadata-only logs with a fixed schema and rotation. Never record request URLs, headers, input values or error bodies.


## Local implementation

Return per-service health and timestamps. Persist only allowlisted request metadata and rotate five ten-million-byte log files. See [verification results](../../../verification.md).
