# Enforce visual accessibility

## Overview

Visual accessibility across Quinntyne Life OS and its public web properties ensures legible colour contrast in light and dark themes, descriptive alternative text for every meaningful photograph, resilient brand typography under browser magnification and text-spacing overrides, and motion restraint for users sensitive to animation. These safeguards apply across all 53 screens, spanning the 39 workspace routes, seven personal website screens, six photography portfolio screens, and the brand identity board (`2Identity`).

This feature sits in the responsive design and accessibility subsystem (`L1-018`) and combines approved visual accessibility standards (contrast ratios, alternative text, and typography scaling) with a **proposed production policy** capping non-essential motion under `prefers-reduced-motion: reduce` at `<= 10ms`.

- **contrast ratio** — WCAG 2.x luminance ratio between foreground and background tokens, requiring `>= 4.5:1` for normal text and `>= 3.0:1` for large text, graphical controls, and focus outlines
- **descriptive alternative text** — non-empty human-readable `alt` description conveying the subject of a meaningful photograph rather than an empty string or raw camera filename
- **decorative icon** — purely ornamental graphic or SVG marked `aria-hidden="true"` or `alt=""` so assistive technologies omit it
- **text-spacing override** — WCAG 1.4.12 stylesheet adjustment increasing line height (`1.5x`), paragraph spacing (`2x`), letter spacing (`0.12x`), and word spacing (`0.16x`)
- **reduced motion** — operating-system and browser preference (`prefers-reduced-motion: reduce`) instructing interfaces to disable or cap non-essential transitions and animations at `<= 10ms`

Contrast and alternative-text checks run inside the local workspace build and release verification pipeline before static exports are written. At runtime, the personal public website and photography portfolio load pre-verified static CSS tokens, pre-verified `alt` attributes, and native browser media queries strictly in the browser with zero workspace backend.

## Description

This vertical slice spans token contrast verification, photographic `alt` metadata enforcement, light/dark theme token application, zoom-safe typography layout, and reduced-motion enforcement. No production application source code exists in the repository yet; every production class below is a **proposed type** contrasted with the **existing static mock baseline and verification script**.

### Existing repository baseline (static mocks and implemented verifier)

- **`.agents/skills/extracting-design-systems/scripts/check_contrast.py` and `assets/contrast-pairs.json`** *(implemented verification tool)* — Python standard-library script that parses `:root`, `[data-theme="..."]`, and `prefers-color-scheme` token blocks from `tokens.css`, composites translucent colours, and checks declared pairs against `4.5:1` and `3.0:1` thresholds. Running against `docs/mocks/assets/tokens.css` passes `108` pairs with `0` failures and `0` unresolved tokens.
- **`docs/mocks/assets/tokens.css`** — defines semantic light and dark colour tokens, `--font-family-sans` (`DM Sans`), `@font-face` declarations for `DM Sans` and `DM Serif Display` with `font-display: swap`, and `@media (prefers-reduced-motion: reduce)` resetting `--duration-fast`, `--duration-base`, `--duration-slow`, and `--duration-deliberate` to `0.01ms`. Known mock gap: `Instrument Serif` (required on public sites per `2Identity` and `L2-067`) is not yet bundled in `docs/mocks/assets/`.
- **`docs/mocks/assets/ui.css`** — enforces `@media (prefers-reduced-motion: reduce)` capping `animation-duration` and `transition-duration` to `0.01ms !important`, disables smooth scroll (`html { scroll-behavior: auto; }`), and applies `overflow-wrap: anywhere` for text-zoom safety.
- **`docs/mocks/pages/photograph/default.html` and `docs/mocks/pages/today/default.html`** — mark decorative Lucide icons with `aria-hidden="true"` and provide descriptive `alt` text on hero imagery (for example, `Mountain lake in warm evening light`). Known mock gap: `/photograph` currently populates `alt="QB_4201.ARW"` (a raw filename placeholder alongside `"Add an image description before publishing."`).

### Proposed production components and types

- **`ContrastAuditGate`** *(proposed)* — local build and release pipeline gate invoking `check_contrast.py` against all light and dark theme token pairs (`>= 4.5:1` for normal text under `18pt` regular or `14pt` bold; `>= 3.0:1` for large text, UI component edges, and focus indicators). A failing or unresolved pair halts static release export and reports the failing token pair and measured ratio.
- **`ImageAltPolicyGuard`** *(proposed)* — domain policy validator active across `/photography`, `/collection`, `/photograph`, `0Photography`, `1SelectedWork`, `1Collections`, `1Gallery`, and `1Lightbox`. It rejects empty, whitespace-only, or raw-filename-only `alt` values before publishing static site assets and verifies that decorative icons declare `aria-hidden="true"` or `alt=""`.
- **`ThemeTokenApplicator`** *(proposed)* — browser runtime module shared by the workspace app and static public sites. It resolves `ThemeName` (`Light` or `Dark`) from explicit `[data-theme]` attribute or `prefers-color-scheme`, sets `color-scheme`, and activates verified semantic colour tokens without losing contrast.
- **`TypographyScalePolicy`** *(proposed)* — CSS token and container sizing contract applying `DM Sans` to workspace UI and `DM Serif Display` plus `Instrument Serif` to public sites (`2Identity`), using `rem` units, flexible container heights (avoiding fixed-pixel clipping), and `font-display: swap` fallbacks so `200%` browser zoom at `1280px` and WCAG 1.4.12 text-spacing overrides produce zero clipping, overlap, or horizontal page overflow.
- **`MotionPreferenceController`** *(proposed; proposed production policy)* — browser observer watching `window.matchMedia('(prefers-reduced-motion: reduce)')` alongside CSS media rules. When `MotionMode` is `Reduced`, it caps non-essential transition and animation durations to `<= 10ms` (`0.01ms` token value), sets `scroll-behavior: auto`, and switches dialog opens, tab changes, and `1Lightbox` frame/zoom updates to instant visual swaps.
- **`StaticReleaseVerificationService` and `PhotoMetadataApi`** *(proposed; workspace loopback backend only)* — local workspace release and photography metadata services that persist edited descriptions (`edit-description`) and run `ContrastAuditGate` and `ImageAltPolicyGuard` before generating static bundles on `/release`. Neither runs on the public websites at runtime.
- **Frontend framework binding and webfont bundling pipeline** — `<TO SUPPLY>` (specifically `Instrument Serif` local `.woff2` asset packaging for static public exports).

### Domain state transitions and failure handling

- **Build-time visual audit states:** `AuditPending` -> `Passed` (all contrast pairs meet `4.5:1` / `3.0:1`, all meaningful photographs carry descriptive non-empty `alt` text, and all decorative icons are hidden from assistive trees). Any contrast deficit transitions to `FailedContrast`; any blank or filename-only photograph `alt` transitions to `MissingAltText`; any undefined CSS variable transitions to `UnresolvedToken`. Any failure state blocks `/release` static output until remediated.
- **Runtime motion preference transitions:** `MotionMode.Standard` transitions to `MotionMode.Reduced` immediately upon OS/browser `prefers-reduced-motion: reduce` activation (and vice versa on `no-preference`), updating CSS custom properties and lightbox animation flags without reloading the page.
- **Zoom, text-spacing, and webfont failure paths:**
  - If a container uses fixed pixel heights or `white-space: nowrap` on body labels, `200%` zoom or WCAG 1.4.12 text spacing triggers clipping or overflow; `TypographyScalePolicy` replaces fixed heights with `min-height` and `flex-wrap: wrap` so text reflows vertically.
  - If `DM Serif Display` or `Instrument Serif` fails to load or stalls on a slow network, `font-display: swap` renders system serif fallback immediately without invisible text or blocked controls.

## Requirements

The feature realizes the following level-2 (L2) requirement. It refines level-1 requirement `L1-018`.

| L2 ID | Refines (L1) | Requirement |
|---|---|---|
| `L2-067` | `L1-018` | Light and dark themes across all 53 screens must satisfy WCAG 2.2 AA contrast verification (`check_contrast.py`): `>= 4.5:1` for normal text (`< 18pt` regular or `< 14pt` bold) and `>= 3.0:1` for large text, graphical UI components, and focus outlines. Every meaningful image across `/photography`, `/collection`, `/photograph`, `0Photography`, `1SelectedWork`, `1Collections`, `1Gallery`, and `1Lightbox` must render descriptive, non-empty `alt` text, while purely decorative icons must use `aria-hidden="true"` or `alt=""`. Brand typography (`DM Sans` for app UI; `DM Serif Display` and `Instrument Serif` for public sites per `2Identity`) must remain legible and unclipped at `200%` browser zoom and under WCAG 1.4.12 text-spacing overrides. **`[Proposed production policy]`** When `prefers-reduced-motion: reduce` is enabled, all non-essential transitions, smooth scroll behaviors, and gallery/zoom animations must be disabled or capped at `<= 10ms`. |

## Diagrams

### System context

The workspace owner authors image descriptions, verifies contrast and `alt` metadata during local builds, and views Life OS in light or dark mode. Public visitors consume pre-verified static personal and photography sites strictly in the browser under their own theme, zoom, text-spacing, and reduced-motion preferences with zero workspace backend.

![C4 system context for enforcing visual accessibility](diagrams/c4-context.png)

### Containers

Contrast auditing (`check_contrast.py`) and `alt`-text gating execute inside the local workspace release verification pipeline before static bundles are exported. Public static sites ship pre-verified CSS tokens, font assets, and `alt` attributes served read-only from a static host with zero workspace API dependency.

![C4 container view for enforcing visual accessibility](diagrams/c4-container.png)

### Components

Inside the local workspace backend, `StaticReleaseVerificationService` invokes `ContrastAuditGate` (`check_contrast.py`) and `ImageAltPolicyGuard` against `PhotoMetadataApi` and `tokens.css`. Inside both the workspace and static public frontends, `ThemeTokenApplicator`, `TypographyScalePolicy`, and `MotionPreferenceController` enforce runtime theming, zoom-safe reflow, and reduced motion.

![C4 component view for enforcing visual accessibility](diagrams/c4-component.png)

### Class structure

`ContrastAuditGate` evaluates `ColorTokenPair` entries against `ContrastThresholdKind` (`4.5:1` / `3.0:1`) and produces `ContrastAuditReport` outcomes (`AuditOutcome`), while `ImageAltPolicyGuard` validates `ImageAltMetadata`. `ThemeTokenApplicator`, `TypographyScalePolicy`, and `MotionPreferenceController` enforce runtime light/dark tokens, zoom resilience, and the proposed reduced-motion policy.

![Class diagram for enforcing visual accessibility](diagrams/class-structure.png)

### Behaviour — build-time contrast and image alternative-text verification gate

Before `/release` writes a local static site bundle, `StaticReleaseVerificationService` runs `check_contrast.py` across all light and dark token pairs and audits every published photograph's `alt` description through `ImageAltPolicyGuard`. Any ratio below threshold or any blank or filename-only `alt` blocks the build and returns an actionable failure report.

![Sequence diagram for contrast and image alternative-text verification gate](diagrams/sequence-contrast-and-alt-verification-gate.png)

### Behaviour — runtime theme selection, 200% zoom, and WCAG 1.4.12 text spacing

Applying light or dark theme tokens updates semantic foreground and background variables across both the workspace app and static public sites (strictly client-side on public sites with zero workspace backend). At `200%` desktop zoom (`1280px`) with WCAG 1.4.12 text spacing applied, containers reflow vertically with zero clipping or horizontal overflow, and `font-display: swap` prevents invisible text if a webfont fails to load.

![Sequence diagram for runtime theme selection, 200% zoom, and WCAG 1.4.12 text spacing](diagrams/sequence-theme-zoom-and-text-spacing.png)

### Behaviour — reduced-motion preference enforcement (proposed production policy)

When `prefers-reduced-motion: reduce` is enabled in the browser or OS, `MotionPreferenceController` transitions to `MotionMode.Reduced`, capping non-essential transition and animation durations to `0.01ms` (`<= 10ms`) and setting `scroll-behavior: auto` across workspace dialogs, tabs, and static `1Lightbox` switches. When `no-preference` is active, standard durations apply.

![Sequence diagram for reduced-motion preference enforcement](diagrams/sequence-reduced-motion-enforcement.png)

## Browser delivery

Use the supplied vector geometry for all three specimens. Keep the internal identity board outside public assets. Bind skip links to focusable main landmarks and trap dialog focus. Check the viewport matrix with Chromium and evaluate contrast against the shared theme tokens.
