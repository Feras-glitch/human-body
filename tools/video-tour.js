// فيديوهات تعريفية لولي الأمر والمعلم (قرار صاحب المشروع 8 ديسمبر 2026): تسجيل لشاشة التطبيق الحقيقي خطوة خطوة،
// بكتابة على الشاشة بلا صوت، بنسختين: العربية (app/v2) والإنجليزية (dist/en-www).
//   node tools/video-tour.js 1 ar|en     ← dist/videos/<رقم>-<لغة>.mp4
// كل خطوة: لقطة 1920×1080 فيها إطار حول العنصر المقصود وشريط الشرح، تُعرض ثوانيَ، ثم انتقال ناعم (ffmpeg xfade).
// الاسم في الفيديو متخيَّل (نور / Noor)، ولا بيانات حقيقية.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const [num, lang] = [process.argv[2] || '1', process.argv[3] || 'ar'];
const WWW = path.join(ROOT, lang === 'en' ? 'dist/en-www' : 'app/v2');
const OUT = path.join(ROOT, 'dist/videos'); const TMP = path.join(OUT, `frames-${num}-${lang}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });

const T = (ar, en) => (lang === 'en' ? en : ar);
const RTL = lang !== 'en';

/* خادم محلي صغير للتطبيق المبني */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(WWW) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

/* الطبقة فوق الصفحة: إطار التنبيه وشريط الشرح وبطاقة العنوان */
const OVERLAY = ({ rtl }) => {
  const css = `
  #vt-ring{position:fixed;z-index:99998;border:4px solid #FF6B57;border-radius:18px;box-shadow:0 0 0 9999px rgba(30,20,10,.28),0 0 24px rgba(255,107,87,.8);pointer-events:none;transition:none}
  #vt-cap{position:fixed;z-index:99999;left:50%;transform:translateX(-50%);bottom:16px;width:min(940px,94vw);background:rgba(22,40,52,.94);color:#fff;
    font:600 22px/1.5 'IBM Plex Sans Arabic','Noto Sans SC',sans-serif;padding:12px 22px;border-radius:14px;direction:${rtl ? 'rtl' : 'ltr'};text-align:${rtl ? 'right' : 'left'};box-shadow:0 8px 30px rgba(0,0,0,.25)}
  #vt-cap small{display:block;font-weight:400;font-size:17px;opacity:.85;margin-top:4px}
  #vt-step{position:fixed;z-index:99999;top:16px;${rtl ? 'left' : 'right'}:18px;background:#2BB3A3;color:#fff;font:600 15px 'IBM Plex Sans Arabic',sans-serif;padding:4px 12px;border-radius:999px;direction:${rtl ? 'rtl' : 'ltr'}}
  #vt-card{position:fixed;inset:0;z-index:100000;background:#FFF6E3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;direction:${rtl ? 'rtl' : 'ltr'};font-family:'IBM Plex Sans Arabic',sans-serif;text-align:center}
  #vt-card img{height:150px}
  #vt-card h1{font-size:48px;color:#C8442F;margin:0}
  #vt-card h2{font-size:30px;color:#1F5F5A;margin:0;font-weight:600}
  #vt-card p{font-size:21px;color:#5b4a3a;margin:0;max-width:820px;line-height:1.6}`;
  const s = document.createElement('style'); s.id = 'vt-style'; s.textContent = css; document.head.appendChild(s);
  document.body.style.paddingBottom = '260px'; /* ليقع آخر عنصر فوق شريط الشرح */
};

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 }, deviceScaleFactor: 1.875 });
  const frames = [];
  const prep = async () => { await page.evaluate(OVERLAY, { rtl: RTL }); };
  const clear = async () => page.evaluate(() => ['vt-ring', 'vt-cap', 'vt-step', 'vt-card'].forEach((i) => document.getElementById(i)?.remove()));
  const goto = async (u) => { await page.goto(base + u); await page.waitForTimeout(900); await prep(); };
  const top = async () => { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250); };

  /* خطوة: إطار حول العنصر (إن وُجد) وشرح في الأسفل، ثم لقطة تُعرض «hold» ثانية */
  let stepNo = 0; const TOTAL = { 1: 4 }[num] || 4;
  async function step(cap, { hl, sub, hold = 4.5, scroll = true, pad = 8 } = {}) {
    await clear(); if (!(await page.$('#vt-style'))) await prep();
    if (hl) {
      const el = page.locator(hl).first();
      if (scroll) { await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(350); }
      const b = await el.boundingBox();
      if (b) await page.evaluate(({ b, pad }) => { const r = document.createElement('div'); r.id = 'vt-ring'; Object.assign(r.style, { left: b.x - pad + 'px', top: b.y - pad + 'px', width: b.width + 2 * pad + 'px', height: b.height + 2 * pad + 'px' }); document.body.appendChild(r); }, { b, pad });
    }
    await page.evaluate(({ cap, sub, tag }) => {
      const c = document.createElement('div'); c.id = 'vt-cap'; c.textContent = cap; if (sub) { const s = document.createElement('small'); s.textContent = sub; c.appendChild(s); } document.body.appendChild(c);
      const t = document.createElement('div'); t.id = 'vt-step'; t.textContent = tag; document.body.appendChild(t);
    }, { cap, sub, tag: T(`الفيديو ${num} من ${TOTAL}`, `Video ${num} of ${TOTAL}`) });
    await page.waitForTimeout(150);
    const f = path.join(TMP, `${String(++stepNo).padStart(2, '0')}.png`); await page.screenshot({ path: f }); frames.push([f, hold]);
    await clear();
  }
  async function card(h1, h2, p, hold = 4) {
    await clear(); if (!(await page.$('#vt-style'))) await prep();
    await page.evaluate(({ h1, h2, p }) => { const d = document.createElement('div'); d.id = 'vt-card'; d.innerHTML = `<img src="img/lammah-1.webp" alt=""><h1></h1><h2></h2><p></p>`; d.querySelector('h1').textContent = h1; d.querySelector('h2').textContent = h2; d.querySelector('p').textContent = p; document.body.appendChild(d); }, { h1, h2, p });
    await page.waitForTimeout(400);
    const f = path.join(TMP, `${String(++stepNo).padStart(2, '0')}.png`); await page.screenshot({ path: f }); frames.push([f, hold]);
    await clear();
  }

  const APP = T('رحلة داخل جسمي', 'Journey Inside My Body');
  const NAME = T('نور', 'Noor');

  if (num === '1') {
    await goto('index.html');
    await card(APP, T('كيف نبدأ؟', 'Getting started'), T('دليل مصوّر لولي الأمر والمعلم: من أول تشغيل حتى أول درس.', 'A step-by-step guide for parents and teachers: from the first launch to the first lesson.'), T(4.2, 4.5));
    await step(T('أنشئوا حساباً لكل طفل.', 'The first time: create an account for each child.'),
      { hl: '#newAccount', sub: T('يعمل التطبيق بلا إنترنت، ويُحفظ التقدّم على هذا الجهاز.', 'The app works offline, and everything is saved on this device only.'), hold: T(6.5, 4.5) });
    await page.click('#newAccount'); await page.waitForTimeout(500);
    await step(T('لنجرّب مع نور. نكتب اسمها هنا.', 'Lammah welcomes your child and asks for their name.'), { hl: '#nm', hold: T(3.8, 4.5) });
    await page.fill('#nm', NAME); await page.click('[data-g="f"]'); await page.waitForTimeout(300);
    await step(T('نختار «بنت»، فتظهر لنور بطلةٌ ترافقها في الصور.', 'Choose “Boy” or “Girl”: the pictures show a boy or a girl hero to match.'), { hl: '.pick', hold: T(4.6, 4.5) });
    await step(T('ثم نضغط «هيّا نبدأ».', 'Then tap “Let’s start!”.'), { hl: '#go', hold: T(3.5, 3) });
    await page.click('#go'); await page.waitForTimeout(1300); await prep(); await top();
    await step(T(`هذه صفحة ${NAME}. الزرّ الأحمر يأخذها إلى درسها التالي.`, `This is ${NAME}’s page. The red button always takes her to her next lesson.`), { hl: '#resume', scroll: false, pad: 6, hold: T(5.1, 4.5) });
    await step(T('وإن احتارت، تضغط الزرّ الأصفر «من أين أبدأ؟».', '“Where do I start?”: a few short questions that suggest a starting point. Optional.'), { hl: '#special a', scroll: false, hold: T(4.2, 4.5) });
    await page.click('#special a'); await page.waitForTimeout(1200); await prep();
    await step(T('أسئلة قصيرة ليست اختباراً، تقترح لها من أين تبدأ. والدروس كلها مفتوحة أمامها.', 'It isn’t a graded test, and every lesson stays open: the suggestion never locks anything.'), { hold: T(6.9, 5) });
    await page.goBack(); await page.waitForTimeout(1200); await prep(); await top();
    await step(T('هذه إحدى عشرة وحدة. تضغط نور على وحدة لترى دروسها.', 'The eleven units, in journey order. Tap a unit to open its lessons; the circle shows how much is done.'), { hl: '#units > *:first-child', hold: T(5.1, 5.5), scroll: false });
    await step(T('وإذا خطر لها سؤال لم يُجب عنه الدرس، تكتبه هنا لتعود إليه.', '“My saved questions”: a question the lesson didn’t answer? Write it here and come back to it.'), { hl: '#q', hold: T(6, 5) });
    await step(T('وتتابعون تقدّمها من «لوليّ الأمر والمعلّم» أسفل الصفحة.', 'And for you: “For parents and teachers” at the bottom of the page, to follow your child’s progress (video 3).'),
      { hl: T('a:has-text("لولي الأمر والمعلم")', 'a:has-text("For parents and teachers")'), hold: T(4.6, 5) });
    await card(APP, T('جاهزون!', 'All set!'), T('في الفيديو التالي نرى كيف يسير الدرس.', 'Next: how does a lesson work? (video 2)'), T(4.6, 3.5));
  }

  await browser.close(); server.close();

  /* التجميع: كل لقطة تُعرض مدتها، وبينها انتقال 0.5 ث */
  const X = 0.5, args = ['-y'];
  frames.forEach(([f, d], i) => args.push('-loop', '1', '-t', String(d + (i < frames.length - 1 ? X : 0)), '-framerate', '30', '-i', f));
  let fc = '', last = '[0:v]', off = 0;
  frames.forEach(([, d], i) => { if (!i) { off = d; return; } fc += `${last}[${i}:v]xfade=transition=fade:duration=${X}:offset=${off.toFixed(2)}[v${i}];`; last = `[v${i}]`; off += d; });
  fc += `${last}format=yuv420p,scale=1920:1080[out]`;
  fs.mkdirSync(OUT, { recursive: true });
  const out = path.join(OUT, `${num}-${lang}.mp4`);
  execFileSync('ffmpeg', [...args, '-filter_complex', fc, '-map', '[out]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-r', '30', '-movflags', '+faststart', out], { stdio: 'ignore' });
  { let t = 0; const lines = frames.map(([, d], i) => { const a = t; t += d; return `${i + 1}\t${a.toFixed(1)}\t${t.toFixed(1)}`; }); fs.writeFileSync(out.replace(/\.mp4$/, '-timing.tsv'), lines.join('\n') + '\n'); }
  console.log(`${out}: ${frames.length} لقطة، ${frames.reduce((s, [, d]) => s + d, 0).toFixed(1)} ث`);
})().catch((e) => { console.error(e); process.exit(1); });
