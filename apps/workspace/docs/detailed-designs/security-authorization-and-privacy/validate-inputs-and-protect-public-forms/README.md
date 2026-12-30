# Validate inputs and protect public forms

## Overview

Within the `security-authorization-and-privacy` subsystem (`L1-017`), Quinntyne Life OS enforces input validation, zero-storage public form privacy, output encoding, query parameterization, and browser security headers across two completely separate runtime surfaces: the client-only public static websites (`0Contact` on `sAqBkJNBPaXGaqf4D76iVT` and `1Inquiry` on `h4TRcp6wwoWg5vNibS1813`, which have zero workspace backend) and the single-owner local Life OS workspace (`39` routes and `63` dialogs in `kXZogrSDS6AkdxRvcYGnM4`).

Key terms used in this design follow these definitions:

- **client-only inquiry builder** — browser-only JavaScript controller on `1Inquiry` that validates visitor inputs in memory, constructs a percent-encoded `mailto:` URI, writes zero browser storage, and transmits zero HTTP requests
- **clipboard selection fallback** — contact interaction on `0Contact` that copies the displayed email address via the browser Clipboard API (`Copied`) or selects the visible DOM text node (`Selected`) when clipboard permission rejects, reverting to `Copy` after `2500 ms`
- **conditional dialog validation** — workspace form rule where required fields depend on sibling control state, such as `add-repository` enforcing `GitHub URL` only when visibility is `Private` or `Public` (`linked`)
- **context-aware output encoding** — deterministic escaping of user-supplied strings for HTML text, HTML attributes, and RFC 3986 URI query components so untrusted payloads render as inert text

Client-side `0Contact` topic `mailto:` links and clipboard fallback, `1Inquiry` field boundaries and zero-storage `mailto:` draft generation, `add-repository` conditional `GitHub URL` validation, and workspace duplicate checks (`/new-bot`, `/schedule`, `/new-site`) come from the approved designs and local mock baseline. Safeguards marked `[Proposed production policy]` remain proposals for review covering context-aware XSS output encoding, parameterized local database queries, and mandatory `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer` headers on both local workspace and public static HTTP responses.

## Description

The repository currently implements workspace validation states as static HTML mocks and `mock.js` review helpers; all public-site client scripts, workspace validation pipelines, output encoders, parameterized data accessors, and HTTP security header policies are proposed production types.

- **Implemented prototype baseline (`docs/mocks/`)** — `docs/mocks/dialogs/add-repository/{default,linked,invalid,busy,failed}.html`, `docs/mocks/pages/new-bot/{invalid,duplicate}.html`, `docs/mocks/pages/schedule/{invalid,duplicate}.html`, `docs/mocks/pages/new-site/{invalid,duplicate}.html`, `invalid.html` across editable workspace dialogs, and `docs/mocks/assets/mock.js` (toggling `GitHub URL` field visibility when `Repository visibility` equals `Local only`). Public screens `0Contact` (`fKkkmNs27sxMETtwFAdjhP`) and `1Inquiry` (`xcq9paTZXXRP9R1G1AGQs2`) are specified in `docs/specs/L1.md` and `docs/specs/L2.md` with zero server backend.
- **`PublicContactController` (proposed public-site client module, no workspace backend)** — renders pre-encoded `mailto:` links on `0Contact` for exact subjects `Hello, Quinntyne`, `Software consulting`, and `Photography`, invokes `navigator.clipboard.writeText` on `Copy` activation (`Copied`), falls back to `Range` selection of the visible email element (`Selected`) on clipboard rejection, and resets the button label back to `Copy` after `2500 ms` (`L2-061` AC3).
- **`PublicInquiryFormValidator` and `MailtoDraftEncoder` (proposed public-site client modules, no workspace backend)** — validate `1Inquiry` strictly in volatile browser memory (`name` required, trimmed `1..70` chars; `email` required, valid email syntax, no `\r` or `\n`, `<= 120` chars; `sessionType` in `{Portrait, Wedding, Event, Something else}`; `date` optional defaulting to `Flexible`; `notes` required, trimmed `1..380` chars) and build an RFC 3986 percent-encoded `mailto:` URI (`Photography inquiry · <session type>`, body including `Preferred date: Flexible` when omitted) alongside a visible fallback email address while performing zero `localStorage`, `sessionStorage`, `IndexedDB`, cookie, `fetch`, `XHR`, `sendBeacon`, or form `POST` operations (`L2-061` AC1, AC2).
- **`StaticSiteHeaderConfig` (proposed static host header artifact)** — configures static CDN/host HTTP responses for both public websites with `[Proposed production policy]` headers: `Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer` (`L2-061` AC5).
- **`WorkspaceFormValidationController` (proposed workspace frontend helper)** — enforces client-side pre-validation and renders `aria-invalid="true"` plus `aria-describedby` error summaries across the `63` dialogs and `StdForm` pages.
- **`SecurityHeadersMiddleware` (proposed workspace backend HTTP middleware)** — attaches the `[Proposed production policy]` `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer` headers to every local workspace HTTP response (`L2-061` AC5).
- **`WorkspaceInputValidator` and `UniquenessPolicyChecker` (proposed workspace application validators)** — enforce conditional rules (`add-repository` requiring `GitHub URL` when `visibility` is `Private` or `Public` and skipping it for `Local only`, `L2-061` AC4) and case-normalized duplicate checks returning `duplicate` on `/new-bot` (`Choose a unique name.`), `/schedule` (`Choose a different series name.`), and `/new-site`.
- **`ContextOutputEncoder` and `ParameterizedSqliteGateway` (proposed workspace security components)** — implement `[Proposed production policy]` (`L2-061` AC5) by HTML/attribute/URL-encoding untrusted text prior to rendering and executing all workspace persistence and `search-workspace` queries exclusively through bound SQL parameters.

Domain state transitions govern public inquiry validation, contact clipboard feedback, and workspace dialog submission:

- **Public inquiry builder lifecycle (`InquiryDraftState`)** — starts in `Editing` (volatile DOM state only); submitting runs `ValidatingClientSide`: any boundary or CR/LF violation transitions to `InvalidPerField` (`invalid` errors bound per field, zero `mailto:` navigation), whereas valid fields normalize blank `date` to `Flexible` and transition to `MailtoDraftOpened` (handing off the percent-encoded `mailto:` URI to the visitor's local email client with zero storage or network writes).
- **Public contact copy badge lifecycle (`CopyFeedbackState`)** — starts at `Copy`; activating `Copy` enters `Copied` (when Clipboard API resolves) or `Selected` (when Clipboard API rejects and the email text node is selected in the DOM); a `2500 ms` timer transitions either state back to `Copy`.
- **Workspace form validation lifecycle (`WorkspaceFormState`)** — moves from `Editing` to `Validating`: conditional field failure (such as empty `GitHub URL` on `Private` or `Public` in `add-repository`) transitions to `Invalid`; existing entity name collision on `/new-bot`, `/schedule`, or `/new-site` transitions to `Duplicate`; valid inputs pass through `ParameterizedWrite` and `OutputEncodedRender` to `Committed`.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-017`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-061` | `L1-017` | Public contact and inquiry flows (`0Contact`, `1Inquiry`) must operate strictly client-side with zero site storage and zero automatic server transmission. On `0Contact`, `mailto:` links must encode exact subjects `Hello, Quinntyne`, `Software consulting`, and `Photography`, and clipboard copy must display `Copied` on success or select the email text and display `Selected` on fallback, reverting to `Copy` after `2500ms`. On `1Inquiry`, client-side validation must enforce: `name` required, trimmed nonblank, `<= 70` chars; `email` required, valid email syntax, `<= 120` chars; `sessionType` restricted to `Portrait`, `Wedding`, `Event`, or `Something else`; `date` optional defaulting to `Flexible`; and `notes` required, trimmed nonblank, `<= 380` chars. Across all 39 app routes and 63 dialogs, conditional and duplicate validations must be enforced (including `add-repository` requiring a GitHub URL for `Private` and `Public` (`linked`) and not requiring one for `Local only`, and duplicate detection on `/new-bot`, `/schedule`, `/new-site`). **`[Proposed production policy]`** All user-supplied text must be strictly output-encoded (HTML/attribute/URL encoding) to prevent XSS, all local storage queries must be parameterized to prevent injection, and both local and public web responses must enforce `Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`. |

## Diagrams

### System context

Public website visitors interact strictly with static site scripts in their browser and their own local email application (with zero workspace backend), while the workspace owner interacts separately with the local Life OS workspace host.

![C4 system context for validating inputs and protecting public forms](diagrams/c4-context.png)

### Containers

Two disjoint runtime boundaries exist: the Public Static Site host delivers static HTML/JS with CSP, `nosniff`, and `no-referrer` headers for client-only `0Contact` and `1Inquiry` execution, while the Local Life OS Workspace validates dialogs and executes parameterized local queries on loopback.

![C4 container view for validating inputs and protecting public forms](diagrams/c4-container.png)

### Components

On the public static bundle, `PublicInquiryFormValidator`, `MailtoDraftEncoder`, and `PublicContactController` run strictly in the browser without backend dependencies; inside the Local Life OS Workspace, `SecurityHeadersMiddleware`, `WorkspaceInputValidator`, `UniquenessPolicyChecker`, `ContextOutputEncoder`, and `ParameterizedSqliteGateway` enforce OWASP input and output hygiene.

![C4 component view for validating inputs and protecting public forms](diagrams/c4-component.png)

### Class structure

Client-only public types (`InquiryFormInput`, `PublicInquiryFormValidator`, `MailtoDraftEncoder`, `PublicContactController`) remain decoupled from proposed workspace validation and OWASP hygiene types (`AddRepositoryInput`, `WorkspaceInputValidator`, `UniquenessPolicyChecker`, `ContextOutputEncoder`, `ParameterizedSqliteGateway`, `SecurityHeadersPolicy`).

![Class diagram for validating inputs and protecting public forms](diagrams/class-structure.png)

### Behaviour — client-only `1Inquiry` validation, `mailto:` encoding, and `0Contact` clipboard fallback

Running purely in the visitor's browser with zero workspace backend, zero browser storage writes, and zero outbound HTTP requests, `1Inquiry` blocks out-of-range or CR/LF fields with per-field errors, encodes valid inquiries (defaulting blank `date` to `Flexible`) into a header-injection-safe `mailto:` draft, and `0Contact` transitions between `Copied` or `Selected` fallback and `Copy` after `2500 ms` (`L2-061` AC1, AC2, AC3, AC5).

![Sequence diagram for client-only public inquiry and contact interactions](diagrams/sequence-public-inquiry-and-contact.png)

### Behaviour — workspace conditional/duplicate validation, parameterized storage, and OWASP headers

Inside the Life OS workspace, submitting `add-repository` enforces `GitHub URL` conditionally for `Private` and `Public` (`linked`) while allowing blank `GitHub URL` on `Local only`, checks entity uniqueness (`duplicate`), executes parameterized SQL statements, escapes rendered HTML text against XSS, and emits CSP, `nosniff`, and `no-referrer` headers (`L2-061` AC4, AC5).

![Sequence diagram for workspace validation, parameterized queries, and OWASP hygiene](diagrams/sequence-workspace-validation-and-owasp-hygiene.png)


## Local implementation

Apply local server headers and emit static hosting rules. Keep contact and inquiry form processing in the browser. Use text nodes for workspace values and escape exported text. See [verification results](../../../verification.md).
