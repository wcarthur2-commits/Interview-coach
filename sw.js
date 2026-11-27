/* IA Interview Coach service worker.
 * Keep this file at ./sw.js forever: installed copies find updates by re-fetching it.
 * BUILD is stamped by tools/build.sh; every app file URL carries ?v=BUILD so one version is served together.
 * HTML, JS, CSS and JSON: network-first with cache fallback (offline works). Icons: cache-first.
 * This worker only touches Cache Storage entries named with PREFIX. It never touches localStorage or
 * IndexedDB, where practice records, stories and recordings live. */
const BUILD = 'v2-202611270059';
const PREFIX = 'interview-coach-';
const CACHE = `${PREFIX}${BUILD}`;
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json?v=v2-202611270059",
  "./css/app.css?v=v2-202611270059",
  "./js/app.js?v=v2-202611270059",
  "./js/content.js?v=v2-202611270059",
  "./js/engine.js?v=v2-202611270059",
  "./js/grading.js?v=v2-202611270059",
  "./js/guide.js?v=v2-202611270059",
  "./js/i18n.js?v=v2-202611270059",
  "./js/interview.js?v=v2-202611270059",
  "./js/screens.js?v=v2-202611270059",
  "./js/store.js?v=v2-202611270059",
  "./js/ui.js?v=v2-202611270059",
  "./js/voice.js?v=v2-202611270059",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];
const OPTIONAL = [
  "./config.json",
  "./sample/hot-topics.json",
  "./sample/questions.json",
  "./content/hot-topics.json",
  "./content/questions.json"
]; // content files: cached if present, never block install

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (url) => {
      const response = await fetch(new Request(url, { cache: 'reload' }));
      if (!response.ok) throw new Error(`precache ${url} ${response.status}`);
      await cache.put(url, response);
    }));
    await Promise.all(OPTIONAL.map(async (url) => {
      try { const r = await fetch(new Request(url, { cache: 'reload' })); if (r.ok) await cache.put(url, r); } catch { /* optional */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => { if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(new URL('./', self.location).pathname)) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (request.mode === 'navigate') { event.respondWith(navigation(request)); return; }
  if (/\.(png|ico|svg|webp)$/i.test(url.pathname)) { event.respondWith(cacheFirst(request)); return; }
  event.respondWith(networkFirst(request));
});

const storable = (r) => r && r.ok && r.type === 'basic' && !r.redirected;

async function navigation(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (storable(response)) { cache.put('./', response.clone()).catch(() => {}); return response; }
    if (response.ok && response.redirected) { const body = await response.blob(); return new Response(body, { status: 200, headers: response.headers }); }
    return response;
  } catch {
    const cached = await cache.match('./') || await cache.match('./index.html')
      || await caches.match('./', { ignoreSearch: true }) || await caches.match('./index.html', { ignoreSearch: true });
    return cached || offlinePage();
  }
}
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (storable(response)) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (err) {
    const cached = await cache.match(request) || await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (storable(response)) cache.put(request, response.clone()).catch(() => {});
  return response;
}
function offlinePage() {
  const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>離線 / Offline</title><body style="font:16px -apple-system,system-ui,sans-serif;padding:24px;background:#0f1a2b;color:#eef2f8">'
    + '<h1>離線 / Offline</h1><p>未有快取，請連上網再開。你部機嘅練習紀錄冇受影響。</p>'
    + '<p>Nothing cached yet. Connect and reopen. Your practice data on this device is safe.</p>'
    + '<p><a style="color:#e9b949" href="./">重新載入 / Reload</a></p></body>';
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
