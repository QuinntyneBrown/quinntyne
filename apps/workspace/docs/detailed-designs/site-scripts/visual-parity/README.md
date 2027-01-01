## Overview

A Tutti run evaluates one application at one Git commit. A frame is a Magic Patterns design entry. A case is a reproducible state at a particular size and theme. One frame can supply many cases.

## Description

The [Tutti definition](../../../../tools/visual-parity.json) accepts a GitHub repository on main, an application directory and a design locator. The worker uses the Magic Patterns Model Context Protocol (MCP) connection to read live designs. The matrix binds cases to frame IDs and hashes. Later workers consume the frozen evidence through Tutti so a design change cannot silently alter the comparison.

A placeholder mock supplies route information only. When HTML conflicts with the approved design, the matrix records the discrepancy and selects Magic Patterns for visual comparison. Functional and accessibility requirements still apply. Missing designs prevent certification of affected cases. The first external job maps, compares, repairs and verifies one case at a time. It uses Tutti's GitHub checkpoints to publish each tested improvement immediately. Each checkpoint records the base, resulting commit, checks and remote verification. Later fixes start from the updated branch. The audit checks the recorded commits against the remote and reruns the comparisons independently.

## Requirements

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| L2-091 | L1-025 | The visual parity workflow shall require Magic Patterns MCP evidence for the selected application and preserve the same reference set through verification. |
| L2-092 | L1-025 | The first workflow job shall publish tested visual corrections directly to the selected repository's main branch and provide verifiable GitHub checkpoints. |

## Diagrams

The developer selects the application and design project.

![Context](diagrams/context.png)

Tutti dispatches work outside the submitting computer.

![Containers](diagrams/container.png)

The comparison uses the frozen reference bundle.

![Components](diagrams/component.png)

Each case identifies its governing references.

Both stages run the workspace matrix checker on the same JSON cases. Each row pins its viewport including DPR, theme, route, state, fixture key, fixed clock with timezone, and hashes of the fixture and approved state image. The fixture defines synthetic records, preferences, pointer, focus and actions. Stage the fixture JSON from harness.zip and the approved PNG from references.zip beside matrix.json as fixtures/<digest>.json and references/<digest>.png using lowercase SHA-256. The CLI checks regular files and caches each digest result per invocation. A missing or changed file affects only rows that use it. After a hash match, parse the fixture as strict UTF-8 JSON or check the PNG signature and decode all image rows with Sharp. Cache only the result so each distinct file is decoded once. Report invalid formats separately from missing or changed files. The reviewer still verifies approval and fixture semantics. List missing fields by case ID and keep independent rows runnable. Inventory and reference-only rows always remain gaps. The Today acceptance test supplies the archived synthetic API responses from tools/today-populated.json and checks the pinned local photo before opening the dashboard. Use the fixed UTC instant, reduced motion and each recorded width and theme with no user actions. For native cases derive separate fixtures from the same records. Include the route, exact viewport and theme. Open the empty dialog via Add task only for dialog cases. Verify the three selected-day Calendar links. Keep normalized renders separate from approved native images. This fixture does not establish equivalence to a design state. A complete manifest permits replay only. Pixel equality and behavior still require the independent audit.

![Evidence](diagrams/class.png)

The audit checks published commits after incremental delivery.

![Execution](diagrams/sequence.png)

Independent suite workers may race between the catalog lookup and CREATE DATABASE. On a unique constraint error, query the catalog again from the same administrator connection. Accept only a confirmed matching database. Preserve all other errors and retry on the next invocation after failure.

Derive 18 populated Today cases at height 900 from the archived widths. For each light desktop interaction, replay its prerequisites from a fresh document. Distinguish keyboard focus from direct focus. Preserve the failed draft before disconnecting. Intercept synthetic saves and feed errors locally. Release pending routes and restore connectivity after each comparison. Associate each case with its own content-addressed fixture.

Issue 129. Repeat the four unstable 1280 by 900 Today cases from a fresh navigation with the same fixed clock, feed and pointer setup. Wait for fonts and decoded images. Capture full pages with animations disabled and caret hidden. Retain both PNGs when a capture directory is supplied. Compare without masking or retries. Repeatability alone cannot certify the design.

Launch only this replay with --disable-partial-raster to repaint complete Chromium tiles around the rounded task button. Preserve the ordinary browser defaults in other suites. Report all mismatching IDs together.

Issue 129 extends that comparison to every native case. Capture each state after its assertions and before releasing requests or restoring connectivity. Record each second comparison by ID and require the set to equal the fixture inventory. Keep app captures separate from approved references. Use the normal 30 second Playwright budget for browser bootstrap and full-page capture, with the shorter interaction deadline after startup.

For 129, accept an optional extracted previews directory after the output directory in native-cases.mjs. Bind each reviewed pair to its fixture digest, which covers the data, actions and render settings. Read both PNGs and store one content-addressed copy only on agreement with the reviewed hash. Leave missing and changed pairs unbound even when an old output exists. Run check-replay.mjs for decoding and gap reporting. No UI, mock or token changes.
