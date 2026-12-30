# Isolate workspace and public runtimes

## Overview

Within the `security-authorization-and-privacy` subsystem (`L1-017`), Quinntyne Life OS enforces a strict architectural boundary between the single-owner private workspace (`39` app routes, `63` dialogs, and `39` notification groups in design `kXZogrSDS6AkdxRvcYGnM4`) and the two public static properties (`7` personal website screens in `sAqBkJNBPaXGaqf4D76iVT` and `6` photography portfolio screens in `h4TRcp6wwoWg5vNibS1813`). The brand identity board (`2Identity`, `w4PxVUez94HjZe4iigq2xa`) serves as an internal visual specification and never ships as a public route.

Key terms used in this design follow these definitions:

- **loopback accountless host** — default local execution mode in which the workspace server binds exclusively to `127.0.0.1` and `::1` and serves the owner without account registration or login
- **DNS rebinding guard** — request filter that rejects non-loopback `Host` headers and cross-origin mutating `Origin` headers before any application handler executes
- **remote opt-in host mode** — owner-enabled non-loopback deployment mode governed by TLS 1.3+, multi-factor owner authentication, bounded session cookies, and failed-login lockout
- **public static bundle** — standalone set of pre-rendered HTML, CSS, JavaScript, and public media files served from a static host without any workspace backend, credentials, or server-side form endpoints

Default loopback operation (`Private host · Loopback only · Ready` on `/health`) and static release separation (`/release` and `/history`) come from the approved design and local mock baseline. Safeguards marked `[Proposed production policy]` remain proposals for review covering `Host` and `Origin` header rejection, TLS 1.3+ transport, WebAuthn passkey or Argon2id password plus TOTP multi-factor authentication, hardened session timeouts, `15 min` authentication lockouts, and automated static bundle boundary verification.

## Description

The repository currently contains static HTML workspace mocks and specifications; all runtime listeners, header guards, authentication handlers, and bundle verifiers are proposed production types.

- **Implemented prototype baseline (`docs/mocks/`)** — `docs/mocks/pages/health/default.html` (illustrating `Private host · Loopback only · Ready` and `Local system · No account required`), `docs/mocks/pages/release/default.html` (illustrating `Output · releases/photography.quinton.com/r001/public` and `Excluded · Chat, private notes, source files, GPS, customer information and the local API.`), and `docs/mocks/pages/history/default.html` (illustrating local static output separation). Public screens (`0Home`..`0Contact` and `1SelectedWork`..`1Inquiry`) and `2Identity` are catalogued in `docs/specs/L1.md` and `docs/specs/L2.md` from Magic Patterns project `uwT8UHtBcehYdA5D3TC411`.
- **`ListenerBindingBootstrap` (proposed backend host bootstrap)** — inspects `HostRuntimeConfig` at process startup; in default local mode it binds sockets exclusively to `127.0.0.1` and `::1` (`L2-058` AC1) and refuses startup if non-loopback binding is requested without TLS 1.3+ certificates and configured owner authentication credentials.
- **`LoopbackHostOriginGuardMiddleware` (proposed backend HTTP/IPC middleware)** — enforces `[Proposed production policy]` on every local workspace request by validating the `Host` header against loopback literals (`127.0.0.1`, `[::1]`, `localhost` mapped strictly to loopback) and rejecting any mutating request carrying a missing or cross-origin `Origin` header with HTTP `403 Forbidden` and zero state mutation (`L2-058` AC2).
- **`WorkspaceShellClient` (proposed workspace frontend)** — loads `/today` directly without login prompts when connected to the loopback accountless host, and presents the owner authentication challenge view when connecting to an opt-in remote/LAN host returning HTTP `401`.
- **`RemoteOwnerAuthController` and `AuthenticateOwnerCommandHandler` (proposed backend auth components)** — implement `[Proposed production policy]` for non-loopback mode (`L2-058` AC3), verifying either a WebAuthn passkey assertion or an Argon2id password hash paired with a TOTP second factor, and issuing `HttpOnly; Secure; SameSite=Strict` session cookies.
- **`SessionPolicyGuardMiddleware` and `OwnerSession` (proposed domain and middleware types)** — enforce `[Proposed production policy]` session lifetimes (`<= 30 min` idle timeout and `<= 12 hr` absolute timeout) across all `39` app routes and workspace API endpoints, returning HTTP `401 Unauthorized` whenever a remote request lacks an active session.
- **`LoginAttemptLockoutTracker` (proposed domain service)** — counts consecutive failed authentication attempts within a rolling `15 min` window under `[Proposed production policy]`; upon reaching `5` consecutive failures, it transitions the lockout state to `LockedOut` for `15 min` and rejects subsequent login requests with HTTP `429 Too Many Requests` (`L2-058` AC3).
- **`StaticBundleIsolationVerifier` (proposed build verification component)** — scans generated static site trees during `/release` builds before marking a build complete, failing the build if any output file contains workspace `/api/` URLs, private identifiers, cookie setters, authentication routes, server-side form endpoints, or the `2Identity` route (`L2-058` AC4).
- **Public static delivery (`0Home`..`0Contact`, `1SelectedWork`..`1Inquiry`)** — runs as pure static assets on an independent static host or CDN with zero network path, credential, or runtime coupling to the Life OS workspace backend.

Domain state transitions govern host exposure, remote session lifecycle, and login rate limiting:

- **Host exposure mode (`HostExposureMode`)** — defaults to `LoopbackAccountless` (`127.0.0.1` / `::1` only, accountless owner access to `/today`..`/health`); transitions to `RemoteTlsMfaEnabled` only when the owner explicitly enables non-loopback hosting with valid TLS 1.3+ and MFA material.
- **Remote owner session lifecycle (`OwnerSessionState`)** — begins at `Unauthenticated` (every app route or API call returns HTTP `401`); primary credential verification advances to `AwaitingTOTP` (for Argon2id flow) or directly to `Active` (for user-verified WebAuthn passkey + MFA policy); `Active` refreshes `lastActivityAt` on valid requests until `now - lastActivityAt > 30 min` (`IdleExpired`) or `now - issuedAt > 12 hr` (`AbsoluteExpired`), either of which revokes the session back to `Unauthenticated`.
- **Failed-authentication lockout lifecycle (`AuthLockoutState`)** — tracks `failureCount` in `Open` (`0..4` failures within `15 min`); a fifth consecutive failure transitions the tracker to `LockedOut` (`lockedUntil = now + 15 min`), causing all login attempts to fail immediately with HTTP `429` until the `15 min` timer elapses and resets `Open`.
- **Static build isolation check (`BundleIsolationState`)** — moves a staged static build from `UnverifiedFiles` to `VerifiedIsolatedBundle` when zero forbidden tokens or workspace endpoints exist, or `QuarantinedViolation` if any workspace URL, credential, cookie, auth route, or `2Identity` artifact is detected.

## Requirements

The feature realizes the following level-2 (L2) requirement, which refines `L1-017`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-058` | `L1-017` | The system must maintain strict runtime and network separation between the single-owner Life OS local workspace (39 app routes) and the public static properties (13 screens across the personal site and photography portfolio). By default, the Life OS workspace runs accountless on the owner's machine bound exclusively to loopback (`127.0.0.1` and `::1`). **`[Proposed production policy]`** Local API/IPC endpoints must reject non-loopback `Host`/`Origin` headers to prevent DNS rebinding and cross-site request forgery (CSRF). If the owner explicitly enables remote/LAN production hosting beyond loopback, the runtime must enforce TLS 1.3+, owner authentication (WebAuthn passkey or Argon2id password plus TOTP MFA), `HttpOnly; Secure; SameSite=Strict` session cookies with `<= 30 min` idle timeout and `<= 12 hr` absolute timeout, and temporary lockout (`15 min`) after `5` consecutive failed authentication attempts. Public static builds must contain zero workspace API credentials, internal routes, or server-side form endpoints. |

## Diagrams

### System context

The workspace owner accesses the private Life OS host locally on loopback (or via opt-in remote TLS 1.3+ with MFA), whereas public visitors browse standalone static site bundles hosted on a public static CDN with zero runtime connection to the Life OS workspace.

![C4 system context for isolating workspace and public runtimes](diagrams/c4-context.png)

### Containers

The Life OS workspace containers bind to loopback by default behind host/origin and session guards, while `/release` exports sanitized static bundles that deploy to an isolated static file host without any workspace backend API or database.

![C4 container view for isolating workspace and public runtimes](diagrams/c4-container.png)

### Components

Inside the Local Workspace API, `ListenerBindingBootstrap`, `LoopbackHostOriginGuardMiddleware`, `SessionPolicyGuardMiddleware`, `RemoteOwnerAuthController`, `LoginAttemptLockoutTracker`, and `StaticBundleIsolationVerifier` enforce network, authentication, and build-output isolation.

![C4 component view for isolating workspace and public runtimes](diagrams/c4-component.png)

### Class structure

`HostRuntimeConfig` governs socket binding and exposure mode, while `LoopbackHostOriginGuardMiddleware`, `AuthenticateOwnerCommandHandler`, `OwnerSession`, `LoginAttemptLockoutTracker`, and `StaticBundleIsolationVerifier` model the proposed runtime security types.

![Class diagram for isolating workspace and public runtimes](diagrams/class-structure.png)

### Behaviour — loopback accountless startup, Host/Origin guard, and static bundle verification

In default local mode, the workspace binds solely to `127.0.0.1` and `::1`, serves `/today` without login, rejects non-loopback `Host` or cross-origin `Origin` requests with HTTP `403` and zero state change, and verifies during static release generation that public builds contain zero workspace URLs, credentials, cookies, auth endpoints, or `2Identity` routes (`L2-058` AC1, AC2, AC4).

![Sequence diagram for loopback startup, Host/Origin rejection, and static bundle isolation](diagrams/sequence-loopback-and-host-origin-guard.png)

### Behaviour — opt-in remote TLS 1.3+ MFA authentication, session timeouts, and lockout

When remote/LAN mode is explicitly enabled under `[Proposed production policy]`, unauthenticated requests receive HTTP `401`, valid WebAuthn or Argon2id plus TOTP credentials establish an `HttpOnly; Secure; SameSite=Strict` session bounded by `30 min` idle and `12 hr` absolute timeouts, and `5` failed login attempts within `15 min` trigger a `15 min` HTTP `429` lockout (`L2-058` AC3).

![Sequence diagram for opt-in remote MFA authentication and failed-login lockout](diagrams/sequence-remote-mfa-auth-and-lockout.png)

## Local host implementation (001)

Node HTTP listeners share one port on the two loopback addresses. Check the exact authority and browser origin before dispatch, require an origin for writes, and refuse cross-site requests. Only explicitly registered assets and routes are served. Close both listeners if startup fails.

## Optional remote mode (062)

An explicit startup command selects one TLS 1.3 endpoint with supplied certificate and key. Provision a random owner password and TOTP seed locally and persist a password hash and seed in the OS keyring. Authorize every request with a strict session cookie. Reject replayed time steps and throttle consecutive failures. No remote listener runs in default mode.
