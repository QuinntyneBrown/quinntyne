# Coaching public website

## Overview

The Coaching public website (`public-sites/coaching`) presents structured software development and product engineering coaching for aspiring software developers and product engineers as a standalone, static, client-only site built by `public-sites/build.js`.

Key terms used in this slice:

- **coaching track** — one of three structured learning arcs (*Software Developer Foundations*, *Product Engineering & Architecture*, *Career Transition & Interview Readiness*) defining audience fit, focus areas, tangible deliverables, and realistic outcomes with zero fabricated job or placement guarantees
- **session format** — one of three engagement formats (*1:1 Diagnostic & Code Review*, *Ongoing Weekly/Biweekly Mentorship*, *Architecture & Portfolio Sprint*) specifying duration, cadence, preparation notes, and transparent CAD rates or scoped inquiry guidance
- **tailored inquiry builder** — zero-storage client-side validation and `mailto:` URI composer that validates visitor inputs strictly in memory, blocks header injection via `encodeURIComponent` and CR/LF rejection, exposes a visible placeholder fallback address (`coaching@example.org`), and provides clipboard `Copy` with text-selection fallback (`Copied` / `Selected`) and a `2500ms` restarting reset timer

A visitor lands on Overview & Tracks (`home`), compares structured tracks and outcomes, optionally reviews Sessions (`sessions`) while preserving the active track selection, and completes Tailored Inquiry (`inquiry`) with both track and session preselected. Selecting `Open tailored email draft` validates all fields client-side and launches a percent-encoded `mailto:` draft in the visitor's own email application.

This slice realizes capability `L1-020` and journey `J60` (`L2-074`–`L2-077`). No Life OS workspace backend, no online checkout, no HTTP form submission, no external network requests, and zero browser storage (`localStorage`, `sessionStorage`, `IndexedDB`, or cookies) occur at any stage.

## Description

The slice introduces isolated static site modules, reusable token-driven component styles, HTML mocks, and acceptance tests without altering workspace services or adding npm dependencies.

**Owned repository assets:**
- `frontend/projects/components/coaching.css` — token-driven component stylesheet consuming `docs/design-system/tokens/tokens.css` variables (zero raw colour or duration literals) for light and dark themes.
- `docs/mocks/public-sites/coaching/` — five static HTML review states (`default.html`, `sessions.html`, `inquiry.html`, `inquiry-invalid.html`, `inquiry-copied.html`) inspectable at phone (`360px`) and desktop (`1280px`) widths in both themes.
- `public-sites/coaching/content.ts` — configurable sample content defining `defaultCoachingContent` (tracks, outcomes guardrails, session formats, experience levels, and default placeholder address `coaching@example.org`).
- `public-sites/coaching/inquiry.js` — pure client-side validator and `mailto:` URI composer exporting `TRACK_OPTIONS`, `SESSION_OPTIONS`, `EXPERIENCE_LEVEL_OPTIONS`, `DEFAULT_CONTACT_EMAIL`, and `buildCoachingInquiry(fields, address)`.
- `public-sites/coaching/index.tsx` — React 18 SSR/hydration entry point exporting `pages = { home: "home", sessions: "sessions", inquiry: "inquiry" }`, `args`, `argTypes`, and default component `CoachingApp({ start, contactEmail, content })`.
- `public-sites/coaching/index.css` — editorial light/dark responsive stylesheet bundled with `public-sites/shared/base.css` and `public-sites/shared/theme.css`.
- `tests/coaching.test.js` — end-to-end Playwright and unit acceptance test suite tracing to `L2-074`–`L2-077`.

**Validation boundaries enforced by `buildCoachingInquiry`:**
- `name`: required; trimmed length `1..70` characters (blank, whitespace-only, and `>= 71` rejected).
- `email`: required; length `<= 120` characters (`>= 121` rejected); valid email syntax (`/^[^@\s]+@[^@\s]+\.[^@\s]+$/`); zero CR/LF (`\r`, `\n`).
- `track`: required; must match one of the configured `TRACK_OPTIONS` enum values.
- `session`: required; must match one of the configured `SESSION_OPTIONS` enum values.
- `experienceLevel`: required; must match one of the configured `EXPERIENCE_LEVEL_OPTIONS` enum values.
- `goals`: required; trimmed length `1..500` characters (blank, whitespace-only, and `>= 501` rejected).
- `availability`: optional; omitted or whitespace-only normalizes to `Flexible`.

**State transitions and handoffs:**
- Selecting a per-track CTA on `home` updates `selectedTrack` in React component state and transitions directly to `inquiry` with that track preselected.
- Selecting `View sessions` from a track updates `selectedTrack` and navigates to `sessions`, where the active track banner stays visible and editable.
- Selecting any per-session CTA on `sessions` updates `selectedSession`, preserves `selectedTrack`, and navigates to `inquiry` with both selections applied.
- Activating `Copy` on the fallback email writes to `navigator.clipboard.writeText(address)` (`Copied`) or selects the visible email node via `Range` and `Selection` (`Selected`), clears any active timer, and schedules a `2500ms` reset back to `Copy`.
- Production contact email replacement for `coaching@example.org` remains `<TO SUPPLY>` prior to public deployment; Magic Patterns frame authoring is handled separately by the coordinator.

## Requirements

The feature realizes the following level-2 (L2) requirements under parent capability `L1-020` and journey `J60`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-074` | `L1-020` | The coaching overview screen (`home`) shall present at least three structured tracks for aspiring software developers and product engineers with audience fit, focus areas, tangible deliverables, realistic outcomes containing zero fabricated job or placement guarantees, and a per-track CTA that opens the inquiry screen with that track preselected. |
| `L2-075` | `L1-020` | The coaching sessions screen (`sessions`) shall present at least three session formats with duration, cadence, preparation notes, transparent CAD rates or scoped inquiry guidance, and a per-session CTA that opens the inquiry screen with that session selected while preserving the active track selection. |
| `L2-076` | `L1-020` | The tailored coaching inquiry screen (`inquiry`) shall validate `name` (`1..70`), `email` (`<=120`, valid syntax, no CR/LF), `track` enum, `session` enum, `experienceLevel` enum, `goals` (`1..500`), and optional `availability` (defaulting to `Flexible`) strictly on the client, generate a percent-encoded `mailto:<address>?subject=Coaching%20inquiry...&body=...` draft, display a visible fallback `example.org` email with clipboard `Copy` (`Copied`/`Selected` fallback and restarting `2500ms` timer), and enforce zero checkout and zero browser storage. |
| `L2-077` | `L1-020` | All coaching public website screens (`home`, `sessions`, `inquiry`) shall maintain responsive layouts across `320px`–`1280px` viewports with zero horizontal overflow in light and dark themes, full keyboard operability, local-only graphics and assets, configurable sample content, and WCAG 2.1 A/AA automated accessibility compliance. |

## Diagrams

### System context

A prospective coaching client explores tracks and session formats in a standalone static browser site and hands off a prefilled `mailto:` inquiry to their local email client; no workspace server or checkout service is contacted.

![C4 system context for the coaching public website](diagrams/c4-context.png)

### Containers

The static Coaching bundle built with React 18 and esbuild runs strictly inside the visitor's browser with local fonts and inline SVG graphics, communicating only via user-initiated `mailto:` invocation.

![C4 container view for the coaching public website](diagrams/c4-container.png)

### Components

Inside the static Coaching app, `CoachingApp` manages in-memory navigation and active track/session state across `OverviewTracksView`, `SessionsView`, and `InquiryView`, delegating validation and URI encoding to `buildCoachingInquiry` and copy fallback to `FallbackEmailCopy`.

![C4 component view for the coaching public website](diagrams/c4-component.png)

### Class structure

`CoachingApp` composes configurable `CoachingContent`, `CoachingTrack`, and `CoachingSession` structures, passing transient `CoachingInquiryDraft` records into `buildCoachingInquiry` to produce `CoachingInquiryResult`.

![Class structure for the coaching public website](diagrams/class-structure.png)

### Behaviour — track selection through sessions to tailored inquiry

Selecting a track on `home` carries the track into `sessions` or directly into `inquiry`; selecting a session on `sessions` preserves the selected track when opening `inquiry` (`L2-074`, `L2-075`).

![Sequence diagram for track and session preservation into inquiry](diagrams/sequence-track-to-session-to-inquiry.png)

### Behaviour — client-side validation, mailto encoding, and clipboard copy fallback

Submitting the inquiry form enforces strict field boundaries and header-injection encoding with zero storage, while activating `Copy` uses the Clipboard API or DOM selection fallback with a restarting `2500ms` reset timer (`L2-076`, `L2-077`).

![Sequence diagram for inquiry validation and clipboard copy fallback](diagrams/sequence-inquiry-validation-and-copy.png)

## Public runtime

The Coaching screens compile to static HTML, bundled JavaScript, and CSS with local fonts and inline vector visuals. Navigation and track/session preselection remain strictly in memory. No backend endpoint, checkout flow, analytics script, external network call, or browser persistence is used.
