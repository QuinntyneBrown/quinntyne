# Toronto Event Discovery (`public-sites/events`)

**Slice:** 124 · **Requirements:** `L1-023`, `L2-086`, `L2-087`, `L2-088`, `L2-089` · **Journey:** `J63`
**Owner paths:** `public-sites/events/*`, `tests/events.test.js`, `src/components/events.css`, `docs/mocks/*`, `docs/detailed-designs/README.md`

## 1. Overview

`public-sites/events` is a standalone, static, client-only Toronto event discovery web application (**Quinntyne · Toronto Events**) built with React 18 and esbuild through the existing `public-sites/build.js` pipeline. Visitors explore curated, verified real Toronto events across concerts, exhibitions, festivals, theatre, and seasonal outdoor programs, filter them in real time by keyword, category, `America/Toronto` date window, and CAD pricing tier, inspect full event details, save favourites locally, and follow validated `https://` links directly to official organizer box offices.

Key invariants:

- **Original Quinntyne branding:** Warm stone-paper palette, vermilion/forest accents, `DM Serif Display` / `Instrument Serif` / `DM Sans` / `DM Mono`, Quinntyne geometric `Q` mark. Zero third-party aggregator branding or scraped assets.
- **Static & offline-first runtime:** Zero runtime HTTP requests (`connect-src 'none'`), zero on-site checkout or payment forms, all imagery and vector poster graphics bundled locally (`../images/*.webp` and inline/data-URI SVG).
- **Explicit `America/Toronto` calendar computation:** Every displayed Toronto date and every date filter bucket (`All dates`, `Today`, `This week`, `This weekend`, `This month`, `Upcoming`) derives calendar dates through `Intl.DateTimeFormat` with `timeZone: "America/Toronto"`, preventing UTC/local-browser midnight drift.
- **Strict external booking URL validation:** Organizer booking links are parsed with `new URL(raw)` and rendered as external links (`target="_blank" rel="noopener noreferrer"`) only when `protocol === "https:"` and a valid hostname exists; invalid or non-HTTPS URLs are safely blocked from rendering as active links.
- **Resilient saved-events persistence:** Saved event IDs persist under `localStorage["quinntyne.toronto-events.saved.v1"]` after hydration, wrapped in defensive `try/catch` guards with JSON validation so restricted storage, quota errors, or malformed data gracefully fall back to in-memory session state without crashing.

## 2. Requirements Traceability

| ID | Parent | Scope in Slice 124 |
| --- | --- | --- |
| `L1-023` | Epic 120 | Standalone public Toronto event discovery site under Quinntyne branding |
| `L2-086` | `L1-023` | Curated, verifiable real Toronto event catalog with featured showcase, configurable sample content, local visuals, and organizer verification metadata (`verifiedDate`) |
| `L2-087` | `L1-023` | Live keyword search, category pills with live counts, explicit `America/Toronto` date buckets (`All dates`, `Today`, `This week`, `This weekend`, `This month`, `Upcoming`), and CAD price buckets (`All prices`, `Free`, `Under $35 CAD`, `$35–$75 CAD`, `$75+ CAD`) plus empty-state recovery |
| `L2-088` | `L1-023` | Event Detail screen displaying venue, street address, neighbourhood, `America/Toronto` schedule, CAD pricing, highlights, verified date, and validated `https://` official organizer link (`target="_blank" rel="noopener noreferrer"`) with zero on-site checkout |
| `L2-089` | `L1-023` | Saved events shortlist persisted in `localStorage` with resilient fallback, live nav count badge, save/unsave toggles across showcase/grid/detail/saved screens, keyboard accessibility, and responsive light/dark themes |

## 3. Architecture & Public Site Contract

`public-sites/events/index.tsx` adheres to the existing portfolio public-site contract consumed by `public-sites/build.js`:

```ts
export const viewport = "web";
export const pages = {
  home: "home",
  detail: "detail",
  saved: "saved",
  about: "about",
} as const;

export default function TorontoEvents(props: TorontoEventsProps): React.ReactElement;
```

- **SSR & Hydration parity:** `build.js` executes `renderToString(<App start={start} />)` in Node and hydrates in the browser via `hydrateRoot`. Initial state never reads `window` or `localStorage` during render; `localStorage` saved IDs hydrate inside `useEffect`, and `America/Toronto` calendar date formatting uses deterministic `Intl.DateTimeFormat(..., { timeZone: "America/Toronto" })` formatting so server and browser HTML match cleanly.
- **Configurable sample content:** `TorontoEventsProps` accepts optional `{ start, events, config, now, initialEventId }` overrides (with exported `defaultEvents` and `defaultConfig`, contact placeholder `events@example.org`) so hosts, previews, or tests can inject alternate event catalogs, branding copy, or a fixed reference timestamp.

### Module Decomposition (`public-sites/events/`)

| File | Responsibility |
| --- | --- |
| `index.tsx` | Public-site entry point exporting `pages`, `viewport`, `defaultEvents`, `defaultConfig`, and default `TorontoEvents` component |
| `data.ts` | Type definitions (`TorontoEvent`, `EventCategory`, `DateFilterBucket`, `PriceFilterBucket`, `SiteConfig`), verified 12-event Toronto seed dataset (`verifiedDate: "2026-12-29"`), `isSafeExternalBookingUrl`, and `filterEvents` pure pipeline |
| `torontoDate.ts` | Explicit `America/Toronto` timezone utilities (`getTorontoTodayIso`, `formatTorontoTodayLabel`, `formatIsoDateToronto`, `matchesTorontoDateBucket`, `getNextOccurrenceLabel`) using `Intl.DateTimeFormat` with `timeZone: "America/Toronto"` |
| `storage.ts` | Resilient `localStorage` read/write helpers (`SAVED_STORAGE_KEY`, `readSavedIds`, `writeSavedIds`) with corruption filtering and silent fallback to in-memory state when storage throws |
| `artwork.ts` | Original local Toronto venue/event poster SVG generator (`createEventPosterUri`) returning CSP-safe `data:image/svg+xml` illustrations tailored to each venue/event + local Toronto skyline webp helper |
| `index.css` | Site styles extending `shared/base.css` and `shared/theme.css` with design-system tokens, responsive layout (`320px`–`1280px+`), light/dark support, focus rings, and reduced-motion safeguards |

## 4. `America/Toronto` Date & CAD Price Filter Semantics

### Date Buckets (`America/Toronto`)

Let `todayIso` be `YYYY-MM-DD` extracted via `Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" })`.

An event either specifies discrete `occurrenceDates: string[]` (e.g., Saturday nights for *DJ Skate Nights* or first Wednesdays for AGO *First Wednesday Night Free*) or a continuous inclusive date range `[startDate, endDate]`.

- **`All dates`**: matches every event.
- **`Today`**: matches if `todayIso` is in `occurrenceDates` or `startDate <= todayIso && endDate >= todayIso`.
- **`This week`**: matches any event overlapping `[todayIso, addDays(todayIso, 6)]` (the 7-day Toronto window starting today).
- **`This weekend`**: computes Toronto's current/upcoming weekend window (Fri–Sun if today is Friday; Sat–Sun if today is Mon–Thu or Saturday; Sun if today is Sunday) and matches events overlapping that window.
- **`This month`**: matches events overlapping `[todayIso, lastDayOfMonth(todayIso)]` in Toronto's current `YYYY-MM`.
- **`Upcoming`**: matches events with at least one occurrence `>= todayIso` or `endDate >= todayIso`.

### CAD Price Buckets

- **`All prices`**: matches every event.
- **`Free`**: matches events where `isFree === true` (e.g. *DJ Skate Nights*, *First Wednesday Night Free*, *KUUMBA 2027*).
- **`Under $35 CAD`**: matches events where `priceMinCad !== null && priceMinCad < 35` (includes free events and *$30 CAD* admission such as AGO *Future Geographies*).
- **`$35–$75 CAD`**: matches events whose published CAD range `[priceMinCad, priceMaxCad ?? priceMinCad]` overlaps `[35, 75]`.
- **`$75+ CAD`**: matches events whose published CAD range has `(priceMaxCad ?? priceMinCad) >= 75`.

Events whose official box office lists dynamic tiers without a single published dollar range store `priceMinCad: null, priceMaxCad: null` and display `"Ticketed (box office, CAD)"` honestly without fabricated prices.

## 5. Accessibility, Security & Visual Verification

- **Keyboard navigation:** Skip-to-content link (`#main`), single `<h1>` per screen, logical focus order, visible `:focus-visible` rings, `Escape` closes mobile menu drawer or returns from Event Detail to Discover, `ArrowLeft` / `ArrowRight` cycles the Featured Showcase, `aria-pressed` on category pills and save buttons, `aria-current="page"` on active navigation items, and `aria-live="polite"` result announcements.
- **Responsive & themes:** Verified across `320px`, `360px`, `576px`, `768px`, `992px`, `1200px`, and `1280px` in both `light` and `dark` color schemes with zero horizontal overflow (`scrollWidth <= innerWidth`) and WCAG AA contrast.
- **Security & CSP:** Complies strictly with `public-sites/build.js` `_headers` (`connect-src 'none'; img-src 'self' data:; form-action 'none'`). External booking links enforce `https://` protocol validation plus `target="_blank" rel="noopener noreferrer"`.
- **Contact placeholder:** Uses `events@example.org` exclusively.

## Theme changes

Apply foreground, background and border colours in the same frame. Interpolating button colours while the page background switches immediately makes controls hard to read. Keep transforms independent of theme colours.

## Search input placeholder parity (Issue 125)

`.ev-input::placeholder` explicitly declares `opacity: 1` and `color: color-mix(in oklab, currentcolor 50%, transparent)` to match the approved Magic Patterns design (`k4a2GTP29x8mJ3UXtTp9gB` / `ea2GjajqAHJ33eyiNtwXFP`) rather than relying on Chromium's non-adaptive default `#757575` placeholder colour in dark and light themes.

## HTML mock component parity and WCAG AA contrast (Issue 126)

`src/components/events.css` removes `opacity: 0.85` from `.ev-pill__count` (restoring full `>= 4.5:1` WCAG AA contrast on active vermilion category pills in light mode) and applies the same theme-adaptive `.ev-input::placeholder` rule, covered across all 6 mocks in `tests/events.test.js`.

### Issue 127 - Keyboard return

Escape and Back must restore the original event button after the list remounts, including the featured action. Store a stable control identifier across unmounts and focus after React commits the destination. Direct loads have no opener. Reuse existing focus rings and layouts. No new visual state or token.

Issue 128. Set the mobile viewport and theme on the browser context before navigating so Chromium paints the page in the capture configuration. Open the drawer, wait for fonts, and preserve native caret styling on the unfocused search field. Compare consecutive full-page PNGs and compare two viewport captures against the same rectangle of the full page. Keep both original archives immutable.
Issue 128 archive validation. Read only the fixed drawer filenames and their corresponding frozen.json entries. Check SHA-256 and the recorded target dimensions before comparing decoded RGBA pixels. Report both theme counts in one failure. No UI, mock or token changes.
Issue 128. Await the fonts and every current image decode, then allow the browser to paint before taking each screenshot. Propagate decode failures. Never discard or retry an unequal frame.
Use Chromium --disable-partial-raster only for the drawer comparison. This requests complete tile repaints while retaining the native scale, screenshot dimensions and pixel assertions.
