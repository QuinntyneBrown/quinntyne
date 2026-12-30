# Present brand marks

## Overview

Quinntyne Life OS maintains one shared brand specification (`2Identity`, Magic Patterns design `w4PxVUez94HjZe4iigq2xa`, screen ID `nHrvfNxsZp8ReLz9zCrbkj`) governing mark geometry and clear space across the Life OS workspace app (`kXZogrSDS6AkdxRvcYGnM4`), the public personal website (`sAqBkJNBPaXGaqf4D76iVT`), and the public photography portfolio (`h4TRcp6wwoWg5vNibS1813`). The board serves strictly as an internal reference specification and never ships as a public website route.

Key terms used in this slice:

- **brand identity board** — internal specimen view (`2Identity`) displaying the three approved Quinntyne brand mark variants across light and dark surfaces with explicit clear-space overlays
- **clear-space exclusion zone** — unobstructed margin of at least `16 px` around all four sides of any rendered brand mark, paired on `2Identity` with the quarter-symbol (`0.25x`) proportional scale guide

The three approved variants are the **`Q` lockup** (geometric `Q` emblem paired horizontally with the wordmark), the **standalone `Q` symbol**, and the **`Quinntyne` wordmark**. Every rendered mark across the identity board, workspace app, and public sites maintains at least `16 px` of unobstructed clear space on all four sides, and `2Identity` overlays the quarter-symbol (`0.25x`) proportional scale guide.

This feature belongs to the `brand-identity` subsystem (`L1-015`). Static SVG geometry and clear-space tokens are packaged at build time into both the workspace app and the public static sites, so neither public website calls a workspace backend at runtime.

## Description

No production brand-component library or standalone `2Identity` HTML specimen exists in the repository yet. The design separates implemented mock assets from proposed types.

**Implemented repository assets (current baseline):**
- Inline SVG `Q` symbol (`viewBox="0 0 64 64"`, two `<path>` shapes using `fill="currentColor"`) and `Quinntyne` wordmark (`viewBox="0 0 224 64"`, `role="img"`, `aria-label="Quinntyne"`) embedded across all 39 workspace mock pages under `docs/mocks/pages/*/*.html`.
- `docs/mocks/assets/ui.css` — `.brand`, `.detail-1`, and `.detail-2` rules positioning the lockup flex gap (`--life-5_8125px`) and preventing SVG shrink (`flex-shrink: 0`).
- `docs/mocks/assets/tokens.css` — light and dark semantic surface and foreground colour tokens used for specimen contrast.

**Proposed design types (not yet implemented in code):**
- **`IdentityBoardView`** *(proposed)* — internal-only specification screen rendering six specimen panels (three `BrandMarkVariant` forms × two `SpecimenTheme` backgrounds: `Light` and `Dark`), each overlaid with a `ClearSpaceGuide` showing the `>= 16 px` exclusion zone and `0.25x` quarter-symbol reference scale. It reflows cleanly across XS (`< 576 px`) through XL (`>= 1200 px`) without horizontal overflow, aspect-ratio distortion, or clipped guides.
- **`BrandMarkRenderer`** *(proposed)* — reusable SVG mark renderer consumed by `IdentityBoardView`, the Life OS app header, and static site templates. It binds `fill="currentColor"`, preserves canonical `viewBox` aspect ratios (`64x64` for `StandaloneSymbol`, `224x64` for `Wordmark`, and composite lockup proportions), and enforces `min-padding >= 16 px` (`ClearSpaceRule`).
- **`BrandMarkAsset`** *(proposed)* — immutable value object carrying `variant`, `viewBox`, `svgPaths`, `accessibleLabel`, `naturalWidth`, and `naturalHeight`.
- **`ClearSpaceRule`** *(proposed)* — value object holding `minClearSpacePx` (`16`) and `referenceScaleRatio` (`0.25`, quarter-symbol height).
- **`BrandMarkAuditService`** *(proposed)* — build-time and layout verification service inspecting rendered bounding boxes across XS–XL viewports and checking static site release manifests to confirm `2Identity` is excluded from public routes.
- **`BrandMarkVariant`** *(proposed)* — enumeration of approved marks: `QLockup`, `StandaloneSymbol`, and `Wordmark`.
- **`SpecimenTheme`** *(proposed)* — enumeration of specimen surfaces: `Light` and `Dark`.
- **`ClearSpaceAuditStatus`** *(proposed)* — enumeration of verification outcomes: `Compliant`, `ClearSpaceViolation`, `AspectRatioDistorted`, and `PublicRouteLeak`.

**Domain state transitions and failure handling:**
- Loading `2Identity` constructs all six `(BrandMarkVariant, SpecimenTheme)` specimens and evaluates `ClearSpaceRule`, transitioning `Unverified -> Compliant` when all four sides measure `>= 16 px` and `viewBox` proportions remain intact across XS–XL.
- If a container clips padding below `16 px` or stretches SVG width/height disproportionately, `BrandMarkAuditService` transitions to `ClearSpaceViolation` or `AspectRatioDistorted` and fails verification before release.
- During static site export for `www.quinton.com` or `photography.quinton.com`, `BrandMarkAuditService` checks the output route manifest; if any `2Identity` route appears in a public build, it transitions to `PublicRouteLeak` and blocks export.
- The standalone `2Identity` HTML specimen file path inside the internal docs workspace remains `<TO SUPPLY>`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-055` | `L1-015` | The brand identity board (`2Identity`) must define and display the Quinntyne `Q` lockup, standalone `Q` symbol, and `Quinntyne` wordmark in approved light and dark renderings with explicit clear-space rules. |

## Diagrams

### System context

The workspace owner and design verifier consult the internal Brand Identity Board (`2Identity`) to govern brand marks shared across the Life OS workspace app and the two public static websites, without exposing `2Identity` as a public route.

![C4 system context for presenting brand marks](diagrams/c4-context.png)

### Containers

The internal identity board renders specimens from the shared brand SVG and token package, which also compiles static mark assets into the Life OS workspace app and the offline public site build pipeline.

![C4 container view for presenting brand marks](diagrams/c4-container.png)

### Components

Inside the internal identity specification surface, `IdentityBoardView` composes `BrandMarkRenderer` and `BrandMarkAuditService` against the shared brand SVG definitions and `ClearSpaceRule`.

![C4 component view for presenting brand marks](diagrams/c4-component.png)

### Class structure

`IdentityBoardView` uses `BrandMarkRenderer` and `BrandMarkAuditService`, which operate on `BrandMarkAsset`, `ClearSpaceRule`, `BrandMarkVariant`, `SpecimenTheme`, and `ClearSpaceAuditStatus`.

![Class diagram for presenting brand marks](diagrams/class-structure.png)

### Behaviour — render light and dark brand specimens with clear-space guides

`IdentityBoardView` renders all three approved mark variants (`QLockup`, `StandaloneSymbol`, `Wordmark`) across both light and dark specimens with `>= 16 px` unobstructed clear space and the `0.25x` quarter-symbol guide across XS–XL viewports (`L2-055`).

![Sequence diagram for rendering brand identity specimens](diagrams/sequence-render-identity-specimens.png)

### Behaviour — clear-space violation detection and public-route exclusion audit

`BrandMarkAuditService` detects any `< 16 px` clear-space clipping or aspect-ratio distortion and verifies that `2Identity` is omitted from every public static site bundle (`L2-055`).

![Sequence diagram for clear-space audit and route exclusion](diagrams/sequence-clear-space-audit-and-route-exclusion.png)

## Browser delivery

Use the supplied vector geometry for all three specimens. Keep the internal identity board outside public assets. Bind skip links to focusable main landmarks and trap dialog focus. Check the viewport matrix with Chromium and evaluate contrast against the shared theme tokens.
