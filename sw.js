// Service worker: cho app chạy offline trên iPhone.
// Chiến lược stale-while-revalidate: mở app lấy ngay bản cache (nhanh, offline được),
// đồng thời tải bản mới ở nền → lần mở sau sẽ có bản cập nhật.
// Khi sửa code xong và deploy: tăng số CACHE_VERSION để dọn cache cũ.

const CACHE_VERSION = 'habit-tracker-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/date.js',
  './js/store.js',
  './js/ui.js',
  './js/icons.js',
  './js/habit-icons.js',
  './js/onboarding.js',
  './js/habits-view.js',
  './js/stats-view.js',
  './js/settings-view.js',
  './js/reorder.js',
  './js/editor.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request)
      .then((res) => {
        if (res.ok) cache.put(request, res.clone());
        return res;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(network);
      return cached;
    }
    const res = await network;
    if (res) return res;
    if (request.mode === 'navigate') return (await cache.match('./index.html')) ?? Response.error();
    return Response.error();
  })());
});
