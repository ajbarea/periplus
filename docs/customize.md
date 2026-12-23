# Customize

Periplus is built to fork. The trip's content lives in a `TRIP` config block near the top of the app's `<script>` in `app/index.html`.

## Two ways to edit
- **In the browser.** Tap **Edit** on the live app: change the trip's text in place, add, remove, or reorder entries, whole weeks, and checklist groups, and reorder or hide whole sections. It saves to your device. **Export** copies the whole trip as JSON; **Reset** restores the original.
- **In source, to fork.** Edit the `TRIP` data below, commit to `main`, and the site and app redeploy. The first time, enable workflows in your fork's **Actions** tab and set **Settings → Pages → Source** to **GitHub Actions**.

To start from a trip you edited in the browser, **Export** it, paste the JSON over the `{ … }` in `const TRIP = { … };`, and delete the `TRIP.… = …;` data statements below it, from `TRIP.meta` to `TRIP.packing`. They run later, so any you leave in replaces what you pasted.

## What's in TRIP
One config object drives the structured content. In the source it is written in pieces: `const TRIP` holds the two directories, and a `TRIP.… =` statement further down adds each other part.

- `TRIP.title` / `TRIP.subtitle`: the hero heading
- `TRIP.meta`: the trip's `start` and `end` dates and its `destination`, which drive the calendar's range, the countdown and the "today" widget (the built-in values are in `DEFAULT_META`). The sample writes its dates as `day(1)` to `day(28)`, counted from a start that follows today's date; write real dates such as `"2027-06-05"` in yours
- `TRIP.overview`: the at-a-glance KV cards
- `TRIP.intel`: the color-coded "critical intel" cards
- `TRIP.calendar`: the calendar, with `weekNotes` plus dated `events`; every event renders as an "add to calendar" link (Google Calendar or Apple, user-toggle)
- `TRIP.weeks`: the week-by-week plan (the current week auto-expands)
- `TRIP.arrival` / `TRIP.dayOne`: the arrival-drive and Day-1 hour-by-hour timelines
- `TRIP.anchors`: the multi-night trip anchors
- `TRIP.venue`: venue logistics (commute, host, dress code)
- `TRIP.pretrip` / `TRIP.packing`: the collapsible setup and packing checklists (an array of sections `{ id, title, items }`, where items are `{ id, label }`)
- `TRIP.food` / `TRIP.outdoor`: the searchable directories (each entry has a `maps` field for its Directions link)
- `TRIP.contacts`: the key-contacts grid
- `TRIP.layout`: the section order and which sections are hidden; the app sets it, and an export carries it

Most are arrays of plain objects (`title` / `subtitle` are strings; `meta`, `venue`, `calendar` and `layout` are objects). Add, remove, or edit entries and the page re-renders. No build, no framework, no backend.

## Example
```js
TRIP.food = [
  {
    name: "Your Spot",
    cat: "sandwich",                 // matches the filter chips
    meta: "Sandwich · Your City",
    note: "What to order.",
    text: "search keywords",         // what search matches
    maps: "Your Spot, 123 Main St, Your City, ST", // Directions destination
  },
  // ...
];
```

## Tap-to-navigate and add-to-calendar
Every directory spot has a **Directions** link and every calendar event an **Add to calendar** link. Each has its own Google/Apple toggle, set once and stored locally: a spot's `maps` field drives Google or Apple Maps, and the calendar event's date/title/location drive a Google Calendar deep-link or an offline-generated Apple/ICS download. Nothing leaves the device until the visitor taps a link.
