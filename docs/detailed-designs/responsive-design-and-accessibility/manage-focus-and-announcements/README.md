# Manage focus and announcements

## Overview

Assistive technologies and keyboard users depend on predictable focus containment, semantic overlay roles, non-disruptive status announcements, and programmatic form error bindings. Across Quinntyne Life OS and its public web properties, this capability covers all 63 workspace dialogs, the `0Photography` showcase modal, the `1Lightbox` viewer, all 39 workspace notification groups, and all form validation error states (`invalid`, `duplicate`, and `1Inquiry`).

This feature sits in the responsive design and accessibility subsystem (`L1-018`) and documents a **proposed production policy** (`L2-066`) that extends the static prototype mocks to full WCAG 2.2 AA compliance. Its status as a proposed production policy remains preserved pending production approval.

- **focus trap** — keyboard constraint that cycles `Tab` and `Shift+Tab` exclusively among visible focusable controls inside an open modal
- **focus restoration** — return of keyboard focus to the exact triggering control when a modal closes
- **ARIA live region** — persistent DOM region (`role="status"` or `role="alert"`) whose text updates are announced by screen readers without moving focus
- **politeness level** — live-region urgency (`polite` for routine updates; `assertive` for critical errors and failures)
- **programmatic error binding** — pairing of `aria-invalid="true"` and `aria-describedby` on an invalid input to link it directly to its visible inline error text

Workspace dialogs and notifications interact with the local loopback workspace host to commit actions and report outcomes. Public overlays (`0Photography` modal and `1Lightbox`) and public inquiry validation (`1Inquiry`) operate strictly client-side in the browser with zero workspace backend and zero browser storage writes.

## Description

This vertical slice coordinates modal lifecycle states, focus wrapping and restoration, dual live-region announcement queues, and form validation ARIA bindings. No production application source code exists in the repository yet; every production class below is a **proposed type** (all implementing the `L2-066` proposed production policy) distinguished from the **existing static mock baseline**.

### Existing repository baseline (static mocks)

- **`docs/mocks/dialogs/search-workspace/default.html`** — sets `role="dialog"`, `aria-modal="true"`, `aria-labelledby="dialog-title"`, and `inert=""` on background landmarks.
- **`docs/mocks/dialogs/delete-bot/confirm.html`** — sets `role="dialog"` on a destructive confirmation modal. Under the proposed production policy (`L2-066`), destructive confirmations (`delete-bot`, `revoke-permission`, `restore-an-earlier-draft`) shall instead emit `role="alertdialog"`.
- **`docs/mocks/dialogs/add-a-task/invalid.html`** — renders `<div class="inset feedback" role="alert" tabindex="-1"><a href="#field">...</a></div>`, `aria-invalid="true"`, and `aria-describedby="problem"` on the invalid `<input>`.
- **`docs/mocks/notifications/today-feedback/*.html`** — renders `<section aria-label="Workspace updates" aria-live="polite" class="notice stack" role="status">` across `success.html`, `danger.html`, `stacked.html`, `persistent.html`, and `with-action.html`. Under the proposed production policy (`L2-066`), `danger`, `error`, and `failed` states shall instead announce through a separate `role="alert"` / `aria-live="assertive"` container.
- **`docs/mocks/assets/mock.js`** — traps `Tab` / `Shift+Tab` inside `.modal`, toggles `inert` on the sibling content root, focuses `[aria-invalid], input:enabled, textarea:enabled` or `[data-close]`, dismisses individual notification `<article>` elements via `[data-dismiss]`, and simulates return focus across static HTML pages via `location.hash`.

### Proposed production components and types (proposed production policy)

- **`ModalSemanticsAdapter`** *(proposed; proposed production policy)* — applies `role="dialog"` for standard modals and `role="alertdialog"` for destructive confirmation dialogs (`delete-bot`, `revoke-permission`, `restore-an-earlier-draft`), sets `aria-modal="true"`, validates that `aria-labelledby` points to a non-empty heading node, and sets `inert` on background landmarks while open.
- **`FocusTrapSession`** *(proposed; proposed production policy)* — per-modal session object capturing the `triggerElement`, the ordered list of visible enabled focusable descendants (`a[href]`, `button:enabled`, `input:enabled`, `select:enabled`, `textarea:enabled`, `[tabindex]:not([tabindex="-1"])`), and the active `ModalLifecycleState`.
- **`ModalFocusManager`** *(proposed; proposed production policy)* — manages modal open/close transitions across the 63 workspace dialogs, `0Photography` modal, and `1Lightbox`. It moves initial focus inside the opened modal, wraps `Tab` from the last focusable control to the first and `Shift+Tab` from the first to the last, and restores focus to `triggerElement` upon close via close button or `Escape`.
- **`AriaLiveAnnouncer`** *(proposed; proposed production policy)* — maintains two persistent, pre-mounted DOM live regions across all 39 workspace notification groups: a polite region (`role="status"`, `aria-live="polite"`, `aria-atomic="true"`) for `info`, `success`, and `with-action` messages, and an assertive region (`role="alert"`, `aria-live="assertive"`, `aria-atomic="true"`) for `danger`, `error`, and `failed` messages. Announcements never steal active keyboard focus.
- **`NotificationRegionController`** *(proposed; proposed production policy)* — coordinates visual toast items (`info`, `success`, `warning`, `danger`, `with-action`, `stacked`, `persistent`) with `AriaLiveAnnouncer`, ensures `persistent` notifications expose a keyboard-operable `Dismiss` control, and moves focus cleanly to the next notification control or workspace anchor when a focused notification is dismissed.
- **`FormValidationBinder`** *(proposed; proposed production policy)* — binds validation results from workspace dialogs (`invalid`, `duplicate`) and client-side `1Inquiry` checks onto form controls. For each failing field, it sets `aria-invalid="true"`, links `aria-describedby` to the visible inline error message element ID, and removes both attributes once the field becomes valid.
- **`WorkspaceMutationApi` and `WorkspaceValidationService`** *(proposed; workspace loopback backend only)* — loopback-only local workspace endpoints returning structured validation errors (`422` field/duplicate errors) and operation outcomes that drive workspace notifications. Neither exists on public static sites (`0Photography`, `1Lightbox`, `1Inquiry`).
- **Frontend framework binding** — `<TO SUPPLY>`.

### Domain state transitions and failure handling

- **Modal focus lifecycle:** `Closed` -> `Opening` (capture `triggerElement`, verify `aria-labelledby`, apply `inert` to background) -> `Open` (focus first invalid control, first enabled input, or close control; enforce `Tab` / `Shift+Tab` cycle) -> `Closing` (on close button or `Escape`; clear `inert`) -> `Restored` -> `Closed` (return focus to `triggerElement`).
- **Detached trigger failure recovery:** If the original `triggerElement` was removed from the DOM or became hidden while the modal was open (for example, deleting a bot via `delete-bot` or dismissing a resolved approval item), `ModalFocusManager` detects `!triggerElement.isConnected` and restores focus deterministically to the nearest surviving container heading or `<main tabindex="-1">` rather than dropping focus to `<body>`.
- **Empty focusable list safeguard:** If a loading or read-only modal temporarily contains zero focusable inputs, `FocusTrapSession` falls back to the modal's close button or `tabindex="-1"` dialog container so keyboard focus remains contained without throwing runtime errors.
- **Live-region focus preservation:** When `danger`, `error`, or `failed` responses arrive asynchronously from the loopback host, `AriaLiveAnnouncer` injects text into the assertive region without altering `document.activeElement`, so typed form values and active field focus remain undisturbed.
- **Public `1Inquiry` client-only validation:** When `1Inquiry` fails validation on `name`, `email`, `sessionType`, or `notes`, `FormValidationBinder` sets `aria-invalid="true"` and `aria-describedby` strictly inside the browser with zero storage writes and zero outbound HTTP calls.

## Requirements

The feature realizes the following level-2 (L2) requirement, which carries proposed production policy status. It refines level-1 requirement `L1-018`.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-066` | `L1-018` | **`[Proposed production policy]`** All 63 app dialogs, `0Photography` modal, `1Lightbox`, and all 39 notification groups must comply with WCAG 2.2 AA programmatic semantics, focus management, and status announcements. Every modal must declare `role="dialog"` (or `role="alertdialog"` for destructive confirmation dialogs), `aria-modal="true"`, and an accessible name via `aria-labelledby`, trap `Tab`/`Shift+Tab` focus inside the modal while open, and restore focus to the triggering element upon close. Every notification group must announce messages via ARIA live regions (`role="status"` / `aria-live="polite"` for `info`, `success`, `with-action`; `role="alert"` / `aria-live="assertive"` for `danger`, `error`, `failed`) without stealing keyboard focus, and `persistent` notifications must remain keyboard-dismissible. Form validation errors (`invalid`, `duplicate`, `1Inquiry`) must set `aria-invalid="true"` and associate inline error text via `aria-describedby`. |

## Diagrams

### System context

Screen-reader and keyboard users operate workspace dialogs, notifications, and form validations through the local Life OS workspace, and operate `0Photography`, `1Lightbox`, and `1Inquiry` strictly in the browser on the public static properties without any workspace backend.

![C4 system context for managing focus and announcements](diagrams/c4-context.png)

### Containers

The workspace frontend runs modal focus management, dual ARIA live regions, and form validation binding against outcomes from the loopback workspace host. The public personal site and photography portfolio run modal focus trapping and `1Inquiry` ARIA validation strictly inside static client bundles.

![C4 container view for managing focus and announcements](diagrams/c4-container.png)

### Components

Inside the workspace frontend, `ModalFocusManager`, `ModalSemanticsAdapter`, `FocusTrapSession`, `NotificationRegionController`, `AriaLiveAnnouncer`, and `FormValidationBinder` implement the `L2-066` proposed production policy. Inside the public static frontends, `StaticModalFocusManager` and `StaticInquiryValidationBinder` execute purely client-side with zero backend connectivity.

![C4 component view for managing focus and announcements](diagrams/c4-component.png)

### Class structure

`ModalFocusManager` owns `FocusTrapSession` instances typed by `ModalSemanticRole` and `ModalLifecycleState`. `NotificationRegionController` delegates announcements to `AriaLiveAnnouncer` using `LiveRegionPoliteness` derived from `NotificationSeverity`, and `FormValidationBinder` attaches `FieldErrorBinding` records to invalid inputs.

![Class diagram for managing focus and announcements](diagrams/class-structure.png)

### Behaviour — modal focus trap, alertdialog semantics, and focus restoration

Activating a trigger opens either a standard `role="dialog"` or a destructive `role="alertdialog"` (`delete-bot`), applies `aria-modal="true"` and `aria-labelledby`, sets background `inert`, and wraps `Tab` / `Shift+Tab` between the first and last focusable controls. Closing via Close button or `Escape` restores focus to the original trigger, or falls back safely to `<main>` if the trigger was detached.

![Sequence diagram for modal focus trap and focus restoration](diagrams/sequence-modal-focus-trap-and-restore.png)

### Behaviour — ARIA live-region routing and persistent notification dismissal

Workspace operation results from the loopback host route `info`, `success`, and `with-action` messages to `role="status"` / `aria-live="polite"`, and route `danger`, `error`, and `failed` messages to `role="alert"` / `aria-live="assertive"`, leaving active keyboard focus untouched. A `persistent` notification stays visible until dismissed by keyboard activation.

![Sequence diagram for ARIA live-region announcements](diagrams/sequence-live-region-announcements.png)

### Behaviour — programmatic form validation ARIA bindings (workspace and public `1Inquiry`)

Invalid or duplicate workspace submissions (`add-a-task` or `/new-bot`) and invalid client-side public `1Inquiry` submissions bind `aria-invalid="true"` and `aria-describedby` to each offending field's visible inline error element. On `1Inquiry`, all validation and ARIA binding run purely in the browser with zero workspace backend and zero storage writes.

![Sequence diagram for form validation ARIA bindings](diagrams/sequence-form-validation-aria-binding.png)

## Browser delivery

Use the supplied vector geometry for all three specimens. Keep the internal identity board outside public assets. Bind skip links to focusable main landmarks and trap dialog focus. Check the viewport matrix with Chromium and evaluate contrast against the shared theme tokens.
