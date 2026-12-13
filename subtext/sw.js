// Offline cache + Android share target (WhatsApp "Export chat" -> Subtext).
const VERSION = 'subtext-v1';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/analyze.js', 'js/parse.js', 'js/zip.js', 'js/lexicon.js',
  'js/i18n.js', 'js/demo.js', 'js/ai.js', 'icons/icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'subtext-share').map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      const form = await e.request.formData();
      const file = form.get('chat');
      if (file) {
        const cache = await caches.open('subtext-share');
        await cache.put('shared-file', new Response(file, { headers: { 'x-filename': encodeURIComponent(file.name || 'chat.zip') } }));
      }
      return Response.redirect('./?shared=1', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // network first, fall back to cache (so updates show up immediately when online)
  e.respondWith(fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
