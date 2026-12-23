# Periplus Roadmap

Periplus is a fork-it-yourself, offline-first travel-itinerary PWA. **Edit mode** lets you change the trip's text with zero code, add, remove, and reorder cards, list items, _and_ whole weeks / checklist groups, and reorder or hide whole sections — then **export or import** the whole trip as JSON to back it up or share it (saved on-device); the `TRIP` block in `app/index.html` remains the source for forking. The north star: full no-code authoring — add, remove, and rename the top-level page sections too.

## Now (shipped)

- **Single source of truth** — every section's content renders from the `TRIP` object (section headings, intros, the Day 1 bag and the heat rule are still static HTML): directories, calendar, timelines, intel, checklists, venue, contacts. Edit one block, redeploy, it's your trip.
- **Tap-to-navigate** (Google/Apple Maps) and **add-to-calendar** (Google/Apple) on every relevant item.
- Installable, offline-first, prints clean.

## Next: no-code editing — remaining structure

Editing fields, cards, list items, whole weeks and checklist groups, JSON import, full-trip portability, and reordering or hiding whole sections all shipped. Remaining:

- **Sections** — add, delete, rename, and pick a type for the top-level page sections. The section scaffold is static HTML, so this is the biggest remaining piece (each section becomes a data-driven block).
- **Drag-reorder** — optional enhancement layered on the buttons. WCAG 2.2 SC 2.5.7 requires the single-pointer alternative regardless, so the buttons stay either way.

Dates and destination live in `TRIP.meta`, so an import can author an arbitrary trip. Deeper now-card prose customization (per-string overrides) was intentionally **not** built: a forker edits the source `TRIP`, so "data-driven" here means dates / day-counts / destination derive from the model, not a string-template engine (YAGNI).

## Later (ideas)

- Multiple saved trips + a trip switcher.
- Share a trip via URL or a single JSON file.
- BYOK AI helper (bring-your-own Claude key) for "plan my week" / suggestions — deferred until there's a clean offline-friendly story.
- Theme/accent customization inside the editor.
- **Embedded offline maps — accepted 2026-05-27.** Navigation today is tap-to-open Google/Apple Maps, which needs signal — exactly what fails in the dead zones the app targets. A true in-app offline map (single-file **PMTiles** vector tiles + **MapLibre GL**, no API key, OPFS-stored) closes that gap. This is a **knowingly-accepted exception to the zero-dependency / single-file ethos** (adds `maplibre-gl` + a multi-MB regional tile extract) — scoped deliberately, not a default, and not started without an explicit go. research(2026-05): docs.protomaps.com/pmtiles/maplibre, github.com/makinacorpus/maplibre-offline-pmtiles.

## Invariants

- **Saved data belongs to the trip it was made on.** Edits are stored as differences over the built-in `TRIP`. Before replacing the built-in trip again, raise the version in `KEYS` (`app/index.html`) and `LAST_OLD_BUILD` (`app/sw.js`), and extend `tests/saved-data.spec.js`, so an installed copy keeps its own trip.
- **Internal docs live in `planning/`, never `docs/`.** Zensical publishes _everything_ under `docs/` onto the public site — a near-leak of the spec/plan was caught at ship time. Design notes, specs, and plans stay in `planning/` (outside the build).
- **Zero-dependency, no-build.** The app is a single `app/index.html` with all trip data in the `TRIP` block; forking = edit that block. Features stay vanilla (no-code editing shipped without adding a runtime dep) — weigh any library hard against this.
- **Service worker scoped to `/app/`** so it never hijacks docs-site navigations (Option-A topology: docs at the Pages root, PWA at `/app/`).
