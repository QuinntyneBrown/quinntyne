# Toronto Events HTML Mocks (Slice 124)

Static HTML mocks for `public-sites/events` (`L1-023`, `L2-086`–`L2-089`, `J63`).

All mocks consume `docs/design-system/tokens/tokens.css` and `frontend/projects/components/events.css` and support both light and dark themes (`?theme=light`, `?theme=dark`, or `prefers-color-scheme`) at phone (`360px`) through desktop (`1280px`) viewports.

## States

| State | File | Traces to |
| --- | --- | --- |
| Discovery home | `default.html` | `L1-023`, `L2-086`, `L2-087`, `L2-088`, `L2-089` |
| Filtered results | `filtered.html` | `L1-023`, `L2-086`, `L2-087` |
| No-results empty state | `empty.html` | `L1-023`, `L2-087` |
| Event detail | `detail.html` | `L1-023`, `L2-088`, `L2-089` |
| Saved events | `saved.html` | `L1-023`, `L2-089` |
| About & curation | `about.html` | `L1-023`, `L2-086`, `L2-088` |

## Review notes

- Shared `docs/mocks/manifest.json` and `docs/mocks/index.html` are intentionally untouched in this slice patch so the coordinator can integrate across slices without merge conflicts.
- Contact placeholders exclusively use `events@example.org`.
