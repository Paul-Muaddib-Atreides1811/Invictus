// Offline copy of the app. A new version downloads as one complete set, then replaces the old one; the open page keeps running on what it loaded.
const CACHE = 'invictus-fe12b980a1', FILES = ["./","style.css","gen.js","materi.js","prompt.js","cloud.js","app.js","manifest.webmanifest","intro.mp4","fonts/LICENSE.txt","fonts/hanken-grotesk-latin-wght-normal.woff2","fonts/marcellus-latin-400-normal.woff2","icons/apple-touch-icon.png","icons/icon192.png","icons/icon512.png","icons/maskable512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('invictus-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true, ignoreVary: true })).then(async hit => {
    if (!hit) return fetch(e.request);
    const r = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range') || ''); if (!r) return hit;
    // Safari plays video only from partial answers
    const b = await hit.arrayBuffer(), from = +r[1], to = r[2] ? Math.min(+r[2], b.byteLength - 1) : b.byteLength - 1;
    return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${from}-${to}/${b.byteLength}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
  }));
});
