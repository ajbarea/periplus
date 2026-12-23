import { test, expect } from '@playwright/test';

test('core sections and key content render', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Periplus/);
  await expect(page.locator('#overview')).toBeVisible();

  // calendar is JS-generated from TRIP.calendar — lock both views so a refactor can't silently drop it
  await expect(page.locator('#cal-months .cal-month').first()).toBeVisible();
  const calEvents = await page.evaluate(() => window.TRIP.calendar.events.length);
  await expect(page.locator('#cal-agenda .cal-ag')).toHaveCount(calEvents);

  // food directory: locked so refactors can't silently drop content
  const food = page.locator('#food-grid .dir-item');
  await expect(food).toHaveCount(12);
  const grid = page.locator('#food-grid');
  await expect(grid.getByText("Schilo's Delicatessen")).toBeVisible();
  await expect(grid.getByText("Black's Barbecue")).toBeVisible();
  await expect(grid.getByText("Amy's Ice Creams")).toBeVisible();

  await expect(page.locator('#outdoor-grid .dir-item')).toHaveCount(15);
});

test('config-driven sections render from TRIP', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('A Letterpress Month in Texas');
  expect(await page.locator('#kv-grid .kv').count()).toBe(4);
  expect(await page.locator('#intel-grid .intel-card').count()).toBe(6);
  expect(await page.locator('#anchors-grid .card').count()).toBe(2);
  expect(await page.locator('#weeks-list .week-card').count()).toBe(4);
  expect(await page.locator('#contacts-grid .contact').count()).toBe(5);
  expect(await page.locator('#arrival-timeline .row').count()).toBe(6);
  expect(await page.locator('#dayone-timeline .row').count()).toBe(8);
  // intel is a closed accordion by default — it renders from TRIP (DOM present) but stays collapsed
  await expect(page.locator('#intel-grid .intel-card').filter({ hasText: 'Texas heat' })).toHaveCount(1);
  expect(await page.locator('#intel > details').evaluate((d) => d.open)).toBe(false);
  await expect(page.locator('#weeks-list').getByText('Ink and granite')).toBeVisible();
  // contacts is a closed accordion by default — renders from TRIP (DOM present) but stays collapsed
  await expect(page.locator('#contacts-grid .contact').filter({ hasText: 'Ottilie Marsh' })).toHaveCount(1);
  expect(await page.locator('#contacts > details').evaluate((d) => d.open)).toBe(false);
});
