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
/* العربية: نص التعليق المشكول في tools/video-narration-ar.json هو المصدر؛ الكتابة على الشاشة هو نفسه بلا تشكيل */
const NARR = lang === 'en' ? null : (JSON.parse(fs.readFileSync(path.join(__dirname, 'video-narration-ar.json'), 'utf8'))[num] || null);
const plain = (t) => t.replace(/[\u064B-\u0652\u0670]/g, '').replace('«ألف»', '«أ»').replace('«باء»', '«ب»');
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
  #vt-cap{position:fixed;z-index:99999;top:50%;transform:translateY(-50%);${rtl ? 'right' : 'left'}:22px;width:330px;background:rgba(22,40,52,.95);color:#fff;
    font:600 23px/1.55 'IBM Plex Sans Arabic','Noto Sans SC',sans-serif;padding:20px 22px;border-radius:18px;direction:${rtl ? 'rtl' : 'ltr'};text-align:${rtl ? 'right' : 'left'};box-shadow:0 8px 30px rgba(0,0,0,.25)}
  #vt-cap small{display:block;font-weight:400;font-size:19px;opacity:.88;margin-top:10px}
  #vt-step{position:fixed;z-index:99999;top:16px;${rtl ? 'left' : 'right'}:18px;background:#2BB3A3;color:#fff;font:600 18px 'IBM Plex Sans Arabic',sans-serif;padding:5px 14px;border-radius:999px;direction:${rtl ? 'rtl' : 'ltr'}}
  #vt-card{position:fixed;inset:0;z-index:100000;background:#FFF6E3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;direction:${rtl ? 'rtl' : 'ltr'};font-family:'IBM Plex Sans Arabic',sans-serif;text-align:center}
  #vt-card img{height:180px}
  #vt-card h1{font-size:58px;color:#C8442F;margin:0}
  #vt-card h2{font-size:36px;color:#1F5F5A;margin:0;font-weight:600}
  #vt-card p{font-size:25px;color:#5b4a3a;margin:0;max-width:980px;line-height:1.6}`;
  const s = document.createElement('style'); s.id = 'vt-style'; s.textContent = css; document.head.appendChild(s);
  document.body.style.paddingBottom = '120px'; /* ليتوسط آخر عنصر في الشاشة */
};

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  const frames = [];
  const prep = async () => { await page.evaluate(OVERLAY, { rtl: RTL }); };
  const clear = async () => page.evaluate(() => ['vt-ring', 'vt-cap', 'vt-step', 'vt-card'].forEach((i) => document.getElementById(i)?.remove()));
  const goto = async (u) => { await page.goto(base + u); await page.waitForTimeout(900); await prep(); };
  const top = async () => { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250); };

  /* خطوة: إطار حول العنصر (إن وُجد) وشرح في الأسفل، ثم لقطة تُعرض «hold» ثانية */
  let stepNo = 0; const TOTAL = { 1: 4 }[num] || 4;
  /* مدة اللقطة إن لم تُعطَ: على طول جملة التعليق (العربية أبطأ قليلاً)، ووقفة قصيرة */
  const auto = (...t) => { const w = t.filter(Boolean).join(' ').split(/\s+/).length; return Math.max(3.3, Math.round((w / (lang === 'en' ? 2.5 : 2.0) + 1.1) * 10) / 10); };
  async function step(cap, { hl, sub, hold, scroll = true, pad = 8 } = {}) {
    let say = [cap, sub].filter(Boolean).join(' ');
    if (NARR && NARR[stepNo]) { say = NARR[stepNo]; cap = plain(say); sub = undefined; hold = Math.max(hold || 0, auto(cap)); }
    if (hold === undefined) hold = auto(cap, sub);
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
    const f = path.join(TMP, `${String(++stepNo).padStart(2, '0')}.png`); await page.screenshot({ path: f }); frames.push([f, hold, say]);
    await clear();
  }
  async function card(h1, h2, p, hold) {
    let say = [h2, p].filter(Boolean).join('. ').replace(/([؟?!])\. /, '$1 ');
    if (NARR && NARR[stepNo]) { say = NARR[stepNo]; hold = Math.max(hold || 0, auto(plain(say))); }
    if (hold === undefined) hold = auto(h2, p);
    await clear(); if (!(await page.$('#vt-style'))) await prep();
    await page.evaluate(({ h1, h2, p }) => { const d = document.createElement('div'); d.id = 'vt-card'; d.innerHTML = `<img src="img/lammah-1.webp" alt=""><h1></h1><h2></h2><p></p>`; d.querySelector('h1').textContent = h1; d.querySelector('h2').textContent = h2; d.querySelector('p').textContent = p; document.body.appendChild(d); }, { h1, h2, p });
    await page.waitForTimeout(400);
    const f = path.join(TMP, `${String(++stepNo).padStart(2, '0')}.png`); await page.screenshot({ path: f }); frames.push([f, hold, say]);
    await clear();
  }

  const APP = T('رحلة داخل جسمي', 'Journey Inside My Body');
  const NAME = T('نور', 'Noor');

  if (num === '1') {
    await goto('index.html');
    await card(APP, T('كيف نبدأ؟', 'Getting started'), T('دليل مصوّر لولي الأمر والمعلم: من أول تشغيل حتى أول درس.', 'A step-by-step guide for parents and teachers: from the first launch to the first lesson.'), T(4.2, 4.5));
    await step(T('أنشئوا حساباً لكل طفل.', 'Create an account for each child.'),
      { hl: '#newAccount', sub: T('يعمل التطبيق بلا إنترنت، ويُحفظ التقدّم على هذا الجهاز.', 'The app works offline, and progress is saved on this device.'), hold: T(6.5, 6.5) });
    await page.click('#newAccount'); await page.waitForTimeout(500);
    await step(T('لنجرّب مع نور. نكتب اسمها هنا.', 'Let’s try it with Noor. We type her name here.'), { hl: '#nm', hold: T(3.8, 4.2) });
    await page.fill('#nm', NAME); await page.click('[data-g="f"]'); await page.waitForTimeout(300);
    await step(T('نختار «بنت»، فتظهر لنور بطلةٌ ترافقها في الصور.', 'We choose “Girl”, so a girl hero joins Noor in the pictures.'), { hl: '.pick', hold: T(4.6, 5) });
    await step(T('ثم نضغط «هيّا نبدأ».', 'Then we tap “Let’s start!”.'), { hl: '#go', hold: T(3.5, 3.3) });
    await page.click('#go'); await page.waitForTimeout(1300); await prep(); await top();
    await step(T(`هذه صفحة ${NAME}. الزرّ الأحمر يأخذها إلى درسها التالي.`, `This is ${NAME}’s page. The red button takes her to her next lesson.`), { hl: '#resume', scroll: false, pad: 6, hold: T(5.1, 5.2) });
    await step(T('وإن احتارت، تضغط الزرّ الأصفر «من أين أبدأ؟».', 'If she isn’t sure, she taps the yellow button: “Where do I start?”'), { hl: '#special a', scroll: false, hold: T(4.2, 5.2) });
    await page.click('#special a'); await page.waitForTimeout(1200); await prep();
    await step(T('أسئلة قصيرة ليست اختباراً، تقترح لها من أين تبدأ. والدروس كلها مفتوحة أمامها.', 'A few short questions, not a test, suggest where to begin. Every lesson stays open to her.'), { hold: T(6.9, 6.6) });
    await page.goBack(); await page.waitForTimeout(1200); await prep(); await top();
    await step(T('هذه إحدى عشرة وحدة. تضغط نور على وحدة لترى دروسها.', 'Here are the eleven units. Noor taps a unit to see its lessons.'), { hl: '#units > *:first-child', hold: T(5.1, 5.2), scroll: false });
    await step(T('وإذا خطر لها سؤال لم يُجب عنه الدرس، تكتبه هنا لتعود إليه.', 'If a question comes up that the lesson didn’t answer, she writes it here to come back to.'), { hl: '#q', hold: T(6, 6.9) });
    await step(T('وتتابعون تقدّمها من «لوليّ الأمر والمعلّم» أسفل الصفحة.', 'You can follow her progress from “For parents and teachers” at the bottom of the page.'),
      { hl: T('a:has-text("لولي الأمر والمعلم")', 'a:has-text("For parents and teachers")'), hold: T(4.6, 6) });
    await card(APP, T('جاهزون!', 'All set!'), T('في الفيديو التالي نرى كيف يسير الدرس.', 'In the next video, we’ll see how a lesson works.'), T(4.6, 4.6));
  }

  if (num === '2') {
    /* حساب «نور» قبل الدخول، ثم مشاهد مختارة من الدرس الأول بـ show(i) */
    const scene = async (i) => { await page.evaluate((i) => show(i), i); await page.waitForTimeout(900); await prep(); await top(); };
    /* جولة تمهيدية بحساب مؤقت تعرف الجواب الصحيح لكل سؤال، ثم حساب «نور» يجيب كما يجيب طفل حقيقي */
    await page.goto(base + 'index.html'); await page.evaluate(() => Atlas.create({ name: 'tmp', gender: 'f' }));
    await page.goto(base + 'U01.L01.html'); await page.evaluate(() => window.Atlas?.ready); await page.waitForTimeout(600);
    const RIGHT = {}; const nScenes = await page.evaluate(() => SCENES.length);
    for (let i = 0; i < nScenes; i++) { await page.evaluate((i) => show(i), i); await page.waitForTimeout(250);
      const n = (await page.$$('#main .opt.has-say')).length; if (!n) continue;
      for (let k = 0; k < n; k++) { const t = await page.evaluate((k) => { const o = document.querySelectorAll('#main .opt.has-say')[k]; o.click(); return o.textContent.trim(); }, k); await page.waitForTimeout(250);
        if (await page.$('#main .fb.ok')) { RIGHT[i] = t; break; } } }
    await page.goto(base + 'index.html'); await page.evaluate((n) => Atlas.create({ name: n, gender: 'f' }), NAME);
    await goto('U01.L01.html'); await page.evaluate(() => window.Atlas?.ready);
    const answer = async (i) => { await page.evaluate((i) => show(i), i); await page.waitForTimeout(300); await page.evaluate((t) => [...document.querySelectorAll('#main .opt.has-say')].find((o) => o.textContent.trim() === t)?.click(), RIGHT[i]); await page.waitForTimeout(300); };
    const mark = async (fn) => page.evaluate(fn);  // يضع data-vt على العنصر المقصود
    await card(APP, T('كيف يسير الدرس؟', 'How does a lesson work?'), T('لنرافق نور في درسها الأول.', 'Let’s follow Noor through her first lesson.'), T(4.6, 4.6));
    await scene(0);
    await step(T('يبدأ كل درس بقصة ومهمة. وتختار نور مستواها: «أ» لسن 8 و9، أو «ب» لسن 10 إلى 12.', 'Each lesson starts with a story and a mission. Noor chooses her level: A for ages 8 to 9, or B for 10 to 12.'), { hl: '.lvl', hold: T(7.2, 7.4) });
    await top();
    await step(T('الشريط في الأعلى يبيّن كم قطعت من الدرس، والنجوم تجمعها من إجاباتها.', 'The bar at the top shows how far she has come, and she collects stars from her answers.'), { hl: 'header', scroll: false, hold: T(5.8, 5.6) });
    await step(T('زر السماعة يقرأ لها ما على الشاشة.', 'The speaker button reads the screen aloud to her.'), { hl: '#spkBtn', scroll: false, hold: T(3.8, 4) });
    await step(T('والقلم لكم: اكتبوا ملاحظة على أي شاشة، فتُجمع في شاشة ولي الأمر لترسلوها إلينا.', 'The pencil is for you: write a note about any screen. Your notes collect in the parent screen, ready to send to us.'), { hl: '#noteBtn', scroll: false, hold: T(6.4, 7) });
    await scene(1);
    await step(T('وتُفتتح بعض الدروس بآية أو حديث. التلاوة بصوت قارئ حقيقي، ولا يقرأ الصوت الآلي القرآن أبداً.', 'Some lessons open with a verse or a hadith. The recitation is a real reciter’s voice; the computer voice never reads the Qur’an.'), { hl: '#main button:has-text("' + T('استمع', 'Listen') + '")', hold: T(7.2, 7.6) });
    if (lang === 'en') await step('Its English meaning appears below. The translator’s notes stay folded away for parents and teachers.', { hl: 'details.en-fn', hold: 6.6 });
    await scene(3);
    await step(T('ثم تستكشف نور: هنا تضغط أجزاء الجسم. ويبقى «التالي» رمادياً حتى تُتمّ النشاط.', 'Then Noor explores. Here she taps each part of the body. “Next” stays grey until the activity is done.'), { hl: '#nextBtn', scroll: false, hold: T(6.6, 7) });
    for (const h of (await page.$$('.hot')).slice(0, 3)) { await h.evaluate((e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); await page.waitForTimeout(250); }
    await mark(() => { const n = [...document.querySelectorAll('#main small.note')].pop(); (n.closest('.card') || n.parentElement).setAttribute('data-vt', '1'); });
    await step(T('ومع كل مصطلح جديد اسمه بالإنجليزية والصينية.', 'Each new word comes with its Arabic and Chinese names, and pinyin to help with spelling.'), { hl: '[data-vt]', hold: T(4.4, 6.6) });
    /* سؤال: جواب خطأ لنرى التغذية الراجعة */
    /* سؤال: جوابان خطأ، فيظهر «أرني الصواب ولماذا» */
    await scene(7);
    await page.evaluate((t) => { [...document.querySelectorAll('#main .opt.has-say')].filter((o) => o.textContent.trim() !== t).slice(0, 2).forEach((o) => o.click()); }, RIGHT[7]); await page.waitForTimeout(700);
    await step(T('والجواب الخطأ لا يُوبَّخ عليه: تفكّر من جديد، وبعد محاولتين ترى الجواب الصحيح وسببه إن أرادت.', 'A wrong answer is never scolded: she thinks again, and after two tries she can see the right answer and why.'), { hl: '#main .opt.reveal', hold: T(7, 7) });
    for (const i of Object.keys(RIGHT).map(Number).filter((i) => i !== 7)) await answer(i);
    await scene(12);
    await step(T('وفي بعض الخطوات تجربة في البيت، بأدوات بسيطة ومساعدة كبير.', 'Some steps are experiments at home, with simple tools and an adult’s help.'), { hold: T(4.8, 5) });
    await scene(24);
    await step(T('وتتعرّف على علماء من حضارتنا وغيرها، وكيف عرفوا ما عرفوه.', 'She also meets scientists from our civilization and beyond, and learns how they found things out.'), { hold: T(5.2, 6) });
    await scene(27);
    await step(T('و«في حياتي» يربط كل درس بموقف حقيقي.', '“In my life” links each lesson to a real situation.'), { hold: T(3.8, 4.2) });
    await scene(31);
    await step(T('وفي آخر الدرس ترى نور ما تعلّمته، وتنتظركم إجاباتها المكتوبة في شاشة ولي الأمر.', 'At the end, Noor sees what she has learned, and her written answers wait for you in the parent screen.'), { hold: T(6.4, 6.6) });
    await card(APP, T('اختبار وذاكرة', 'Test and memory'), T('ولكل درس اختبار قصير، وبعد أيام يعيد التطبيق أسئلة ليتأكد مما بقي في ذاكرتها. في الفيديو التالي: شاشة ولي الأمر.', 'Each lesson has a short test, and a few days later the app brings back questions to see what she remembers. Next video: the parent screen.'), T(8.6, 8.4));
  }

  if (num === '3') {
    /* بيانات واقعية: «نور» أنهت درسي الوحدة الأولى وأجابت إجابتين مكتوبتين (والأجوبة الصحيحة تُعرف بحساب مؤقت) */
    const LIDS = ['U01.L01', 'U01.L02'];
    const ANS = T(['الأذن على جانب الرأس، فوق العنق قليلاً.', 'قست ثلاث مرات وأخذت الرقم الأوسط، لأن مرة واحدة لا تكفي.'], ['The ear is on the side of the head, a little above the neck.', 'I measured three times and took the middle number, because one try is not enough.']);
    const RIGHT = {};
    await page.goto(base + 'index.html'); await page.evaluate(() => Atlas.create({ name: 'tmp', gender: 'f' }));
    for (const id of LIDS) { RIGHT[id] = {}; await page.goto(base + id + '.html'); await page.waitForTimeout(500); const n = await page.evaluate(() => SCENES.length);
      for (let i = 0; i < n; i++) { await page.evaluate((i) => show(i), i); await page.waitForTimeout(150); const k = (await page.$$('#main .opt.has-say')).length;
        for (let j = 0; j < k; j++) { const t = await page.evaluate((j) => { const o = document.querySelectorAll('#main .opt.has-say')[j]; o.click(); return o.textContent.trim(); }, j); await page.waitForTimeout(150); if (await page.$('#main .fb.ok')) { RIGHT[id][i] = t; break; } } } }
    await page.goto(base + 'index.html'); await page.evaluate((n) => Atlas.create({ name: n, gender: 'f' }), NAME);
    for (const [x, id] of LIDS.entries()) { await page.goto(base + id + '.html'); await page.waitForTimeout(500); const n = await page.evaluate(() => SCENES.length);
      for (let i = 0; i < n; i++) { await page.evaluate((i) => show(i), i); await page.waitForTimeout(180);
        if (RIGHT[id][i]) { await page.evaluate((t) => [...document.querySelectorAll('#main .opt.has-say')].find((o) => o.textContent.trim() === t)?.click(), RIGHT[id][i]); await page.waitForTimeout(150); }
        const ta = await page.$('#main textarea#ans'); if (ta) { await ta.fill(ANS[x]); await page.waitForTimeout(150); } } }
    const markSec = async () => page.evaluate(() => { document.querySelectorAll('[data-vt]').forEach((e) => e.removeAttribute('data-vt'));
      const secs = [...document.querySelectorAll('#top > .sec')]; secs[0]?.setAttribute('data-vt', 'where'); secs[1]?.setAttribute('data-vt', 'wait');
      const d = document.getElementById('dinner'); d?.nextElementSibling?.setAttribute('data-vt', 'review'); });

    await card(APP, T('شاشة ولي الأمر', 'The parent screen'), T('تابعوا تقدّم الطفل، وحاوروه فيما يتعلّمه.', 'Follow your child’s progress, and talk with them about what they learn.'));
    await goto('index.html'); await top();
    await step(T('شاشة ولي الأمر في أسفل صفحة الطفل: «لولي الأمر والمعلم».', 'The parent screen is at the bottom of the child’s page: “For parents and teachers”.'), { hl: T('a:has-text("لولي الأمر والمعلم")', 'a:has-text("For parents and teachers")') });
    await goto('review.html');
    await step(T('وهي مقفلة برمز. في أول مرة اختاروا رمزاً من 4 إلى 12 رقماً.', 'It is locked with a code. The first time, choose a code of 4 to 12 digits.'), { hl: '#gateForm' });
    await page.fill('#guardianPin', '2580'); await page.fill('#guardianConfirm', '2580'); await page.click('#guardianGo'); await page.waitForTimeout(900); await prep();
    await step(T('ثم اكتبوا رمز الاستعادة على ورقة واحفظوه بعيداً عن الطفل؛ تحتاجونه إن نسيتم الرمز.', 'Then write the recovery code on paper and keep it away from the child. You need it if you forget your code.'), { hl: '#recShow' });
    await page.check('#recDone'); await page.click('#recCont'); await page.waitForTimeout(1200); await prep(); await top(); await markSec();
    await step(T(`أولاً: أين وصلت ${NAME}؛ كم درساً أنهت، وما درسها التالي.`, `First: where ${NAME} is up to. How many lessons she has finished, and her next lesson.`), { hl: '[data-vt="where"]' });
    await step(T('ثم إجاباتها المكتوبة التي تنتظر تقييمكم.', 'Then her written answers, waiting for your rating.'), { hl: '[data-vt="wait"]' });
    await page.click('[data-vt="wait"] .item'); await page.waitForTimeout(900); await prep();
    await step(T('تقرؤون إجابتها بجانب إجابة نموذجية، وتقيّمونها: 0 أو 1 أو 2.', 'You read her answer next to a model answer, and rate it 0, 1 or 2.'), { hl: '.rub' });
    await page.evaluate(() => document.querySelectorAll('.rub button')[2]?.click()); await page.waitForTimeout(500);
    await top(); await markSec();
    await step(T('وبعض الدروس، مثل درس البلوغ، لا تظهر حتى تأذنوا بها، لكل طفل وحده.', 'Some lessons, like puberty, stay hidden until you allow them, for each child separately.'), { hl: '#gates' });
    await page.evaluate(() => document.querySelector('#dinner details')?.setAttribute('open', ''));
    await step(T('«اسألها على العشاء»: سؤال من آخر دروسها، وما نأمل أن نسمعه منها.', '“Ask her at dinner”: a question from her latest lessons, and what we hope to hear from her.'), { hl: '#dinner' });
    await step(T('وإن قلّ اختبار عن 60%، أو ضعفت عودة الذاكرة، يظهر الدرس هنا لتراجعوه معها.', 'If a test falls below 60 percent, or her memory check is weak, the lesson appears here to review with her.'), { hl: '[data-vt="review"]' });
    await step(T('وهنا تُجمع ملاحظاتكم من زر القلم، جاهزة لترسلوها إلينا.', 'Your notes from the pencil button collect here, ready to send to us.'), { hl: '#pnotes' });
    await step(T('والأدوات المتقدمة: النسخ الاحتياطي، ورمز ولي الأمر، والطباعة، والتلاوات. وتفصيلها في الفيديو التالي.', 'Advanced tools: backup, the parent code, printing and recitations. More in the next video.'), { hl: 'details#adv' });
    await top();
    await step(T('وحين تنتهون، اقفلوا الشاشة لتبقى لكم وحدكم.', 'When you finish, lock the screen so it stays yours.'), { hl: '#lockGuardian', scroll: false });
    await card(APP, T('جاهزون!', 'All set!'), T('في الفيديو التالي: النسخ الاحتياطي والتحديث.', 'Next video: backup and updates.'));
  }

  if (num === '4') {
    await page.goto(base + 'index.html'); await page.evaluate((n) => Atlas.create({ name: n, gender: 'f' }), NAME);
    await card(APP, T('النسخ الاحتياطي والتحديث', 'Backup and updates'), T('كيف تحفظون تقدّم الأطفال، وكيف يصل التطبيقَ تحديثٌ بلا إنترنت.', 'How to keep your children’s progress safe, and how updates arrive without the internet.'));
    await goto('review.html');
    await page.fill('#guardianPin', '2580'); await page.fill('#guardianConfirm', '2580'); await page.click('#guardianGo'); await page.waitForTimeout(800);
    await page.check('#recDone'); await page.click('#recCont'); await page.waitForTimeout(1200); await prep();
    const open = async (sel) => { await page.evaluate((sel) => document.querySelector(sel)?.setAttribute('open', ''), sel); await page.waitForTimeout(300); };
    await open('details#adv');
    await step(T('من «أدوات متقدمة» في شاشة ولي الأمر: «نسخة كاملة للطفل الحالي» تحفظ تقدّمه كله في ملف واحد. احفظوه خارج الجهاز.', 'In the parent screen, open “Advanced tools”. “Full backup of the current child” saves all her progress in one file. Keep it off the device.'), { hl: '#backup' });
    await step(T('أو نسخة واحدة لكل أطفال الجهاز.', 'Or one copy for all the children on this device.'), { hl: '#rescueAll' });
    await step(T('ولإرجاع نسخة، على هذا الجهاز أو على جهاز جديد: «استعادة نسخة».', 'To bring a copy back, on this device or a new one, use “Restore a backup”.'), { hl: '#restore' });
    await step(T('وتقرير مقروء أو مطبوع، لتشاركوه مع المعلم.', 'A readable report, or a printout, to share with a teacher.'), { hl: '#exp' });
    await step(T('وإن ضاع رمز الاستعادة، أنشئوا رمزاً جديداً من هنا.', 'Lost the recovery code? Make a new one here.'), { hl: '#newRec' });
    await open('details#updBox');
    await step(T('وتصل تصحيحات المحتوى في «حزمة تحديث» موقّعة، تستوردونها هنا بلا إنترنت وبلا إعادة تثبيت.', 'Content fixes arrive as a signed update pack. Import it here, without the internet and without reinstalling.'), { hl: 'details#updBox' });
    await step(T('ولا يقبل التطبيق إلا حزمة موقّعة من المطوّر، ويبقى تقدّم الأطفال كما هو.', 'The app accepts only packs signed by the developer, and the children’s progress stays as it is.'), { hl: '#updImport' });
    await open('details#voiceBox');
    await step(T('ولاحقاً تحلّ حزم الصوت المسجَّل محلّ القارئ الآلي.', 'Later, recorded narration packs can replace the computer voice.'), { hl: 'details#voiceBox' });
    await open('details#quranBox');
    await step(T('وفي «تلاوة الآيات»: تلاوة الشيخ المنشاوي مرفقة بالتطبيق، ويمكنكم أن تسجّلوا تلاوتكم أو ترفعوا ملفاً.', 'In “Verse recitation”: Sheikh al-Minshawi’s recitation comes with the app, and you can record your own or upload a file.'), { hl: 'details#quranBox > summary' });
    await card(APP, T('انتهينا!', 'That’s it!'), T('وفي «دليل ولي الأمر» داخل التطبيق تفصيل أكثر.', 'The parent’s guide inside the app has more detail.'));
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
  { let t = 0; const lines = frames.map(([, d], i) => { const a = t; t += d; return `${i + 1}\t${a.toFixed(1)}\t${t.toFixed(1)}\t${frames[i][2] || ''}`; }); fs.writeFileSync(out.replace(/\.mp4$/, '-timing.tsv'), lines.join('\n') + '\n'); }
  console.log(`${out}: ${frames.length} لقطة، ${frames.reduce((s, [, d]) => s + d, 0).toFixed(1)} ث`);
})().catch((e) => { console.error(e); process.exit(1); });
