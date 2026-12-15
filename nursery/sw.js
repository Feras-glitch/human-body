/* «أنا وجسمي» — يحفظ ملفات التطبيق على الجهاز ليعمل بلا إنترنت.
   غيّر VERSION عند كل تحديث للملفات ليأخذ الجهاز النسخة الجديدة. */
const VERSION = 'ana-wa-jismi-1';
const CORE = [
  './', 'index.html', 'app.css', 'app.js', 'data.js', 'art.js', 'audio/index.js', 'manifest.webmanifest',
  'fonts/BalooBhaijaan2-Variable.ttf',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png',
  'img/s04-bodymap-boy.webp', 'img/s04-bodymap-girl.webp', 'img/hero-boy-4.webp', 'img/hero-girl-4.webp',
  'img/sv-heart-ext.webp', 'img/sv-lungs.webp', 'img/sv-skeleton.webp', 'img/sv-stomach.webp',
  'img/lammah-1.webp', 'img/lammah-2.webp', 'img/lammah-3.webp',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    /* التسجيلات وأي ملف جديد يُحفظ عند أول طلب */
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
