// يخلّي الموقع يفتح حتى من غير نت بعد أول زيارة
// الطريقة: النسخة الجديدة من النت أولًا، والمحفوظة فقط لو النت مقطوع
const VERSION = 'sadaqa-v4';
const FILES = [
  './', 'index.html', 'about.html',
  'style.css', 'app.js', 'config.js', 'quran-data.js',
  'manifest.json', 'icon-192.png', 'icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// يمسح النسخ القديمة المحفوظة عند الزوار
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
