// يخلّي الموقع يفتح حتى من غير نت بعد أول زيارة
// لما تعدّل أي ملف، غيّر رقم النسخة هنا باش الزوار ياخذوا الجديد
const VERSION = 'sadaqa-v3';
const FILES = [
  './', 'index.html', 'about.html',
  'style.css', 'app.js', 'config.js', 'quran-data.js',
  'manifest.json', 'icon-192.png', 'icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ملفات الموقع: من النسخة المحفوظة أولًا، وبعدها تتحدّث من النت
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(cache =>
      cache.match(e.request, { ignoreSearch: true }).then(hit => {
        const net = fetch(e.request).then(res => {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    )
  );
});
