// Offline copy of the app. A new version downloads as one complete set, then replaces the old one; the open page keeps running on what it loaded.
const CACHE = 'invictus-2e45787a42', FILES = ["./","style.css","gen.js","materi.js","psikotes.js","prompt.js","periksa.js","cloud.js","simpan.js","app.js","manifest.webmanifest","intro.js","log.js","fonts/LICENSE.txt","fonts/hanken-grotesk-latin-wght-normal.woff2","fonts/marcellus-latin-400-normal.woff2","icons/LICENSE.txt","icons/apple-touch-icon.png","icons/icon192.png","icons/icon512.png","icons/maskable512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('invictus-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const u = e.request.url.replace(/\/index\.html(?=$|[?#])/, '/'); // the page is stored once, under the folder address
  e.respondWith(caches.open(CACHE).then(c => c.match(u, { ignoreSearch: true, ignoreVary: true })).then(hit => hit || fetch(e.request)));
});
