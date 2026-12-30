# Scale long views and background workers

## Overview

Quinntyne Life OS stores growing collections of household records, repositories, activity events, and multi-megabyte RAW/ARW photographs while executing background jobs such as proof rendering, static site builds, and issue synchronization.

Key terms used in this slice:

- **virtualized list viewport** — scrollable UI container mounting only visible rows or thumbnails (plus a bounded overscan window) so DOM node count and browser heap stay capped as dataset volume grows
- **media derivative** — pre-generated web-sized image (`<= 400 px` wide thumbnail or `<= 2400 px` wide display preview) derived offline from an immutable photographic master so the UI thread never decodes full RAW/ARW files
- **bounded worker pool** — background job scheduler capping simultaneous CPU-intensive workers and per-worker memory to preserve interactive UI responsiveness

This feature belongs to the performance, reliability, and observability subsystem (`L1-019`) and fulfills `L2-070`. The entirety of `L2-070` is a **`[Proposed production policy]`** for review extending the local prototype's static `long` screen states and `/work-queue` job lifecycle mocks with measurable scaling, media pipeline, concurrency, and cancellation guarantees.

For public portfolio screens (`1Gallery` and `1Lightbox`), pre-generated derivative thumbnails and display previews are packaged into the static site export during local release builds and served directly by a static web host with zero workspace backend dependency.

## Description

This vertical slice spans virtualized list rendering, paginated loopback queries, the off-thread media derivative pipeline, and bounded background job execution and cancellation.

**Implemented prototype artifacts**

- **`docs/mocks/pages/{activity,photography,work-queue}/long.html`** — static HTML examples representing high-volume `long` states across the `19` long-capable routes (`/family`, `/business`, `/life-records`, `/documents`, `/videos`, `/repositories`, `/issues`, `/photography`, `/collection`, `/studio`, `/clients`, `/bots`, `/meetings`, `/review`, `/work-queue`, `/activity`, `/automations`, `/sites`, `/history`).
- **`docs/mocks/pages/work-queue/{default,cancelled}.html`** — static `/work-queue` mocks (`pY63oXLYKwAoEWwbJ1ykpb`) illustrating queued, paused, complete, and cancelled job states (`Prepare Northern light proofs` `Run 1008`, `Sync tracked issues` `Run 1007`, `Generate portfolio preview` `Run 1006`) and the `Cancel job` / `Queue again` transitions.
- **`docs/mocks/notifications/work-queue-feedback/cancelled-prepare-northern-light-proofs.html`** — static polite notification confirming `Cancelled Prepare Northern light proofs` with `Open Activity` and `Dismiss` links.
- **`docs/mocks/assets/*.jpg`** — `18` pre-sized sample JPEG files standing in for static derivatives in the prototype.

**Proposed production types and components**

- **`VirtualizedListViewport`** — `[Proposed production policy]` frontend virtual-scroll and cursor-pagination host shared across all `19` `long`-capable workspace screens. Whenever a dataset exceeds `100` items, it caps mounted DOM nodes to the visible viewport window so continuous scrolling across `10,000` thumbnails (`/photography`) or `50,000` action entries (`/activity`) holds `<= 16.7 ms` frame time (`60 fps`) and `<= 512 MB` browser tab heap.
- **`PaginatedCollectionApiClient` and `CollectionQueryController`** — `[Proposed production policy]` loopback client and API controller returning cursor-based slices (`CursorPageResult<T>`) of bounded page size (`<TO SUPPLY>` default items per page) rather than loading full tables into memory.
- **`MediaDerivativePipeline` and `DerivativeAsset`** — `[Proposed production policy]` off-thread image processor generating `Thumbnail400px` (`<= 400 px` wide) and `DisplayPreview2400px` (`<= 2400 px` wide) derivatives from immutable RAW/ARW masters. Workspace views (`/photography`, `/collection`, `/photograph`) serve derivatives from the local derivative cache; public views (`1Gallery`, `1Lightbox`) consume pre-exported derivatives from the static web host without contacting the workspace backend.
- **`WorkQueueController`, `EnqueueJobCommandHandler`, and `CancelJobCommandHandler`** — `[Proposed production policy]` loopback endpoints and command handlers managing job intake (`>= 100` queued jobs) and cancellation requests from `/work-queue` and `/automations`.
- **`BoundedWorkerPool` and `WorkerResourcePolicy`** — `[Proposed production policy]` background execution scheduler capping active CPU-heavy workers (proof rendering, derivative generation, static builds, repo/issue sync) to `<= max(1, floor(CPU_cores / 2))` and enforcing a `<= 1 GB` per-worker memory ceiling so `/today` and other workspace UI route transitions stay within `<= 100 ms` (p95).
- **`BackgroundJob`, `JobStatus`, and `JobStagingDirectory`** — `[Proposed production policy]` domain entity, state machine, and temporary workspace tracker. Valid `JobStatus` transitions are `Queued -> Running -> Complete`, `Queued -> Cancelled`, `Running -> Cancelled` (within `<= 2 s` of cancellation request, followed by deletion of all temporary staging files for that run and emission of the cancellation notification), `Running -> Failed` (including worker memory-limit breach `> 1 GB`), and `Queued | Running -> Paused`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-070` | `L1-019` | **`[Proposed production policy]`** The system must remain responsive under sustained data volume, large photography collections, and concurrent background work (`/work-queue`, `/automations`): - **Virtualized / paginated `long` views:** All screens supporting `long` states (`/family`, `/business`, `/life-records`, `/documents`, `/videos`, `/repositories`, `/issues`, `/photography`, `/collection`, `/studio`, `/clients`, `/bots`, `/meetings`, `/review`, `/work-queue`, `/activity`, `/automations`, `/sites`, `/history`) must virtualize or paginate datasets exceeding `100` items so scrolling `10,000` thumbnails or `50,000` activity entries maintains `<= 16.7ms` frame time (60fps) and `<= 512 MB` browser heap. - **Media derivative pipeline:** `/photography`, `/collection`, `/photograph`, `1Gallery`, and `1Lightbox` must render pre-generated derivative thumbnails (`<= 400px` wide) and display previews (`<= 2400px` wide) instead of decoding full multi-megabyte RAW/ARW masters on the UI thread. - **Bounded background workers:** The `/work-queue` and `/automations` runner must cap concurrent CPU-intensive jobs (proof rendering, static builds, repo/issue sync) to `<= max(1, floor(CPU_cores / 2))` and `<= 1 GB` memory per worker, accept at least `100` queued jobs without degrading interactive UI transitions past `100ms` (p95), and abort a cancelled job (`cancelled` state) within `<= 2s` while reclaiming temporary staging files. |

## Diagrams

### System context

The workspace owner scrolls high-volume views and queues or cancels local background jobs in Quinntyne Life OS, while public visitors view pre-generated static portfolio derivatives from a static host with no runtime connection to the local workspace.

![C4 system context for scaling long views and background workers](diagrams/c4-context.png)

### Containers

The local Life OS runtime separates the interactive web SPA and loopback API from the bounded background worker pool and local derivative cache; public portfolio sites (`1Gallery`, `1Lightbox`) receive pre-generated derivatives only inside exported static bundles on a static host.

![C4 container view for scaling long views and background workers](diagrams/c4-container.png)

### Components

Inside the workspace SPA and local runtime, `VirtualizedListViewport` pulls cursor pages from `CollectionQueryController`, `MediaDerivativePipeline` produces bounded derivatives off the UI thread, and `BoundedWorkerPool` enforces concurrency, memory, and `<= 2 s` cancellation limits.

![C4 component view for scaling long views and background workers](diagrams/c4-component.png)

### Class structure

`BoundedWorkerPool` enforces `WorkerResourcePolicy` over queued `BackgroundJob` instances and cleans each `JobStagingDirectory`, `MediaDerivativePipeline` maps masters to `DerivativeAsset` tiers, and `VirtualizedListViewport` consumes `CursorPageResult` slices.

![Class diagram for scaling long views and background workers](diagrams/class-structure.png)

### Behaviour — scrolling virtualized long views with pre-generated derivatives

Scrolling continuously through `50,000` `/activity` entries or `10,000` `/photography` thumbnails fetches bounded cursor pages and `<= 400 px` derivatives while keeping mounted DOM nodes bounded, frame time `<= 16.7 ms`, and tab heap `<= 512 MB` (`L2-070`).

![Sequence diagram for scrolling virtualized long views](diagrams/sequence-scroll-virtualized-long-view.png)

### Behaviour — bounded background worker scheduling and media derivative generation

Queueing `100` CPU-heavy jobs (proof generation, derivative rendering, static builds) caps simultaneous active workers to `<= max(1, floor(CPU_cores / 2))` and `<= 1 GB` memory per worker while `/today` route transitions stay `<= 100 ms` (p95) (`L2-070`).

![Sequence diagram for bounded worker scheduling and derivative generation](diagrams/sequence-bounded-worker-scheduling-and-derivatives.png)

### Behaviour — cancelling an active job and reclaiming temporary staging files

Cancelling an active proof-preparation job (`Run 1008`) on `/work-queue` signals cooperative and hard termination within `<= 2 s`, moves the job to `Cancelled`, deletes all run temporary files, and emits the cancellation notification; an alternate branch handles a worker exceeding the `1 GB` memory cap (`L2-070`).

![Sequence diagram for cancelling an active job and reclaiming temporary files](diagrams/sequence-cancel-active-job-and-cleanup.png)


## Local implementation

Page long lists in groups of 50. Serialize archive preparation and bound running bot jobs by available CPUs. Check cancellation between proof frames and discard uncommitted output. See [verification results](../../../verification.md).
