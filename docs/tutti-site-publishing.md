# Quinntyne Operating System · Public site workflows

**Goal** — Owners manage each site in Quinntyne Operating System and publish approved revisions to GitHub and configured destinations.

**Delivery** — Unattended workers deliver tested changes to [GitHub main](https://github.com/QuinntyneBrown/quinntyne/tree/main) across two or three computers.

## Run the external implementation loop

From the repository root on the origin, use Python 3.9 or later on macOS with Git, curl and Tutti.

```sh
python3 -B tests/site_loop_test.py
python3 -B scripts/site_loop.py
```

Use `python3 -B scripts/site_loop.py --status` in another terminal. Stop the controller with Ctrl+C. Existing remote jobs remain scheduled.

Restart the same command to reconcile saved UUIDs. Keep private state in `.life-os/site-loop/`. Never commit runtime files.

The controller adapts the kickoff job into an external read-only card. The origin handles owner API requests and artifact transfers.

Each site progresses through discovery, preparation, implementation, both parity audits and independent verification. Live delivery stays disabled.

The controller retries failed jobs after recovery and parks unresolved failures. Check the recorded blocker before retrying.

After stopping the controller and resolving a blocker, use `python3 -B scripts/site_loop.py --retry <slug>` to restart.

Completion requires passing evidence for every site at the same GitHub main commit. A moving branch triggers revalidation.

## Reusable Tutti exports

In Tutti job templates, choose **Public Site · Start publishing workflows** and enter one site slug, such as `portfolio`.

[Download the kickoff job](tutti-site-publishing/start.job.json). On another installation, import the seven workflows first, then import the job under job templates.

| Stage | Portable JSON | Saved workflow |
| --- | --- | --- |
| A | [a-discover-and-specify.workflow.json](tutti-site-publishing/a-discover-and-specify.workflow.json) | [Open template](https://tutti.local/workflows/new?template=7b3bd19f-4e57-5b1e-befc-3414ac6b1458) |
| P | [p-prepare-development-and-generate-jobs.workflow.json](tutti-site-publishing/p-prepare-development-and-generate-jobs.workflow.json) | [Open template](https://tutti.local/workflows/new?template=457475ae-dbcf-5b4b-aee5-052d165dd192) |
| B | [b-implement-one-issue.workflow.json](tutti-site-publishing/b-implement-one-issue.workflow.json) | [Open template](https://tutti.local/workflows/new?template=f22e2fc2-ddab-583c-9fe4-2d19513a65ae) |
| C | [c-visual-parity.workflow.json](tutti-site-publishing/c-visual-parity.workflow.json) | [Open template](https://tutti.local/workflows/new?template=a26c3ffb-de75-49ba-8871-8ed67c87d7fd) |
| D | [d-verify-independently.workflow.json](tutti-site-publishing/d-verify-independently.workflow.json) | [Open template](https://tutti.local/workflows/new?template=8fb2f4ad-6c0d-598b-b539-55d6b0f1371f) |
| E | [e-publish-an-approved-revision.workflow.json](tutti-site-publishing/e-publish-an-approved-revision.workflow.json) | [Open template](https://tutti.local/workflows/new?template=ce501cc1-223d-5c76-99ef-961c18515b58) |
| F | [f-recover-and-report-bugs.workflow.json](tutti-site-publishing/f-recover-and-report-bugs.workflow.json) | [Open template](https://tutti.local/workflows/new?template=8e1dfe9c-9586-58ef-a253-40517f7ba920) |

The kickoff job needs authorized access to the originating Tutti API and capacity for child jobs while monitoring.

P11 generates issue jobs automatically. Use standalone B only for remaining issues. Its seventh card performs implementation in one checkout.

## Single-site kickoff prompt

Give this prompt to a coordinator with authenticated Tutti access. Replace `{{slug}}` once, for example with `portfolio`.

```text
Public site = {{slug}}

Coordinate the seven workflows in docs/tutti-site-publishing.md from https://github.com/QuinntyneBrown/quinntyne on main using https://tutti.local.

Validate the input against exact directory names containing apps/public-sites/*/site.json on current main. Reject unknown names before dispatch.
Scope all work to the selected site and its required Quinntyne Operating System changes. Override all-site queue instructions.
Derive remaining inputs from verified application documentation, Tutti templates and existing approvals. Never invent missing authority or design references.

Resolve saved templates by definition. Render missing definitions from this document. Reuse the existing visual parity template unchanged.
Set externalOnly=true and localOnly=false throughout. Keep the origin coordinating. Fill eligible peer slots with independent ready work.
Persist run IDs, revisions, dependencies and receipts. Reconcile existing work before launching or resuming jobs.

A → P → B → C → D → E
A: Discover the selected site's editable surfaces and agree on the workspace content contract.
P: Plan separately for each affected application. Generate dependency-ordered issue jobs using the required skills.
B: Execute each ready issue once. Follow all eight definition-of-done steps and verify tested commits on GitHub main.
C: Run visual parity after UI changes. Require independent audits for both applications before final verification.
D: Join both verified revisions. Exercise E with isolated fixtures only. Require complete independent acceptance evidence.
E: Publish live only with matching owner approval and destination. Otherwise report implementation readiness and leave deployment pending.

F: On failure, diagnose and report defects. Resume only affected work after safe recovery. Repeat invalidated downstream checks.
Stop automatic recovery after two attempts or a repeated unresolved cause. Never retry a completed external effect.
Keep monitoring until all branches finish or block. Return the completion report, verified SHAs, run links and utilization.
```

The coordinator schedules recovery separately to keep each Tutti dependency graph acyclic. This prompt requires an active coordinator.

## Template inputs

| Variable | Value |
| --- | --- |
| `repository` | `https://github.com/QuinntyneBrown/quinntyne` |
| `ref` | `main` |
| `slug` | Discover every `apps/public-sites/*/site.json` directory on current main. |
| `site` | `apps/public-sites/{{slug}}` |
| `workspace` | `apps/workspace` |
| `application` | One owning directory per implementation, repair or parity run. |
| `designs` | Approved Magic Patterns project and frame links from that application's documentation, accessible through MCP. |
| `release` | Site, immutable revision, expected base SHA, destination, approval reference and previous successful revision. |

### Current queue

Plan each discovered site independently. Run recovery only on failure. Derive editable fields from actual routes, models and assets.

| Slug | Example acceptance edit |
| --- | --- |
| coaching | Update a coaching offer and its call to action. |
| events | Reschedule an event and verify its date and time zone. |
| marketplace | Change a listing price and verify Canadian currency formatting. |
| personal | Update biography text and a link. |
| portfolio | Replace a permitted photograph and verify alternative text and attribution. |
| spin | Edit featured copy and verify its destination. |

## Running on [Tutti](https://tutti.local)

Select **Run on → Externally** for every template. Set `"externalOnly": true` and `"localOnly": false` on each workflow definition.

The originating computer coordinates only. Eligible peers execute all work, including generated issues, nested parity runs, retries and repairs.

Verify placement before dispatch and after recovery. If no peer qualifies, report Tutti's waiting reason and preserve external placement.

Each ID table defines a workflow. P11 generates B jobs. Each row defines one card. Letters identify separate runs.

- Set `repository.url` and `repository.ref` from inputs. Default to `balanced`, using `deep-work` for implementation and repairs.
- Assign numeric IDs, `x = 320 × id`, `y = 80`, and unique run UUIDs.
- Expand each prompt with resolved inputs, relevant gates, output names and acceptance criteria before submission.
- For artifact transfers, copy producer IDs into both `after` and `filesFrom`. Use `after` alone for ordering.
- Read validated producer files under `$TUTTI_INPUT_DIR`. Write verified regular files directly under `$TUTTI_ARTIFACTS_DIR`.
- Limit outputs to 32 files per card, each within `$TUTTI_ARTIFACT_MAX_BYTES`. Exclude credentials, private drafts and customer data.
- Between runs, pass verified commit SHAs and authorized evidence links explicitly. Never assume shared disks or automatic cross-run dependencies.
- Use the authenticated owner session with TLS and CSRF protection. Preserve the UUID and exact definition through polling.

| Operation | Tutti API |
| --- | --- |
| Start | `POST /api/workflows` with `{"id":"<UUID>","definition":<rendered JSON>}` |
| Monitor | `GET /api/workflows/{id}` every ten seconds. Verify external placement and inspect active jobs. |
| Evidence | `GET /api/workflows/{id}/artifacts` after each checkpoint and before recovery. |

### Dispatch policy

For two or three computers including the origin, schedule one or two workers. Count the coordinator separately.

If two or three external computers are available, fill those slots using the corresponding rows below.

Target 100% useful occupancy while eligible work exists. Count productive computer-minutes divided by available computer-minutes across the participating pool.

| External workers | First available | Second available | Third available |
| --- | --- | --- | --- |
| 1 | Alternate ready issues and independent checks sequentially | — | — |
| 2 | Workspace implementation | Site implementation, then independent verification | — |
| 3 | Workspace implementation | Site implementation | Next site discovery, verification or eligible parity |

1. Start A for all sites. Consolidate common workspace requirements into one workspace implementation before site-specific extensions.
2. Queue P and B separately for workspace and each site. Agree on versioned content formats before parallel implementation.
3. Run C after each application's UI changes. Run D when both application revisions pass C.
4. Exercise E against isolated fixtures during D. Enable real E runs only for owner-approved releases after D passes.
5. Invoke F on failure. Continue unaffected sites while blocked work awaits recovery or authority.
6. Refill free slots every ten seconds from ready repairs, tests, parity cases, discovery and remaining sites.
7. Prefer independent work on different computers. Reserve external MCP comparisons for eligible computers. Avoid duplicate jobs.
8. Serialize overlapping application writers, including parity. Coordinate short Git pushes across applications and retest after upstream changes.
9. Record busy minutes, idle reasons, queue depth and completed SHAs per computer. Drain cleanly when useful work ends.

These are coordinator responsibilities. Tutti card dependencies govern individual runs. Separate runs require an external coordinator for unattended dispatch.

Persist run UUIDs, definitions, dependencies, leases, attempt counts, approvals and receipts outside application repositories. Reconcile on restart.

| Event | Coordinator action |
| --- | --- |
| Ready | Claim one unique application, task and revision atomically. Submit once and persist the run link. |
| Running | Renew the lease while Tutti reports activity. Check remaining jobs even after summary failure. |
| Passed | Validate outputs and remote checkpoints before releasing dependent runs. |
| Failed | Schedule F using the original run ID. Preserve successful siblings and suspend affected dependents. |
| Cancelled or paused | Respect the operator's decision. Release capacity without restarting cancelled work. |
| Idle | Claim another ready task. Record capacity limits when no eligible tasks remain. |

## A · Discover and specify

Map every editable surface to owner actions, public output and independently testable requirements.

| ID | After | Prompt | Output |
| --- | --- | --- | --- |
| 1 | — | Inventory pages, locales, metadata, navigation, collections, fields, assets, redirects and existing publishing infrastructure. | inventory.json |
| 2 | — | Inspect workspace permissions, persistence, review, history, audit and release capabilities. Identify gaps. | gaps.md |
| 3 | 1,2 | Define versioned content, validation, migration, conflict handling, publication boundaries and round-trip fixtures for each surface. | contract.json |
| 4 | 1,2,3 | Map every field to requirements, journeys, approved frames, acceptance tests and owning application. Flag missing inputs. | coverage.json, contract.json |

## P · Prepare development and generate jobs

Adapt [Software Development revision 10](https://tutti.local/api/workflows/templates/824ddf00-eef0-4fc6-a61d-0f63e6b56972) to existing applications. Reuse the repository, brand, design project and issue tooling.

Preserve original card IDs and dependencies. Resolve documentation paths inside the owning application. Hand off verified main commits between cards.

| ID | After | Prompt | Required skill or capability |
| --- | --- | --- | --- |
| 1 | — | Verify repository, branch, existing application and brief against A. Record scope and acceptance criteria. | Repository setup and project briefs |
| 2 | 1 | Verify access and ownership of the approved Magic Patterns project. Record its stable link. | Magic Patterns MCP |
| 3 | 2 | Inventory every screen, dialog, notification and interaction state. Link approved mobile and desktop frames. | Magic Patterns prototyping, branding and accessibility |
| 4 | 1 | Update numbered L1 and L2 specifications. Verify measurable acceptance criteria and bidirectional coverage. | `engineering-requirements` |
| 5 | 3 | Build navigable HTML states, manifest, gallery and coverage matrix. Inspect screenshots, focus, keyboard behavior and overflow. | `writing-html-mocks` |
| 6 | 1 | Verify application documentation, setup instructions, links and test commands from a clean checkout. | Technical documentation |
| 7 | 4 | Document architecture, interfaces, PlantUML diagrams, security, recovery and acceptance scenarios per criterion. | `writing-software-design-documents` |
| 8 | 1 | Verify local issue viewer, index, template, dependencies, empty state and completion using disposable fixtures. | `creating-issues-viewer` |
| 9 | 7 | Rank journeys by value. Preserve IDs, estimate remaining developer days and record verified completion. | `estimating-designs` |
| 12 | 5 | Verify complete mock coverage before extracting local tokens, components, patterns and accessible examples. | `extracting-design-systems` |
| 10 | 5,6,8,9,12 | Reconcile L2 coverage. Create vertical issues, epics, dependencies and ordered `docs/issues/implementation-plan.md`. | `creating-issues`, `implementing-incrementally` |
| 11 | 10 | Generate one B job per ready open issue. Exclude completed issues and epic containers. | `writing-feature-prompts` |

- P5 runs `check_mocks.py` with `--write` and `screenshot_mocks.py`. Inspect both themes at 360, 768 and 1280 pixels.
- P12 runs `check_design_system.py` and `check_contrast.py`. Resolve failures before P10.
- P11 retains `generation: "auto"`. Write `tasks` and `checkpoints` to `$TUTTI_OUTPUT_FILE`. Fail incomplete plans.
- Limit batches to 20 jobs. Track deferred paths and regenerate after dependencies pass until all issues are covered.
- Limit titles to 200 characters and prompts to 5,000 characters before Tutti adds shared policy.
- Include repository, branch, issue path, dependencies, criteria, skills, failing tests, expected outcomes and verification commands in every assignment.

## B · Implement one issue

Apply the [definition of done](definition-of-done.md) in order inside each generated job. Keep all eight steps in one checkout.

Read applicable `SKILL.md` files, references and scripts under `.agents/skills` or `.claude/skills` before each task. Reassess when scope changes.

Require `implementing-issues`, `implementing-incrementally` and applicable stack skills. Use `angular-developer` for Angular work. Block missing required skills.

| Step | Action | Evidence |
| --- | --- | --- |
| 1 | Link L1 and L2 acceptance criteria. Record current status in local specifications. | Requirement IDs |
| 2 | Update affected journeys, verified progress and remaining effort before implementation. | Journey IDs and days |
| 3 | Verify applicable UI states against approved design references. | Frame links |
| 4 | Inspect application HTML mocks at phone and desktop widths in both themes. | Screenshots |
| 5 | Reuse local design tokens. Identify missing components and their application-local implementation paths. | Component inventory |
| 6 | Review detailed designs and document decisions before coding. | Design links |
| 7 | Run failing L2 acceptance tests, implement missing components and behavior minimally, rerun, refactor and run `npm test`. | Red, green and regression results |
| 8 | Update requirements, journeys, issue, epic, index and verification evidence. Publish by issue number through the gates below. | Verified GitHub checkpoint |

### Acceptance test-driven development

- Map every criterion to an executable test under the owning application's `tests/`. Confirm failure comes from missing behavior.
- Resolve unexpected passes and setup errors before implementation. Never skip tests, weaken assertions or use fixed sleeps.
- Run Playwright against the running application using the Page Object Model. Keep locators and actions in reusable objects.
- Assert visible outcomes in specifications for success, failure and recovery. Explain non-browser exemptions.
- Record skills, criterion IDs, test paths, commands, results, artifacts and justified exceptions in each checkpoint.
- Count only verified end-to-end behavior. Name remaining gaps. Completed journeys require zero remaining effort.
- Close epics only after every child passes. Reconcile final status after C and D through another verified documentation checkpoint.

Repeat B until every applicable field and action passes. Keep incomplete functionality unavailable to owners.

| Owner | Required slices |
| --- | --- |
| Workspace | Select site, authorize roles, import existing content and preserve unknown fields. |
| Workspace | Create, edit, duplicate, reorder, archive, restore and confirm deletions. |
| Workspace | Upload media, validate rights and alternatives, manage links, SEO fields and navigation. |
| Workspace | Autosave private drafts, recover after restart, detect conflicting revisions and preview unpublished changes. |
| Workspace | Review diffs, approve exact revisions, publish, retry, inspect history and restore earlier releases. |
| Site | Own local schemas, content, assets, renderer and tests. Preserve existing URLs and initial output during migration. |
| Site | Render approved content into static HTML. Exclude drafts, internal notes, private metadata and unauthorized assets. |
| Site | Validate links, assets, redirects, cache updates and fallback behavior for missing or invalid content. |

Never import another application's code or assets. Exchange validated data through the agreed format. Keep issue numbering application-local.

## C · Reuse visual parity

Run the existing [visual parity workflow](../apps/workspace/tools/visual-parity.json) unchanged for workspace and each public site.

| ID | After | Existing card responsibility | Evidence |
| --- | --- | --- | --- |
| 1 | — | Compare approved Magic Patterns frames, freeze references, repair discrepancies and publish each tested improvement to main. | Reference matrix, screenshots, checkpoints |
| 2 | 1 | Independently audit published commits, comparisons and tests against the frozen references. | Audit verdict and residual differences |

Use [Tutti’s saved template](https://tutti.local/api/workflows/templates/a26c3ffb-de75-49ba-8871-8ed67c87d7fd). Bind `repository`, `application` and `designs` through the existing wizard.

Preserve both original prompts and file transfers.

- Cover editor states, preview, publication feedback and public routes at phone and desktop widths in both themes.
- Check loading, empty, validation, conflict, permission, failure and success states wherever applicable.
- Block certification for missing frames, unexplained differences or incomplete audits. Never substitute placeholder mocks for approved references.
- Pass the audited SHA into D. Repeat affected comparisons after repairs or layout-changing content updates.

## D · Verify independently

Prove the complete owner journey from a clean checkout using disposable content and isolated publication targets.

| ID | After | Prompt | Output |
| --- | --- | --- | --- |
| 1 | — | Fetch main, verify both audited commits, pin one candidate SHA and provision isolated fixtures. | candidate.json |
| 2 | 1 | Exercise every field, restart, preview, reject, approve, publish through E, reload publicly and compare stored values. | journey.json |
| 3 | 1 | Test read-only access, invalid inputs, stale approvals, revoked rights, duplicate requests, interrupted pushes and cross-site leakage. | negatives.json |
| 4 | 1 | Check static HTML, CSP, mobile layouts, both themes, keyboard access, WCAG AA, broken links and parity evidence. | browser.json |
| 5 | 1,2,3,4 | Require every mapped check to pass. Verify unaffected sites remain unchanged. Record evidence and outstanding gaps. | verdict.json |

During D, substitute a disposable remote and deployment double throughout E, including publication gates. Disable real credentials.

Simulate failures before and after each external side effect.

## E · Publish an approved revision

Owners approve once per exact revision and destination. Workers complete authorized publication unattended.

| ID | After | Prompt | Output |
| --- | --- | --- | --- |
| 1 | — | Verify D, owner authority, approval scope, content hash, current base, destination and previous release. Reject stale requests. | release.json |
| 2 | 1 | Build only approved site content. Inspect the diff, preview, permissions and generated output. Apply publication gates. | release.json, checkpoint.json |
| 3 | 2 | Reconcile deployment status by site, revision and destination. Trigger the configured authorized deployment once if required. | deployment.json |
| 4 | 2,3 | Verify public revision, changed routes, assets, redirects and cache freshness. Record actor, timestamps, SHA and destination. | receipt.json |

Keep local-only releases local. Require explicit authorization for external delivery. Never infer deployment from GitHub success.

If hosting is unconfigured, report GitHub delivery separately and leave live publication pending. Never mark an unverified release live.

## F · Recover and report bugs

Recover failed work without duplicating commits or releases. Preserve reproducible evidence for unresolved defects.

| ID | After | Prompt | Output |
| --- | --- | --- | --- |
| 1 | — | Inspect run status, active jobs, logs, artifacts, remote ancestry and deployment receipts before retrying. | diagnosis.json |
| 2 | 1 | Reproduce and classify infrastructure, product, design, permission or concurrency failures. Deduplicate using application, case and failure signature. | incident.json |
| 3 | 2 | Apply the matching recovery rule below. Capture before-and-after evidence and any remaining blocker. | recovery.json |
| 4 | 2,3 | Update the owning application's issue and index. Attach sanitized evidence, regression tests, repair commits and verification status. | report.md |

| Failure | Recovery rule |
| --- | --- |
| Poll timeout | Watch the original UUID. Back off transient reads. Reconcile uncertain starts before resubmitting identical requests. |
| Worker offline | Check capabilities and active leases. Requeue settled failures on eligible computers with verified inputs. |
| Bad dependency graph | Wait for active jobs to settle. Correct the graph and restart safely under a fresh UUID. |
| Main advanced | Fetch, integrate unrelated changes, rebuild and retest. Invalidate approval when its reviewed scope changes. |
| Product regression | Add a failing test, repair through P and B, repeat affected C and D checks, then resume eligible work. |
| Partial deployment | Inspect the destination first. Restore the previous verified revision only with rollback authority. Verify restoration. |
| Missing authority or designs | Park affected work, record the precise missing input and continue other ready jobs. |

Resume only failed job IDs from Tutti's resume plan. Stop after two automatic attempts or one repeated unresolved cause.

Read `GET /api/workflows/{id}/resume`. Select failed jobs only. Send `{"steps":[{"jobId":"<failed UUID>"}]}` to `POST /api/workflows/{id}/resume`.

Verify `externalOnly` remains true. Check the executing computer differs from the origin for every job.

Use the owning application's `docs/issues/TEMPLATE.md`. Include severity, environment, reproduction, expected and actual behavior, run links, SHA and owner.

Keep blocked reports as Tutti artifacts until safely committed. Close only after independent regression verification. Never use GitHub Issues.

## Publication gates

Apply to every repository write, including reports, documentation, repairs and approved content.

1. Verify origin, branch, ownership, clean staging and outgoing history. Fetch and integrate current main without discarding concurrent work.
2. Stage only intended application changes. Exclude secrets, private content, generated builds and unrelated files.
3. Run applicable checks below on the exact candidate. Fix failures before pushing.
4. Commit by local issue number. Push each green increment immediately. Check for ready work every fifteen minutes.
5. If rejected, reconcile remote state and repeat checks. Never force-push, weaken tests or bypass branch protections.
6. Verify remote ancestry and publish the full SHA, tests, verification tip and Tutti run link.

```sh
# Site changes
npm run build -- "$slug"
node --test apps/public-sites/"$slug"/tests/*.test.js

# Workspace changes
npm run build:workspace
node --test apps/workspace/tests/*.test.js

# Every checkpoint
node --test tests/repo-isolation.test.js
npm test

# After all required checks pass and the intended commit exists
git push origin HEAD:main
git fetch origin main
git merge-base --is-ancestor HEAD origin/main
```

## Completion report

Report one row per discovered site. Separate implementation readiness, GitHub delivery and live release status.

| Site | Coverage | Parity audit | Tests | GitHub SHA | Live revision | Open issues | Run links |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `{{slug}}` | Passed / total | Verdict | Passed / total | Verified ancestor | Verified URL or pending | Local IDs | A–F |

Include per-computer occupancy, blocked minutes, recovery attempts and remaining work. Missing evidence keeps the corresponding outcome open.
