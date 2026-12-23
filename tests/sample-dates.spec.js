import { test, expect } from '@playwright/test';

// The sample trip's dates follow today's date, so the live demo never reads as over, until a
// visitor edits it: from then on the dates are theirs and stay put.
test.use({ timezoneId: 'America/New_York' });

const meta = (page) => page.evaluate(() => window.TRIP.meta);

for (const [name, iso, start, day] of [
  ['a Monday', '2027-01-04T00:05:00-05:00', '2026-12-27', 9],
  ['a Sunday night', '2027-01-10T23:55:00-05:00', '2026-12-27', 15],
  ['a leap day', '2028-02-29T12:00:00-05:00', '2028-02-20', 10],
  ['just after the clocks go forward', '2027-03-14T03:30:00-04:00', '2027-02-28', 15],
  ['the Monday after the clocks go forward', '2027-03-15T00:10:00-04:00', '2027-03-07', 9],
]) {
  test(`the sample is live in week 2 on ${name}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(iso));
    await page.goto('/');
    expect((await meta(page)).start).toBe(start);
    await expect(page.locator('#status-chip')).toHaveText(`Day ${day} of 28`);
    // weeks run on without a gap, from the trip's first day to its last
    const weeks = await page.evaluate(() => window.TRIP.weeks.map((w) => [w.start, w.end]));
    const next = (d) => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);
    expect(weeks[0][0]).toBe(start);
    for (let i = 1; i < weeks.length; i++) expect(weeks[i][0]).toBe(next(weeks[i - 1][1]));
    expect(weeks.at(-1)[1]).toBe((await meta(page)).end);
  });
}

test('the first edit pins the dates, and Reset lets them move again', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.clock.setFixedTime(new Date('2027-01-06T12:00:00-05:00'));
  await page.goto('/');
  await page.clock.setFixedTime(new Date('2027-02-10T12:00:00-05:00'));
  await page.reload();
  expect((await meta(page)).start).toBe('2027-01-31');          // untouched: moved with the date

  await page.locator('#edit-toggle').click();
  await page.locator('.dir-add[data-arr="weeks"]').click();     // any edit
  await page.clock.setFixedTime(new Date('2027-06-02T12:00:00-04:00'));
  await page.reload();
  expect((await meta(page)).start).toBe('2027-01-31');          // edited: weeks and calendar stay together
  expect(await page.evaluate(() => window.TRIP.weeks[0].start)).toBe('2027-01-31');

  await page.locator('#edit-toggle').click();
  await page.locator('#edit-reset').click();
  await expect(page.locator('#status-chip')).toHaveText('Day 11 of 28');
  expect((await meta(page)).start).toBe('2027-05-23');
});
