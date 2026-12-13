// Installable + works offline. App files: network first (updates show right away), cached copy when offline.
const CACHE = 'cs-review-v1';
const FILES = ['./', 'index.html', 'styles.css', 'content.js', 'app.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url;
  const ok = url.startsWith(self.location.origin) || url.startsWith('https://fonts.googleapis.com') || url.startsWith('https://fonts.gstatic.com');
  if (e.request.method !== 'GET' || !ok) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined)))
  );
});
