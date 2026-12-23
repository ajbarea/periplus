const CACHE = 'periplus-v17';
// Builds up to v16 shipped a different sample trip. Their cached './' page is the only copy of it
// on the device, and the app needs it once to rebuild a trip somebody edited, so keep it aside.
// It stays, because a tab left open on the old build can still save edits. A later release can drop it.
const OLD_SHELL_CACHE = 'periplus-old-shell';
const LAST_OLD_BUILD = 16;
async function keepOldShell() {
  const version = (k) => Number((/^periplus-v(\d+)$/.exec(k) || [])[1]);
  const old = (await caches.keys()).filter((k) => version(k) <= LAST_OLD_BUILD).sort((a, b) => version(b) - version(a))[0];
  const shell = old && await (await caches.open(old)).match('./');
  if (shell) await (await caches.open(OLD_SHELL_CACHE)).put('./', shell);
}
const SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'assets/brand.png',
];

self.addEventListener('install', (e) => {
  // 'reload' skips the HTTP cache (GitHub Pages sends max-age=600), so a new worker never stores the old page.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    keepOldShell()
      .catch((err) => console.warn('periplus: the earlier app page was not kept', err))
      .then(() => caches.keys())
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== OLD_SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return; // let cross-origin (maps links, etc.) pass

  if (req.mode === 'navigate') {
    // stale-while-revalidate: instant cached shell, refresh in the background
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match('index.html');
      const network = fetch(req)
        .then((res) => { cache.put('index.html', res.clone()); return res; })
        .catch(() => null);
      return cached || (await network) || cache.match('./');
    })());
    return;
  }

  // cache-first for static assets
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
