# Periplus: implementation scratchpad

The current slice and the next step. The long view is in [ROADMAP.md](./ROADMAP.md), design
history in [`planning/`](./planning/), and finished work in git and the merged pull requests.

## In flight

Nothing open.

## Next

- **Sections, the rest of no-code editing.** Whole sections can be reordered and hidden
  (Edit, then Sections). Adding, deleting and renaming a section is not built: each section's
  scaffold is static HTML in `app/index.html`, so it first has to become a data-driven block.
  Of the no-code items left, this one touches the most code.
- **Offline maps (PMTiles + MapLibre).** Accepted on 2026-05-27 for after the demo trip, which
  ended on 2026-07-25 (`TRIP.meta`). It breaks the zero-dependency rule on purpose: it adds
  `maplibre-gl` and a regional tile extract. Not started, and it does not start
  without an explicit go to break that rule. The approach and its sources are in ROADMAP,
  Later.

## Verify

- `make test` for the app, `npm run lint` for its logging rule, `make build` for the docs site.
- `make zizmor` and `make actionlint` after a change under `.github/workflows/`.
- Every change under `app/` bumps `CACHE` in `app/sw.js`.
