import { test, expect } from '@playwright/test';
import { useFixedTrip } from './helpers.js';

// Full-trip portability: trip dates + destination live in TRIP.meta, so an
// exported trip round-trips its calendar range and live status — import authors an
// arbitrary trip, not just restores this one's content. Like now-card.spec.js, the
// "now" widgets read new Date() at eval time, so the clock is fixed BEFORE navigation
// and the tz pinned to Eastern (EDT -04:00) for determinism on any CI box.
test.use({ timezoneId: 'America/New_York' });

// Open the export modal, set TRIP.meta to `meta` in the JSON, and load it (no reload).
async function importMeta(page, meta) {
  await page.locator('#edit-toggle').click();
  await page.locator('#edit-export').click();
  await page.evaluate((m) => {
    const ta = document.getElementById('edit-json');
    const t = JSON.parse(ta.value);
    t.meta = m;
    ta.value = JSON.stringify(t);
  }, meta);
  await page.locator('#edit-import').click();
}

test('export carries the trip dates + destination (meta) for a portable fork', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-06T12:00:00-05:00'));   // a Wednesday in the sample's week 2
  await page.goto('/');
  await page.locator('#edit-toggle').click();
  await page.locator('#edit-export').click();
  const meta = await page.evaluate(() => JSON.parse(document.getElementById('edit-json').value).meta);
  expect(meta).toEqual({ start: '2026-12-27', end: '2027-01-23', destination: 'San Antonio' });
});

test('imported trip dates re-derive the live status chip without a reload', async ({ page }) => {
  await useFixedTrip(page);
  await page.clock.setFixedTime(new Date('2027-05-26T12:00:00-04:00'));
  await page.goto('/');
  await expect(page.locator('#status-chip')).toHaveText('T-11 days to Porto'); // loaded trip: pre-trip
  await importMeta(page, { start: '2027-05-21', end: '2027-07-16', destination: 'Lisbon' });
  // 2027-05-26 is day 6 of the imported 57-day range — the chip must flip to live.
  await expect(page.locator('#status-chip')).toHaveText('Day 6 of 57');
});

test('imported trip dates re-derive the now-card without a reload', async ({ page }) => {
  await useFixedTrip(page);
  await page.clock.setFixedTime(new Date('2027-05-26T12:00:00-04:00'));
  await page.goto('/');
  await expect(page.locator('#now-card')).not.toHaveClass(/is-live/); // loaded trip: pre-trip
  await importMeta(page, { start: '2027-05-21', end: '2027-07-16', destination: 'Lisbon' });
  await expect(page.locator('#now-card')).toHaveClass(/is-live/);
  await expect(page.locator('#now-label')).toContainText('Day 6 of 57');
});

test('imported destination appears in the pre-trip status chip', async ({ page }) => {
  await useFixedTrip(page);
  await page.clock.setFixedTime(new Date('2027-05-26T12:00:00-04:00'));
  await page.goto('/');
  await importMeta(page, { start: '2027-06-10', end: '2027-06-20', destination: 'Lisbon' });
  await expect(page.locator('#status-chip')).toContainText('to Lisbon');
});

test('a trip with no meta takes its dates from its own weeks and events (back-compat)', async ({ page }) => {
  // An export made before `TRIP.meta` existed has none. It must not borrow the sample's dates.
  await page.clock.setFixedTime(new Date('2027-06-21T12:00:00-04:00'));
  await page.goto('/');
  await page.locator('#edit-toggle').click();
  await page.locator('#edit-export').click();
  await page.evaluate(() => {
    const ta = document.getElementById('edit-json');
    const t = JSON.parse(ta.value);
    delete t.meta;
    t.title = 'No-Meta Trip';
    t.weeks = [{ n: 1, start: '2027-06-06', end: '2027-06-13', dates: '', title: 'One', tag: 'rest', tagLabel: 'Rest', items: ['x'] }];
    t.calendar = { events: [{ date: '2027-07-31', cls: 'travel', tag: 'Home', title: 'Home', loc: '', note: '' }] };
    ta.value = JSON.stringify(t);
  });
  await page.locator('#edit-import').click();
  await expect(page.locator('#hero-title')).toHaveText('No-Meta Trip');
  await expect(page.locator('#status-chip')).toHaveText('Day 16 of 56');
});

test('an imported trip shows nothing of the sample where it has no content', async ({ page }) => {
  await page.goto('/');
  await page.locator('#edit-toggle').click();
  await page.locator('#edit-export').click();
  await page.locator('#edit-json').fill(JSON.stringify({ title: 'Bare Trip' }));
  await page.locator('#edit-import').click();
  await expect(page.locator('#hero-title')).toHaveText('Bare Trip');
  for (const id of ['hero-sub', 'kv-grid', 'intel-grid', 'cal-agenda', 'venue-card', 'anchors-grid', 'weeks-list', 'food-grid', 'outdoor-grid', 'arrival-timeline', 'dayone-timeline', 'pretrip-list', 'packing-list', 'contacts-grid']) {
    expect((await page.locator('#' + id).textContent()).trim(), id).toBe('');
  }
});
