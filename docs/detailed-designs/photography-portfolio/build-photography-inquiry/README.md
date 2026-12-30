# Build photography inquiry

## Overview

The photography portfolio inquiry screen (`1Inquiry`, Magic Patterns design `h4TRcp6wwoWg5vNibS1813`, screen ID `xcq9paTZXXRP9R1G1AGQs2`) enables prospective clients to compose a structured session inquiry strictly in the browser and launch a prefilled draft in their local email application.

Key terms used in this slice:

- **client-side inquiry builder** — zero-storage form workflow on `1Inquiry` that validates visitor fields in memory, composes a percent-encoded `mailto:` URI, and displays a visible fallback email address
- **header-injection guard** — strict `encodeURIComponent` parameter encoding and CR/LF rejection preventing user input from injecting extra `mailto:` headers (`cc`, `bcc`, `subject`, `body`)

Visitors supply a name, reply email, session type, optional preferred date, and project notes. When all fields pass validation, selecting `Open email draft` invokes the operating system or browser `mailto:` handler with subject `Photography inquiry · <session type>` and a structured body containing every entered value (substituting `Flexible` when date is omitted or whitespace-only). The visitor reviews and sends the message in their own email application.

This feature belongs to the `photography-portfolio` subsystem (`L1-014`). No Life OS workspace backend, no HTTP `POST` form endpoint, no `fetch`/`XHR`/`sendBeacon` telemetry, and no writes to `localStorage`, `sessionStorage`, `IndexedDB`, or cookies occur at any stage of typing, validation failure, or draft generation.

## Description

No production inquiry builder code exists in the repository yet. The design separates implemented mock assets from proposed runtime types.

**Implemented repository assets (current baseline):**
- `docs/mocks/pages/preview/page-inquiry.html` and `docs/mocks/pages/page-editor/page-inquiry.html` — workspace preview and editor frames confirming the `Inquiry` route on `photography.quinton.com`.
- `docs/mocks/pages/release/default.html` — workspace release manifest confirming `Inquiry` compiles to static HTML and explicitly excludes customer information and the local API.
- `docs/mocks/assets/tokens.css` and `docs/mocks/assets/ui.css` — form field, `.field__error`, `[aria-invalid="true"]`, focus ring, and WCAG AA light/dark colour tokens.

**Proposed runtime types (not yet implemented in code):**
- **`InquiryPage`** *(proposed)* — static form controller for `1Inquiry`. It holds form state strictly in transient in-memory variables, displays the visible fallback email address, escapes all rendered DOM text against XSS, and applies `[Proposed production policy]` `aria-invalid="true"` and `aria-describedby` bindings on invalid inputs.
- **`InquiryValidator`** *(proposed)* — pure client-side validator enforcing exact field rules:
  - `name`: required; trimmed length `1..70` characters (blank, whitespace-only, and `>= 71` rejected).
  - `email`: required; length `<= 120` characters (`>= 121` rejected); valid email syntax; zero CR/LF (`\r`, `\n`).
  - `sessionType`: required `SessionType` enum; strictly one of `Portrait`, `Wedding`, `Event`, or `Something else`.
  - `date`: optional; omitted or whitespace-only normalizes to `Flexible`.
  - `notes`: required; trimmed length `1..380` characters (blank, whitespace-only, and `>= 381` rejected).
- **`MailtoDraftBuilder`** *(proposed)* — pure URI composer building `mailto:<fallbackEmail>?subject=<encoded>&body=<encoded>` using `encodeURIComponent` on every parameter value so reserved characters (`&`, `?`, `%`, `=`, quotes, newlines) cannot inject extra `mailto:` headers (`cc`, `bcc`, `subject`, `body`).
- **`MailClientLauncher`** *(proposed)* — browser handoff wrapper invoking the generated `mailto:` URI locally without network requests or browser storage writes.
- **`InquiryDraft`** *(proposed)* — transient in-memory value object holding `name`, `email`, `sessionType`, `preferredDate`, and `notes`.
- **`InquiryValidationResult`** *(proposed)* — value object holding `isValid` and per-field error map (`name`, `email`, `sessionType`, `notes`).
- **`SessionType`** *(proposed)* — enumeration of allowed session kinds: `Portrait`, `Wedding`, `Event`, and `SomethingElse` (rendered as `Something else`).
- **`InquiryFormState`** *(proposed)* — enumeration of transient form states: `Pristine`, `Editing`, `Invalid`, `DraftReady`, and `MailClientInvoked`.

**Domain state transitions and failure handling:**
- Typing transitions `Pristine -> Editing` strictly in memory; zero browser storage APIs are called.
- Selecting `Open email draft` runs `InquiryValidator.Validate(draft)`:
  - Any boundary violation (`name` empty or `71` chars; `email` empty, malformed, containing `\r`/`\n`, or `121` chars; unlisted `sessionType`; `notes` empty or `381` chars) transitions `Editing -> Invalid`, renders per-field errors (`[Proposed production policy]` linked via `aria-invalid` and `aria-describedby`), retains in-memory input, and generates zero `mailto:` URI.
  - Passing validation transitions `Editing -> DraftReady -> MailClientInvoked`, normalizes blank `date` to `Flexible`, builds the percent-encoded `mailto:` URI addressed to the configured fallback address (`<TO SUPPLY>`), and invokes the visitor's local email client.
- If the visitor's device has no configured `mailto:` handler, the visible fallback email address on `1Inquiry` allows direct manual contact without data loss or server fallback.
- The final production photographer email address for `fallbackEmail` remains `<TO SUPPLY>`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-053` | `L1-014` | The photography portfolio inquiry screen (`1Inquiry`) must validate all inquiry fields strictly on the client, build an encoded `mailto:` draft containing all fields with a visible email fallback, and enforce zero site storage or server transmission. |
| `L2-054` | `L1-014` | All six photography portfolio screens must maintain responsive layouts across XS–XL viewports, complete keyboard and screen-reader accessibility, WCAG AA light/dark contrast, and smooth non-shifting media transitions. |

## Diagrams

### System context

A visitor composes an inquiry strictly in the browser on the static Photography Portfolio site and hands off an encoded `mailto:` draft to their own external email client; no workspace backend or server form endpoint exists.

![C4 system context for building a photography inquiry](diagrams/c4-context.png)

### Containers

The static portfolio web app validates fields and constructs the `mailto:` URI client-side with zero cookies, zero browser storage writes, and zero HTTP form submissions.

![C4 container view for building a photography inquiry](diagrams/c4-container.png)

### Components

Inside the static portfolio web app, `InquiryPage` orchestrates `InquiryValidator`, `MailtoDraftBuilder`, and `MailClientLauncher` to validate boundaries, prevent header injection, and open the visitor's email app.

![C4 component view for building a photography inquiry](diagrams/c4-component.png)

### Class structure

`InquiryPage` delegates validation to `InquiryValidator` and URI encoding to `MailtoDraftBuilder`, using `InquiryDraft`, `InquiryValidationResult`, `SessionType`, and `InquiryFormState`.

![Class diagram for building a photography inquiry](diagrams/class-structure.png)

### Behaviour — validate inquiry and launch encoded mailto draft

Valid inputs normalize omitted dates to `Flexible`, percent-encode all parameters to block `mailto:` header injection, confirm zero storage and zero HTTP requests, and launch the visitor's email client (`L2-053`, `L2-054`).

![Sequence diagram for building an encoded mailto inquiry draft](diagrams/sequence-build-mailto-draft.png)

### Behaviour — boundary validation failure, XSS escaping, and fallback email

Out-of-bounds or malformed inputs block `mailto:` generation, attach per-field errors (`[Proposed production policy]` `aria-invalid` and `aria-describedby`), escape HTML-special strings in DOM text, and keep the fallback email visible (`L2-053`, `L2-054`).

![Sequence diagram for validation failure and XSS defense on inquiry](diagrams/sequence-validation-failure-and-xss-defense.png)

## Public runtime

Build the supplied Magic Patterns screens as isolated, client-only static assets with local images and fonts. Navigation uses in-memory state. The rendered HTML snapshots also serve as phone and desktop mocks in both color schemes. No private service, analytics or browser persistence is required.
