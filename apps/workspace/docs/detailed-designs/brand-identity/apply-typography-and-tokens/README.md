# Apply typography and tokens

## Overview

Quinntyne Life OS shares one visual token and typography architecture (`2Identity`, Magic Patterns design `w4PxVUez94HjZe4iigq2xa`, screen ID `nHrvfNxsZp8ReLz9zCrbkj`) across all 53 screens: the 39 Life OS workspace app routes (`kXZogrSDS6AkdxRvcYGnM4`), the 7 personal public website screens (`sAqBkJNBPaXGaqf4D76iVT`), the 6 public photography portfolio screens (`h4TRcp6wwoWg5vNibS1813`), and the internal identity board (`w4PxVUez94HjZe4iigq2xa`).

Key terms used in this slice:

- **cross-property design token system** — shared CSS custom-property palette and semantic light/dark colour contract consumed across the workspace app, public websites, and identity board
- **property typography pairing** — designated font assignment binding `DM Sans` to workspace app UI and pairing `DM Serif Display` headings with `Instrument Serif` accents across public websites

Each property binds its designated type pairing: the Life OS workspace app resolves primary UI typography to `DM Sans`, while both public websites resolve headings and display typography to `DM Serif Display` and public serif accents to `Instrument Serif`. All four properties consume one shared light and dark colour token sheet verified against WCAG AA contrast thresholds (`>= 4.5:1` for normal text; `>= 3.0:1` for large text and UI components). Under **`[Proposed production policy]`**, webfont loading failure or slow network conditions fall back to stable system font stacks with `font-display: swap`, preventing invisible text and keeping local interactive controls unblocked.

This feature belongs to the `brand-identity` subsystem (`L1-015`). Public static websites consume compiled static CSS token sheets and self-hosted font files directly from their static bundles with no Life OS workspace backend at runtime.

## Description

The repository contains implemented mock CSS tokens, two of the three self-hosted font files, and the automated contrast verification script; cross-property token compilation and the third font asset remain proposed or pending.

**Implemented repository assets (current baseline):**
- `docs/mocks/assets/tokens.css` — three-tier CSS custom properties (primitive `--palette-*`/`--font-*`, semantic `--color-*`/`--text-*`/`--space-*`, light `:root` and `[data-theme="dark"]` plus `@media (prefers-color-scheme: dark)`), `@font-face` rules for `DM Sans` (`font-display: swap`) and `DM Serif Display` (`font-display: swap`), and `prefers-reduced-motion` / `prefers-contrast` / `forced-colors` overrides.
- `docs/mocks/assets/dm-sans-latin-wght-normal.woff2` and `docs/mocks/assets/dm-serif-display-latin-400-normal.woff2` — bundled self-hosted webfonts with licenses in `docs/mocks/assets/`.
- `docs/mocks/assets/ui.css` and `docs/mocks/assets/mock.js` — workspace typography rules (`.q` resolving to `"DM Sans", Arial, sans-serif`; `.q h1, .q .ser` resolving to `"DM Serif Display", Georgia, serif`) and theme attribute toggling (`data-theme="light"` / `data-theme="dark"`).
- `.agents/skills/extracting-design-systems/scripts/check_contrast.py` and `.agents/skills/extracting-design-systems/assets/contrast-pairs.json` — automated WCAG AA contrast checker verifying 108 light/dark token pairs (`108 passed, 0 failed, 0 unresolved` on the current `docs/mocks/assets/tokens.css`).

**Proposed design types and gaps (not yet implemented in code):**
- **`PropertyTypographyProfile`** *(proposed)* — value object binding a `PropertyKind` (`LifeOsWorkspace`, `PublicPersonalSite`, `PublicPhotographyPortfolio`, `BrandIdentityBoard`) to its `uiFontFamily`, `displayFontFamily`, `serifAccentFontFamily`, and ordered fallback stack (`ui-sans-serif, system-ui, sans-serif` or `Georgia, serif`).
- **`DesignTokenThemeController`** *(proposed)* — client-side theme resolver applying `data-theme="light"` or `data-theme="dark"` (or following OS `prefers-color-scheme`), updating `color-scheme`, and exposing semantic token resolution across any of the 53 screens without backend calls.
- **`WebfontSwapGuard`** *(proposed — `[Proposed production policy]`)* — font-loading monitor ensuring every `@font-face` declares `font-display: swap`, tracking `FontLoadState` (`FallbackActive -> WebfontSwapped | FallbackRetained`), and ensuring interactive controls initialize immediately without waiting on font downloads.
- **`TokenContrastAuditor`** *(proposed wrapper around implemented `check_contrast.py`)* — build-time gate running `check_contrast.py` against the compiled token sheet and `contrast-pairs.json`, returning `ContrastAuditState` (`Passed` or `Failed`) and blocking release if any light or dark pair falls below `4.5:1` (normal text) or `3.0:1` (large text and UI components).
- **`PropertyKind`** *(proposed)* — enumeration: `LifeOsWorkspace`, `PublicPersonalSite`, `PublicPhotographyPortfolio`, and `BrandIdentityBoard`.
- **`TokenThemeState`** *(proposed)* — enumeration: `Light`, `Dark`, and `OsPreference`.
- **`FontLoadState`** *(proposed)* — enumeration: `FallbackActive`, `WebfontSwapped`, and `FallbackRetained`.
- **`ContrastAuditState`** *(proposed)* — enumeration: `Unverified`, `Passed`, and `Failed`.
- **Gap:** `Instrument Serif` `.woff2` webfont binary, license file, and `@font-face` declaration are absent from `docs/mocks/assets/` and remain `<TO SUPPLY>`.

**Domain state transitions and failure handling:**
- On page load, `DesignTokenThemeController` resolves `TokenThemeState` (`OsPreference -> Light | Dark`) from explicit preference or OS media query, while `WebfontSwapGuard` starts in `FallbackActive`.
- Under `[Proposed production policy]`, if the self-hosted `.woff2` loads within the swap window, `FontLoadState` transitions `FallbackActive -> WebfontSwapped` without invisible text (`FOIT`); if network latency or a missing font file prevents loading, `FontLoadState` transitions `FallbackActive -> FallbackRetained` and keeps metric-compatible fallback fonts active without blocking pointer or keyboard interactions.
- At build/verification time, `TokenContrastAuditor` transitions `Unverified -> Passed` only when 100% of pairs pass WCAG AA thresholds; any contrast failure transitions `Unverified -> Failed` and emits the failing token pair and measured ratio.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-056` | `L1-015` | The system must apply the defined typography pairings and shared light/dark colour tokens consistently across the Life OS workspace app (`kXZogrSDS6AkdxRvcYGnM4`), the personal public website (`sAqBkJNBPaXGaqf4D76iVT`), the photography portfolio (`h4TRcp6wwoWg5vNibS1813`), and the identity board (`w4PxVUez94HjZe4iigq2xa`). |

## Diagrams

### System context

Visitors and the workspace owner interact with the four Quinntyne properties, all governed by one shared typography and design-token specification verified offline before release; public websites stay static with no workspace backend.

![C4 system context for applying typography and design tokens](diagrams/c4-context.png)

### Containers

The shared token and font package compiles static CSS and `.woff2` assets into the Life OS workspace app, the two public static sites, and the internal identity board, while the contrast auditor validates every light and dark pair offline.

![C4 container view for applying typography and design tokens](diagrams/c4-container.png)

### Components

Inside each property frontend, `DesignTokenThemeController` and `WebfontSwapGuard` apply the property's `PropertyTypographyProfile` and semantic tokens, while `TokenContrastAuditor` runs `check_contrast.py` at build time.

![C4 component view for applying typography and design tokens](diagrams/c4-component.png)

### Class structure

`DesignTokenThemeController` consumes `PropertyTypographyProfile` and tracks `TokenThemeState`; `WebfontSwapGuard` tracks `FontLoadState` (`[Proposed production policy]`); `TokenContrastAuditor` evaluates `ContrastPairRule` records and produces `ContrastAuditState`.

![Class diagram for applying typography and design tokens](diagrams/class-structure.png)

### Behaviour — resolve property typography pairing and light/dark tokens

Opening any of the 53 screens resolves the property's `PropertyTypographyProfile` (`DM Sans` for Life OS workspace; `DM Serif Display` and `Instrument Serif` for public sites), activates shared light/dark semantic tokens, and swaps webfonts cleanly via `[Proposed production policy]` `font-display: swap` (`L2-056`).

![Sequence diagram for resolving property typography and colour tokens](diagrams/sequence-resolve-property-theme-and-fonts.png)

### Behaviour — webfont failure fallback and WCAG AA contrast audit gate

Under `[Proposed production policy]`, slow or failed webfont loads retain readable fallback stacks without blocking controls; offline, `TokenContrastAuditor` executes `check_contrast.py` across all light and dark token pairs and blocks release on any WCAG AA regression (`L2-056`).

![Sequence diagram for webfont fallback and contrast audit](diagrams/sequence-webfont-fallback-and-contrast-audit.png)

## Browser delivery

Use the supplied vector geometry for all three specimens. Keep the internal identity board outside public assets. Bind skip links to focusable main landmarks and trap dialog focus. Check the viewport matrix with Chromium and evaluate contrast against the shared theme tokens.
