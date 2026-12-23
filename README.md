<div align="center">

<img src="docs/assets/og.jpg" width="800" alt="A dashed route across a dark contour map, from a blue pin to an amber one">

# Periplus

**An offline-first, installable travel-itinerary planner you can fork for your own multi-week trip.**

[![Tests](https://github.com/ajbarea/periplus/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/ajbarea/periplus/actions/workflows/test.yml)
[![Docs](https://github.com/ajbarea/periplus/actions/workflows/docs.yml/badge.svg?branch=main)](https://github.com/ajbarea/periplus/actions/workflows/docs.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[**Live planner →**](https://ajbarea.github.io/periplus/app/) &nbsp;·&nbsp; [**Docs →**](https://ajbarea.github.io/periplus/)

</div>

A *periplus* was the ancient mariner's itinerary, a written log of ports and landmarks along a voyage. This one is a progressive web app: install it to your home screen and the whole itinerary works offline, in the dead zones where cell coverage drops. The live demo is a sample trip: a letterpress month in Texas, with invented people and real places, always in its second week.

## What it does
- **Works offline.** Open it once on signal and a service worker caches everything; after that it runs in airplane mode.
- **Installs like an app.** Add to Home Screen on iOS or Android: full-screen, its own icon.
- **Light & dark.** Follows your phone's appearance, with an in-app Auto / Light / Dark toggle.
- **Tap to navigate.** Every spot in the food and outdoor directories opens in Google or Apple Maps (your choice, remembered).
- **Searchable directories** with a live match count, a live "today" widget, and persistent checklists.
- **Edit in the browser.** Tap **Edit** to change the trip's text, add, reorder, or remove entries, and reorder or hide whole sections; export the trip as JSON to back up, share, or fork.
- **One file.** The whole app is a single `index.html` of plain HTML, CSS, and JavaScript.

## Make it yours
The trip's content lives in a `TRIP` config block in [`app/index.html`](app/index.html): overview, the food and outdoor directories, intel, trip anchors, the week-by-week plan, and contacts. Edit it in source and redeploy, or edit it live (tap **Edit**) and export the JSON. See [Customize](https://ajbarea.github.io/periplus/customize/).

## Develop
```bash
# The app (static, no build) — serve and test
npm install
npx playwright install chromium
npm run lint                                  # Biome: the app logs warnings and errors only
npm test                                      # Playwright e2e: offline, directions, editing, render
python3 -m http.server 5173 --directory app   # preview at http://localhost:5173

# The docs site (Zensical)
uv sync
uv run zensical serve                         # preview the docs
```

## How it's hosted
A single GitHub Pages deployment via [`.github/workflows/docs.yml`](.github/workflows/docs.yml): the Zensical docs build to the site root, and the app is placed at [`/app/`](https://ajbarea.github.io/periplus/app/) with its service worker scoped there so it never interferes with the docs.

## License
[MIT](LICENSE) © 2026 AJ Barea
