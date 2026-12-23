import { test, expect } from '@playwright/test';

// A copy installed before cache v17 has saved data that belongs to a different sample trip.
// Opening this build must keep all of it and never show one trip's text inside the other.
// OLD_SHELL stands in for the old app page: its own trip, and its own way of applying V1 edits.
const OLD_SHELL = `<!doctype html><title>old</title><script>
  const TRIP = window.TRIP = {
    title: 'Old Sample', subtitle: 'old subtitle',
    overview: [{ label: 'Old label', value: 'old value', small: '' }],
    food: [{ name: 'Old Diner', cat: 'bbq', meta: '', note: 'old note', text: 'old diner', maps: '' }],
    outdoor: [{ name: 'Old Hill', cat: 'hike', meta: '', note: '', text: 'old hill', maps: '' }],
    weeks: [{ n: 1, start: '2025-02-02', end: '2025-02-08', dates: 'Old dates', title: 'Old week', tag: 'rest', tagLabel: 'Rest', items: ['old plan'] }],
    packing: [{ id: 'g', title: 'Old bag', items: [{ id: 'd1', label: 'old item' }] }],
  };
  const read = (k) => JSON.parse(localStorage.getItem(k)) || {};
  Object.assign(TRIP, read('periplus.arrays.v1'));
  for (const [path, val] of Object.entries(read('periplus.edits.v1'))) {
    const keys = path.split('.'), last = keys.pop();
    keys.reduce((o, k) => o[k], TRIP)[last] = val;
  }
</script>`;
const V1 = {
  'periplus.edits.v1': '{"title":"My Title","overview.0.value":"my value"}',
  'periplus.arrays.v1': JSON.stringify({ food: [{ name: 'My Diner', cat: 'bbq', meta: '', note: 'my note', text: 'my diner', maps: '' }] }),
  'periplus.sections.v1': '{"order":["food","weeks"],"hidden":["calendar"]}',
  'someprefix:checks:v1': '{"d1":true}',
};
const SAMPLE = /Letterpress|Tympan|Heron Yard|Schilo/;
const pageText = (page) => page.evaluate(() => document.querySelector('.hero').textContent + document.querySelector('main').textContent);
const v1Now = (page) => page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.keys(V1));

// Put an old install's data on the origin without running the app.
async function seed(page, data, { shell = true, cache = 'periplus-v16' } = {}) {
  await page.goto('/icons/icon.svg');
  await page.evaluate(async ([entries, html, name]) => {
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    if (html) await (await caches.open(name)).put(new URL('/', location).href, new Response(html, { headers: { 'content-type': 'text/html' } }));
  }, [data, shell ? OLD_SHELL : null, cache]);
}

test('an edited old sample comes back whole, and every old key stays byte for byte', async ({ page }) => {
  await seed(page, V1);
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('My Title');
  await expect(page.locator('#kv-grid')).toContainText('my value');
  await expect(page.locator('#food-grid')).toContainText('My Diner');
  await expect(page.locator('#outdoor-grid')).toContainText('Old Hill');      // parts nobody edited are there too
  await expect(page.locator('#weeks-list')).toContainText('Old week');
  await expect(page.locator('#d1')).toBeChecked();
  await expect(page.locator('#calendar')).toBeHidden();
  expect(await pageText(page)).not.toMatch(SAMPLE);
  expect(await v1Now(page)).toEqual(V1);

  await page.reload();
  await expect(page.locator('#hero-title')).toHaveText('My Title');
  expect(await page.evaluate(() => caches.keys())).not.toContain('periplus-old-shell');
});

test('Reset leaves the old trip for the new sample, without the old ticks or keys changing', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await seed(page, V1);
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('My Title');
  await page.locator('#edit-toggle').click();
  await page.locator('#edit-reset').click();
  await expect(page.locator('#hero-title')).toHaveText('A Letterpress Month in Texas');
  await page.reload();
  await expect(page.locator('#hero-title')).toHaveText('A Letterpress Month in Texas');
  expect(await pageText(page)).not.toMatch(/Old (Diner|Hill|week|bag)|old (value|plan|item)|My Diner/);
  await expect(page.locator('ul.checklist input:checked')).toHaveCount(0);
  expect(await v1Now(page)).toEqual(V1);
});

test('ticks alone also bring the old trip back', async ({ page }) => {
  await seed(page, { 'someprefix:checks:v1': '{"d1":true}' });
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('Old Sample');
  await expect(page.locator('#d1')).toBeChecked();
});

test('an imported trip and the edits on it carry over', async ({ page }) => {
  const mine = { title: 'Lisbon', weeks: [], food: [{ name: 'Tasca', cat: 'bbq', meta: '', note: '', text: 'tasca', maps: '' }], outdoor: [] };
  const data = { 'periplus.trip.v1': JSON.stringify(mine), 'periplus.edits.v1': '{"title":"Lisbon, edited"}' };
  await seed(page, data);
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('Lisbon, edited');
  await expect(page.locator('#food-grid .dir-item')).toHaveCount(1);
  expect(await pageText(page)).not.toMatch(SAMPLE);
  expect(await page.evaluate(() => localStorage.getItem('periplus.trip.v1'))).toBe(data['periplus.trip.v1']);
});

test('an old copy nobody changed shows the new sample', async ({ page }) => {
  await seed(page, { 'periplus.edits.v1': '{}', 'someprefix:checks:v1': '{"d1":false}', 'periplus.sections.v1': V1['periplus.sections.v1'] });
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('A Letterpress Month in Texas');
  await expect(page.locator('#calendar')).toBeHidden();                       // section choices hold no trip text
  expect(await pageText(page)).not.toMatch(/Old (Diner|Hill|week|bag)|old (value|plan|item)/);
});

test('without the old page, the sample stays clean and the saved changes are one tap away', async ({ page }) => {
  await seed(page, V1, { shell: false });
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('A Letterpress Month in Texas');
  await expect(page.locator('#v1-note')).toBeVisible();
  expect(await pageText(page)).not.toMatch(/My Title|my value|My Diner/);

  await page.locator('#v1-show').click();
  await expect(page.locator('#hero-title')).toHaveText('My Title');
  await expect(page.locator('#food-grid')).toContainText('My Diner');
  await expect(page.locator('#intel-grid')).toContainText('my value');
  await expect(page.locator('#v1-note')).toHaveCount(0);
  expect(await pageText(page)).not.toMatch(SAMPLE);
  expect(await v1Now(page)).toEqual(V1);
  await page.reload();
  await expect(page.locator('#hero-title')).toHaveText('My Title');
});

test('the new service worker keeps the old page until the app has used it', async ({ page }) => {
  await seed(page, V1, { cache: 'periplus-v9' });
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('/sw.js');
    const sw = reg.installing || reg.waiting || reg.active;
    if (sw.state !== 'activated') await new Promise((r) => sw.addEventListener('statechange', () => { if (sw.state === 'activated') r(); }));
  });
  const names = await page.evaluate(() => caches.keys());
  expect(names).toContain('periplus-old-shell');
  expect(names).not.toContain('periplus-v9');
  await page.goto('/');
  await expect(page.locator('#hero-title')).toHaveText('My Title');
});
