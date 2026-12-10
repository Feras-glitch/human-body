#!/usr/bin/env node
// النسخة الإنجليزية تطبيقَ ويب لآيفون وآيباد (قرار صاحب المشروع 10 ديسمبر 2026): يُفتح الرابط في Safari مرة،
// ثم «مشاركة ← إضافة إلى الشاشة الرئيسية»، فيعمل بعدها بلا إنترنت.
//   node tools/build-en-pwa.mjs  ← dist/en-pwa (من dist/en-www بعد node tools/build-en.mjs --strict)
// لا يمسّ dist/en-www ولا تطبيقي ويندوز وأندرويد: ملفات الويب (البيان، وعامل الخدمة، وسكربت التسجيل) في هذا المجلد وحده.
// عامل الخدمة: يحفظ هيكل التطبيق عند التثبيت، ثم الملفات كلها في الخلفية مع شريط تقدّم في الصفحة الأولى؛
// ويجيب طلبات الصوت الجزئية (Range) من المحفوظ، لأن Safari لا يشغّل الصوت بدونها.
import { readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync, statSync, cpSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = 'dist/en-www', OUT = 'dist/en-pwa';
rmSync(OUT, { recursive: true, force: true });
cpSync(SRC, OUT, { recursive: true, filter: (p) => !p.endsWith('-template.html') });

const info = JSON.parse(readFileSync(join(OUT, 'build-info.json'), 'utf8'));
const VER = info.content || 'dev';

/* الأيقونات: packaging/en/pwa (من packaging/en/icon/icon-1024.png؛ 180 لآبل بخلفية كريمية، و192 و512 للبيان) */
mkdirSync(join(OUT, 'pwa'), { recursive: true });
for (const s of [180, 192, 512]) cpSync(`packaging/en/pwa/icon-${s}.png`, join(OUT, 'pwa', `icon-${s}.png`));

writeFileSync(join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'Journey Inside My Body', short_name: 'My Body', lang: 'en', dir: 'ltr',
  description: 'The human body for children aged 8–12 — works offline',
  start_url: './index.html', scope: './', display: 'standalone', orientation: 'any',
  background_color: '#FFF6E3', theme_color: '#2F5DA8',
  icons: [{ src: 'pwa/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'pwa/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
}, null, 1));

/* قائمة الملفات: الهيكل أولاً، ثم الباقي */
const all = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : all.push(relative(OUT, p).split('\\').join('/')); } };
walk(OUT);
const files = all.filter((f) => f !== 'sw.js' && f !== 'files.json').sort();
const shell = files.filter((f) => /^(index\.html|review\.html|[^/]+\.(js|css)|manifest\.webmanifest|pwa\/.*|fonts\/[^/]+\.css)$/.test(f));
writeFileSync(join(OUT, 'files.json'), JSON.stringify({ version: VER, shell, files }));

writeFileSync(join(OUT, 'sw.js'), `/* عامل خدمة «Journey Inside My Body» — ${VER} (tools/build-en-pwa.mjs) */
const CACHE = 'hb-en-${VER}';
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE); const { shell } = await (await fetch('files.json', { cache: 'no-store' })).json();
  await c.addAll(['./', 'files.json', ...shell]); self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hb-en-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
let filling = null;
async function fillAll(port) {
  const c = await caches.open(CACHE); const { files } = await (await c.match('files.json') || await fetch('files.json')).json();
  let done = 0; const todo = [];
  for (const f of files) (await c.match(f)) ? done++ : todo.push(f);
  const say = () => self.clients.matchAll().then((cs) => cs.forEach((cl) => cl.postMessage({ hb: 'progress', done, total: files.length })));
  say();
  for (let i = 0; i < todo.length; i += 8) {
    await Promise.all(todo.slice(i, i + 8).map(async (f) => { for (let k = 0; k < 3; k++) { try { const r = await fetch(f, { cache: 'no-store' }); if (r.ok) { await c.put(f, r); break; } } catch {} } done++; }));
    say();
  }
}
self.addEventListener('message', (e) => { if (e.data === 'fill') { filling = filling || fillAll().finally(() => { filling = null; }); e.waitUntil?.(filling); } });
async function ranged(req, res) {
  const m = /bytes=(\\d*)-(\\d*)/.exec(req.headers.get('range') || ''); if (!m) return res;
  const buf = await res.arrayBuffer(); const size = buf.byteLength;
  const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': \`bytes \${a}-\${b}/\${size}\`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    let res = await c.match(req, { ignoreSearch: true });
    if (!res && req.mode === 'navigate') res = await c.match('index.html');
    if (!res) { try { const net = await fetch(req.url); if (net.ok) await c.put(req.url, net.clone()); if (!req.headers.has('range')) return net; res = net; } catch { return new Response('', { status: 504 }); } }
    return req.headers.has('range') ? ranged(req, res.clone()) : res;
  })());
});
`);

writeFileSync(join(OUT, 'pwa.js'), `/* تسجيل عامل الخدمة، وشريط «يُحفظ للعمل بلا إنترنت» في الصفحة الأولى (tools/build-en-pwa.mjs) */
(function () {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;
  var KEY = 'pwa:ready:${VER}';
  navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
    var ready = false; try { ready = localStorage.getItem(KEY) === '1'; } catch (e) {}
    if (!ready && r.active) r.active.postMessage('fill');
  }).catch(function () {});
  navigator.serviceWorker.addEventListener('message', function (e) {
    if (!e.data || e.data.hb !== 'progress') return;
    var bar = document.getElementById('pwaBar');
    if (!bar && /(^|\\/)(index\\.html)?$/.test(location.pathname)) {
      bar = document.createElement('div'); bar.id = 'pwaBar'; bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:9999;background:#1f5f5a;color:#fff;padding:8px 16px;border-radius:999px;font:600 14px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.2)';
      document.body.appendChild(bar);
    }
    var pct = Math.floor(100 * e.data.done / e.data.total);
    if (e.data.done >= e.data.total) { try { localStorage.setItem(KEY, '1'); } catch (x) {} if (bar) { bar.textContent = 'Ready to use offline ✓'; setTimeout(function () { bar.remove(); }, 3000); } }
    else if (bar) bar.textContent = 'Saving for offline use… ' + pct + '%';
  });
})();
`);

/* رأس كل صفحة: البيان وأيقونة آبل وسكربت التسجيل */
const HEAD = '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#2F5DA8">'
  + '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">'
  + '<meta name="apple-mobile-web-app-title" content="My Body"><meta name="apple-mobile-web-app-status-bar-style" content="default">'
  + '<link rel="apple-touch-icon" href="pwa/icon-180.png"><script src="pwa.js" defer></script>';
let n = 0;
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const p = join(OUT, f); const s = readFileSync(p, 'utf8');
  const depth = f.split('/').length - 1; const h = depth ? HEAD.replace(/(href|src)="(?!#)/g, `$1="${'../'.repeat(depth)}`) : HEAD;
  const s2 = s.replace(/<head([^>]*)>/i, (m) => m + h); if (s2 !== s) { writeFileSync(p, s2); n++; }
}
const mb = (files.reduce((t, f) => t + statSync(join(OUT, f)).size, 0) / 1048576).toFixed(1);
console.log(`${OUT}: ${files.length} ملفاً (${mb} م.ب)، ${shell.length} في الهيكل، ${n} صفحة، النسخة ${VER}`);
