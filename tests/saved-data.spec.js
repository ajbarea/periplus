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
async function seed(page, data, options) {
  await page.goto('/icons/icon.svg');
  await plant(page, data, options);
}
async function plant(page, data, { shell = OLD_SHELL, cache = 'periplus-v16' } = {}) {
  await page.evaluate(async ([entries, html, name]) => {
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    if (html) await (await caches.open(name)).put(new URL('/', location).href, new Response(html, { headers: { 'content-type': 'text/html' } }));
  }, [data, shell, cache]);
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
  await expect(page.locator('#v1-note')).toHaveCount(0);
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
  await expect(page.locator('#v1-note')).toHaveCount(0);
  expect(await v1Now(page)).toEqual(V1);

  // A tab still on the old build saves again: offered, since Reset chose the sample. Reset keeps ticks, so
  // drop them here to show that the choice alone is enough.
  await page.evaluate(() => { localStorage.removeItem('periplus.checks.v2'); localStorage.setItem('periplus.edits.v1', '{"title":"Later Title"}'); });
  await page.reload();
  await expect(page.locator('#v1-note')).toBeVisible();
  await expect(page.locator('#hero-title')).toHaveText('A Letterpress Month in Texas');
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
  await seed(page, V1, { shell: null });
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

const title = (page) => page.locator('#hero-title');
const noDialogs = (page) => page.on('dialog', (d) => { throw new Error('unexpected dialog: ' + d.message()); });
const editTitle = async (page, text) => {
  await page.locator('#edit-toggle').click();
  await title(page).fill(text);
  await title(page).press('Enter');
  await page.locator('#edit-done').click();
};
// Fail writes to one key, as a full device does, until the test says otherwise.
const fillStorage = (page, key) => page.addInitScript((k) => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (name, value) {
    if (name === k && !sessionStorage.getItem('freed')) throw new DOMException('full', 'QuotaExceededError');
    return set.call(this, name, value);
  };
}, key);
const freeStorage = (page) => page.evaluate(() => sessionStorage.setItem('freed', '1'));
const v2Now = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.endsWith('.v2'))));

test('the spot counts follow the trip that is shown', async ({ page }) => {
  await seed(page, V1);
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#food-count')).toHaveText('1 spot');
  await expect(page.locator('#outdoor-count')).toHaveText('1 spot');
  await page.reload();
  await expect(page.locator('#food-count')).toHaveText('1 spot');
});

test('a filter in use still holds after Show my changes', async ({ page }) => {
  await seed(page, V1, { shell: null });
  await page.goto('/');
  await page.locator('.dir-chip[data-filter-target="food"][data-filter="dessert"]').click();
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#food-count')).toHaveText('0 of 1 shown');
  await expect(page.locator('#food-grid .dir-item:visible')).toHaveCount(0);
});

test('an edit right after Show my changes is saved', async ({ page }) => {
  noDialogs(page);
  await seed(page, V1, { shell: null });
  await page.goto('/');
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('My Title');
  await editTitle(page, 'After the move');
  await page.reload();
  await expect(title(page)).toHaveText('After the move');
});

test('Show my changes keeps sections arranged here, and cannot be dismissed halfway', async ({ page, context }) => {
  const release = await holdScript(context);
  await seed(page, { ...V1, 'periplus.moved.v2': 'an earlier copy', 'periplus.sections.v2': '{"order":["weeks"],"hidden":["outdoor"]}' }, { shell: HELD });
  await page.goto('/');
  await page.locator('#v1-show').click();
  await rebuilding(page);
  await expect(page.locator('#v1-keep')).toBeDisabled();
  release();
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#outdoor')).toBeHidden();
  await expect(page.locator('#calendar')).toBeVisible();
});

test('a tab on the same trip follows when later V1 changes are taken over', async ({ page, context }) => {
  const trip = '{"title":"Lisbon","weeks":[],"food":[]}';
  page.on('dialog', (d) => d.accept());
  await seed(page, { 'periplus.trip.v1': trip, 'periplus.edits.v1': '{"title":"First"}' });
  await page.goto('/');
  const other = await context.newPage();
  await other.goto('/');
  await expect(title(other)).toHaveText('First');
  await page.evaluate(() => localStorage.setItem('periplus.edits.v1', '{"title":"Second"}'));
  await page.reload();
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('Second');
  await expect(title(other)).toHaveText('Second');
});

test('a broken saved list never leaves the page hidden', async ({ page }) => {
  await seed(page, { 'periplus.arrays.v1': '{"weeks":[{"n":1}]}' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/recovering/);
  await expect(page.locator('body')).toHaveCSS('visibility', 'visible');
});

test('a title with an ampersand reads the same after the move', async ({ page }) => {
  await seed(page, { 'periplus.edits.v1': '{"title":"Tom &amp; Ann"}' });
  await page.goto('/');
  await expect(title(page)).toHaveText('Tom & Ann');
});

test('a cleared title does not stop the rebuild', async ({ page }) => {
  await seed(page, { 'periplus.edits.v1': '{"title":""}' });
  await page.goto('/');
  await expect(page.locator('#outdoor-grid')).toContainText('Old Hill');
  await expect(title(page)).toHaveText('');
});

test('a full device: nothing half moved, and new edits never cut off the old ones', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await fillStorage(page, 'periplus.checks.v2');                              // the trip fits, the ticks after it do not
  await seed(page, V1);
  await page.goto('/');
  await expect(title(page)).toHaveText('A Letterpress Month in Texas');
  await expect(page.locator('#v1-note')).toBeVisible();
  await expect(page.locator('#calendar')).toBeHidden();                       // the section choices still apply
  expect(Object.keys(await v2Now(page))).toEqual(['periplus.sections.v2']);

  await editTitle(page, 'New work');
  await page.locator('#v1-show').click();
  await expect(page.locator('#v1-err')).toBeVisible();
  await page.reload();
  await expect(title(page)).toHaveText('New work');                          // the failed try put it back
  await expect(page.locator('#v1-note')).toBeVisible();

  await freeStorage(page);
  await page.reload();
  await expect(title(page)).toHaveText('New work');                          // room now, but new work is never replaced unasked
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#outdoor-grid')).toContainText('Old Hill');      // the whole trip, not only the changes
  await expect(page.locator('#d1')).toBeChecked();
  await expect(page.locator('#v1-note')).toHaveCount(0);
  expect(await v1Now(page)).toEqual(V1);
});

test('an imported trip that does not fit is offered, not dropped', async ({ page }) => {
  await fillStorage(page, 'periplus.edits.v2');                               // fails after the trip itself was written
  await seed(page, { 'periplus.trip.v1': '{"title":"Lisbon","weeks":[],"food":[]}', 'periplus.edits.v1': '{"title":"Lisbon, edited"}' });
  await page.goto('/');
  await expect(title(page)).toHaveText('A Letterpress Month in Texas');
  await expect(page.locator('#v1-note')).toBeVisible();
  expect(await v2Now(page)).toEqual({});
  await freeStorage(page);
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('Lisbon, edited');
});

test('Show my changes asks before it replaces new work', async ({ page }) => {
  await seed(page, V1, { shell: null });
  await page.goto('/');
  await editTitle(page, 'New work');
  const before = await v2Now(page);
  let asked = 0;
  page.once('dialog', (d) => { asked++; d.dismiss(); });
  await page.locator('#v1-show').click();
  expect(asked).toBe(1);
  await expect(title(page)).toHaveText('New work');
  expect(await v2Now(page)).toEqual(before);
  page.once('dialog', (d) => d.accept());
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('My Title');
});

test('edits saved later by a tab still on the old build are offered', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await seed(page, V1, { cache: 'periplus-old-shell' });
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
  await page.evaluate(() => localStorage.setItem('periplus.edits.v1', '{"title":"Later Title"}'));
  await page.reload();
  await expect(title(page)).toHaveText('My Title');
  await page.locator('#v1-show').click();
  await expect(title(page)).toHaveText('Later Title');
  await expect(page.locator('#outdoor-grid')).toContainText('Old Hill');
  await expect(page.locator('#v1-note')).toHaveCount(0);
});

test('the rebuild finds the old page even while the worker moves it', async ({ page }) => {
  await page.addInitScript(() => {
    const keys = caches.keys.bind(caches);
    caches.keys = async () => {
      const names = await keys();
      if (names.includes('periplus-v16')) {                                   // the worker acts right after this list was read
        await (await caches.open('periplus-old-shell')).put('./', await (await caches.open('periplus-v16')).match('./'));
        await caches.delete('periplus-v16');
      }
      return names;
    };
  });
  await seed(page, V1);
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
});

// An old page whose parsing waits for a script the test releases, so work can happen during a rebuild.
const HELD = OLD_SHELL + '<script src="/held.js"></script>';
async function holdScript(context) {
  let open;
  const released = new Promise((r) => { open = r; });
  await context.route('**/held.js', async (route) => { await released; await route.fulfill({ contentType: 'text/javascript', body: '' }).catch(() => {}); });
  return open;
}
const rebuilding = (page) => page.waitForFunction(() => document.querySelector('iframe')?.contentWindow?.TRIP?.title);
const quietStorage = (target) => target.addInitScript(() => addEventListener('storage', (e) => e.stopImmediatePropagation(), true));

test('an old page that never finishes: hidden while waiting, then the note, and never a partial copy', async ({ page, context }) => {
  await holdScript(context);
  await page.clock.install();
  await seed(page, V1, { shell: HELD });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('html')).toHaveClass(/recovering/);
  await expect(page.locator('body')).toHaveCSS('visibility', 'hidden');
  await rebuilding(page);
  await page.clock.fastForward(5100);
  await expect(page.locator('#v1-note')).toBeVisible();
  await expect(title(page)).toBeVisible();
  await expect(title(page)).toHaveText('A Letterpress Month in Texas');

  await page.locator('#v1-show').click();
  await rebuilding(page);
  await page.clock.fastForward(20100);
  await expect(page.locator('#v1-err')).toBeVisible();
  await expect(page.locator('#v1-show')).toBeEnabled();
  expect(Object.keys(await v2Now(page))).toEqual(['periplus.sections.v2']);
});

test('a picture that never loads does not hold up the rebuild', async ({ page }) => {
  await page.route('**/never.png', () => {});
  await seed(page, V1, { shell: OLD_SHELL + '<img src="/never.png">' });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#outdoor-grid')).toContainText('Old Hill');
});

test('a line typed while Show my changes works is not lost unasked', async ({ page, context }) => {
  const release = await holdScript(context);
  await seed(page, { ...V1, 'periplus.moved.v2': 'an earlier copy' }, { shell: HELD });
  await page.goto('/');
  await page.locator('#v1-show').click();
  await rebuilding(page);
  await page.locator('#edit-toggle').click();
  await title(page).fill('Typed meanwhile');                                  // still in the field, not saved yet
  let asked = 0;
  page.once('dialog', (d) => { asked++; d.dismiss(); });
  release();
  await expect(page.locator('#v1-show')).toBeEnabled();
  expect(asked).toBe(1);
  await expect(title(page)).toHaveText('Typed meanwhile');
  expect((await v2Now(page))['periplus.edits.v2']).toBe('{"title":"Typed meanwhile"}');
});

test('work another tab saves during a rebuild is kept', async ({ page, context }) => {
  const release = await holdScript(context);
  await seed(page, V1, { shell: HELD });
  await page.goto('/', { waitUntil: 'commit' });
  await rebuilding(page);
  await page.evaluate(() => localStorage.setItem('periplus.edits.v2', '{"title":"New work"}'));
  release();
  await expect(page.locator('#v1-note')).toBeVisible();
  await expect(title(page)).toHaveText('New work');
});

test('two tabs that rebuild at once both show the trip, and no note', async ({ page, context }) => {
  const release = await holdScript(context);
  await quietStorage(context);
  await seed(page, V1, { shell: HELD });
  const other = await context.newPage();
  for (const p of [page, other]) { await p.goto('/', { waitUntil: 'commit' }); await rebuilding(p); }
  release();
  for (const p of [page, other]) {
    await expect(title(p)).toHaveText('My Title');
    await expect(p.locator('html')).not.toHaveClass(/recovering/);
    await expect(p.locator('#v1-note')).toHaveCount(0);
  }
});

test('an old tab that saves during the rebuild is noticed next time', async ({ page, context }) => {
  const release = await holdScript(context);
  await seed(page, V1, { shell: HELD });
  await page.goto('/', { waitUntil: 'commit' });
  await rebuilding(page);
  await page.evaluate(() => localStorage.setItem('periplus.edits.v1', '{"title":"Later Title"}'));
  release();
  await expect(title(page)).toHaveText('My Title');
  await page.reload();
  await expect(page.locator('#v1-note')).toBeVisible();
});

test('a tab showing the sample follows when another tab brings the old trip back', async ({ page, context }) => {
  const stale = await context.newPage();
  await stale.goto('/');
  const deaf = [await context.newPage(), await context.newPage()];            // tabs that missed the storage event
  for (const p of deaf) { await quietStorage(p); await p.goto('/'); }
  await plant(stale, V1);
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
  await expect(title(stale)).toHaveText('My Title');

  const said = [];
  for (const p of deaf) { p.once('dialog', (d) => { said.push(d.message()); d.accept(); }); await p.locator('#edit-toggle').click(); }
  await deaf[0].locator('.dir-add[data-arr="food"]').click();                 // a whole list
  await title(deaf[1]).fill('Stale title');                                   // a single line
  await title(deaf[1]).press('Enter');
  for (const p of deaf) await expect(title(p)).toHaveText('My Title');
  expect(said).toHaveLength(2);
  expect(said[1]).toContain('changed in another tab');
  await page.reload();
  await expect(title(page)).toHaveText('My Title');
  expect(await pageText(page)).not.toMatch(SAMPLE);
});

test('a tick undone in an old tab leaves nothing to offer', async ({ page }) => {
  await seed(page, { 'periplus.edits.v1': '{"title":"My Title"}' });
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
  await page.evaluate(() => localStorage.setItem('someprefix:checks:v1', '{"d1":false}'));
  await page.reload();
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#v1-note')).toHaveCount(0);
});

test('ticks alone, with the old page gone, show no note', async ({ page }) => {
  await seed(page, { 'someprefix:checks:v1': '{"d1":true}' }, { shell: null });
  await page.goto('/');
  await expect(title(page)).toHaveText('A Letterpress Month in Texas');
  await expect(page.locator('html')).not.toHaveClass(/recovering/);
  await page.evaluate(() => caches.has('periplus-old-shell'));                // the check the note waits for
  await expect(page.locator('#v1-note')).toHaveCount(0);
});

test('sections arranged on the sample stay arranged when the old trip comes back', async ({ page }) => {
  await seed(page, { ...V1, 'periplus.sections.v2': '{"order":["weeks"],"hidden":["outdoor"]}' });
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#outdoor')).toBeHidden();
  await expect(page.locator('#calendar')).toBeVisible();
});

const activate = (page) => page.evaluate(async () => {
  const reg = await navigator.serviceWorker.register('/sw.js');
  const sw = reg.installing || reg.waiting || reg.active;
  if (sw.state !== 'activated') await new Promise((r) => sw.addEventListener('statechange', () => { if (sw.state === 'activated') r(); }));
});

test('the new service worker keeps the newest old page for the app', async ({ page }) => {
  await seed(page, V1, { cache: 'periplus-v9', shell: OLD_SHELL.replace('Old Hill', 'Older Hill') });
  await seed(page, V1, { cache: 'periplus-v16' });
  await activate(page);
  const names = await page.evaluate(() => caches.keys());
  expect(names).toContain('periplus-old-shell');
  expect(names).not.toContain('periplus-v9');
  expect(names).not.toContain('periplus-v16');
  await page.goto('/');
  await expect(title(page)).toHaveText('My Title');
  await expect(page.locator('#outdoor-grid')).toContainText('Old Hill');
});

test('the new service worker does not store an old page from the HTTP cache', async ({ page, context }) => {
  const asked = [];
  context.on('request', (r) => { if (r.serviceWorker()) asked.push(r.allHeaders().then((h) => [new URL(r.url()).pathname, h['cache-control']])); });
  await page.goto('/icons/icon.svg');
  await activate(page);
  const headers = Object.fromEntries(await Promise.all(asked));
  expect(headers['/']).toBe('no-cache');
  expect(headers['/index.html']).toBe('no-cache');
});
