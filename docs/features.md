# Features

Periplus is a single-page progressive web app served as static files. Everything below runs from one HTML file.

## Offline-first
Open it once with a connection and a service worker caches the whole itinerary. After that it loads instantly and works with no signal: airplane mode, mountain passes, the dead zones along your route.

## Installable
On iOS (Safari → Share → **Add to Home Screen**) or Android, Periplus installs to your home screen with its own icon and launches full-screen, no browser chrome.

## Light & dark
The app follows your phone's light or dark appearance automatically. A top-bar toggle cycles **Auto** (follow the system), **Light**, and **Dark**, and remembers your choice on the device. Printing stays light either way, so a paper copy is clean.

## Tap-to-navigate
Every spot in the food and outdoor directories has a **Directions** link that opens your maps app. A toggle lets you pick **Google** or **Apple** Maps, and your choice is remembered.

## Add to calendar
Every event in the calendar is an **Add to calendar** link. The calendar has its own Google/Apple toggle, which decides whether the link opens a pre-filled Google Calendar event or downloads an Apple/ICS file generated on-device, so it works offline too.

## Searchable directories
Filter food by type (sandwiches, BBQ, breakfast, sweet) or the outdoors by category (parks, hikes, beaches, museums), or search by name. Filtering is instant and shows a live count of how many spots match. Each directory carries its own Google/Apple directions toggle.

## Live "today" widget
A status chip counts down to your trip, then tracks which day you're on and what's coming next, reading from the calendar's events. The sample trip's dates move with today's date, so you always see it mid-trip; your first edit fixes them in place.

## Persistent checklists
Pre-trip prep and packing checklists remember what you've ticked off, saved locally on your device.

## Edit in the browser
Tap **Edit** and the trip's text becomes editable, and changes apply at once. Change it in place, and add, remove, or reorder entries: food and outdoor spots, intel, contacts, trip anchors, the plans inside each week, checklist items, timeline steps, and whole weeks or checklist groups. Changes save to your device and survive a reload; **Reset** restores the built-in itinerary. An update to the built-in sample never overwrites a trip you changed. If your trip cannot be carried over by itself, for example because the device is full, a note offers to show it.

Trip dates, calendar events and a spot's Directions destination are not editable in place: change them in the exported JSON and import it. Section headings are part of the page's HTML, so they change in your fork.

## Show, hide, and reorder sections
In edit mode, **Sections** lists the twelve sections below the header; move them up or down, or hide the ones you don't need. Hidden sections keep their content. The app starts with only the calendar, the week-by-week plan and the two directories showing; the checklists, timelines, intel, venue, trip anchors and contacts are there to switch on.

## Export and import
**Export** copies your whole trip as JSON to back up or share; **Import** pastes one back in. That exported JSON holds the same `TRIP` data a fork uses, so you can plan a trip visually, export it, and [put it in your own fork](customize.md#two-ways-to-edit) to make it permanent. It all happens on-device, with no upload.
