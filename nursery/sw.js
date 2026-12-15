/* «أنا وجسمي» — يحفظ ملفات التطبيق على الجهاز ليعمل بلا إنترنت.
   غيّر VERSION عند كل تحديث للملفات ليأخذ الجهاز النسخة الجديدة. */
const VERSION = 'ana-wa-jismi-8';
const CORE = [
  './', 'index.html', 'app.css', 'app.js', 'data.js', 'art.js', 'audio/index.js', 'manifest.webmanifest',
  'fonts/BalooBhaijaan2-Variable.ttf',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png',
  'img/s04-bodymap-boy.webp', 'img/s04-bodymap-girl.webp', 'img/hero-boy-4.webp', 'img/hero-girl-4.webp',
  'img/sv-heart-ext.webp', 'img/sv-lungs.webp', 'img/sv-skeleton.webp', 'img/sv-stomach.webp',
  'img/lammah-1.webp', 'img/lammah-2.webp', 'img/lammah-3.webp',
  /* صور المشاهد: الولد والبنت والأشياء */
  'img/n-after-eat-b.webp', 'img/n-after-eat-g.webp', 'img/n-breathe-b.webp', 'img/n-breathe-g.webp',
  'img/n-brush-b.webp', 'img/n-brush-g.webp', 'img/n-clap-b.webp', 'img/n-clap-g.webp',
  'img/n-drink-b.webp', 'img/n-drink-g.webp', 'img/n-early-b.webp', 'img/n-early-g.webp',
  'img/n-unit-u1.webp', 'img/n-unit-u2.webp', 'img/n-unit-u3.webp', 'img/n-unit-u4.webp', 'img/n-unit-u5.webp', 'img/n-unit-u6.webp',
  'img/n-organ-eye.webp', 'img/n-organ-ear.webp', 'img/n-organ-nose.webp', 'img/n-organ-tongue.webp', 'img/n-organ-hand.webp', 'img/n-hands.webp',
  'img/n-face-b.webp', 'img/n-face-g.webp', 'img/n-face-blank-b.webp', 'img/n-face-blank-g.webp',
  'img/n-eat-b.webp', 'img/n-eat-g.webp', 'img/n-fruit-b.webp', 'img/n-fruit-g.webp',
  'img/n-hear-b.webp', 'img/n-hear-g.webp', 'img/n-jump-b.webp', 'img/n-jump-g.webp',
  'img/n-obj-bell.webp', 'img/n-obj-flower.webp', 'img/n-obj-rainbow.webp', 'img/n-obj-strawberry.webp',
  'img/n-obj-teddy.webp', 'img/n-run-b.webp', 'img/n-run-g.webp', 'img/n-see-b.webp',
  'img/n-see-g.webp', 'img/n-sit-b.webp', 'img/n-sit-g.webp', 'img/n-sleep-b.webp',
  'img/n-sleep-g.webp', 'img/n-smell-b.webp', 'img/n-smell-g.webp', 'img/n-stand-b.webp',
  'img/n-stand-g.webp', 'img/n-story-m1-b.webp', 'img/n-story-m1-g.webp', 'img/n-story-m2-b.webp',
  'img/n-story-m2-g.webp', 'img/n-story-m3-b.webp', 'img/n-story-m3-g.webp', 'img/n-story-m4-b.webp',
  'img/n-story-m4-g.webp', 'img/n-story-m5-b.webp', 'img/n-story-m5-g.webp', 'img/n-story-w1-b.webp',
  'img/n-story-w1-g.webp', 'img/n-story-w2-b.webp', 'img/n-story-w2-g.webp', 'img/n-story-w3-b.webp',
  'img/n-story-w3-g.webp', 'img/n-story-w4-b.webp', 'img/n-story-w4-g.webp', 'img/n-story-w5-b.webp',
  'img/n-story-w5-g.webp', 'img/n-taste-b.webp', 'img/n-taste-g.webp', 'img/n-touch-b.webp',
  'img/n-touch-g.webp', 'img/n-walk-b.webp', 'img/n-walk-g.webp', 'img/n-wash-b.webp',
  'img/n-wash-g.webp', 'img/n-water-b.webp', 'img/n-water-g.webp',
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
