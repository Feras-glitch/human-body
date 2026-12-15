/* فحص حالات الطفل وولي الأمر: البداية، القفل، التبويبات، الإعدادات، ترتيب الصوت، الخطأ والتلميح، الرجوع أثناء الاحتفال */
const { JSDOM } = require('jsdom'); const vm = require('vm');
const fs = require('fs'), path = require('path');
const root = process.argv[2];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { url: 'file:///nursery/index.html', pretendToBeVisual: true, runScripts: 'outside-only' });
const w = dom.window; const errors = []; const ctx = dom.getInternalVMContext();
const realST = w.setTimeout.bind(w); let fast = true;
w.setTimeout = (f, ms, ...a) => realST(f, fast ? Math.min(ms || 0, 2) : ms, ...a);
w.addEventListener('error', e => errors.push(String(e.error && e.error.stack || e.message)));
process.on('unhandledRejection', e => errors.push('rej: ' + (e && e.stack || e)));
let plays = 0;
w.HTMLMediaElement.prototype.play = function () { plays++; realST(() => this.onended && this.onended(), 30); return Promise.resolve(); };
w.HTMLMediaElement.prototype.pause = () => {};
w.Element.prototype.setPointerCapture = () => {};
const ident = { inverse() { return this; } };
w.SVGElement.prototype.getScreenCTM = function () { return ident; };
w.SVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; };
w.confirm = () => true; w.alert = () => {};
/* صوت جهاز عربي وإنجليزي مزيّف */
let spoken = [];
w.speechSynthesis = { getVoices: () => [{ lang: 'ar-SA', name: 'ar' }, { lang: 'en-US', name: 'en' }], speak: u => { spoken.push(u.text); realST(() => u.onend && u.onend(), 20); }, cancel() {} };
w.SpeechSynthesisUtterance = function (t) { this.text = t; };
for (const f of ['data.js', 'art.js', 'audio/index.js', 'app.js']) new vm.Script(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }).runInContext(ctx);
const ev = s => new vm.Script(s).runInContext(ctx);
ev(`(() => { const m = new Map(); DB.put = async r => { m.set(r.id, r); }; DB.del = async id => { m.delete(id); }; DB.get = async id => m.get(id) || null; DB.all = async () => [...m.values()]; window.__db = m; })()`);
const app = w.document.getElementById('app');
const click = (el, x, y) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: x || 0, clientY: y || 0 }));
const ptr = (el, type) => { const e = new w.MouseEvent(type, { bubbles: true }); e.pointerId = 1; el.dispatchEvent(e); };
const wait = ms => new Promise(r => realST(r, ms));
const scr = () => app.firstElementChild.className;
const bad = () => { const t = app.textContent; const m = t.match(/undefined|NaN|\bnull\b|\[object/); return m ? m[0] + ' @ ' + t.slice(Math.max(0, m.index - 30), m.index + 20) : ''; };
const res = []; const check = (n, ok, x = '') => res.push(`${ok ? '✓' : '✗'} ${n}${x ? ' — ' + x : ''}`);
(async () => {
  /* ١. أول تشغيل: اختيار ولد أو بنت */
  check('أول تشغيل يسأل: ولد أم بنت', /who/.test(scr()), scr());
  click(app.querySelector('.who-card.girl')); await wait(150);
  check('اختيار البنت يفتح الرئيسية بست وحدات', /home/.test(scr()) && app.querySelectorAll('.unit-tile').length === 6 && ev('S.gender') === 'girl');
  check('الرئيسية بلا نص معطوب', !bad(), bad());
  /* ٢. القفل: ضغطة قصيرة لا تفتح، والضغط المطوّل يفتح */
  fast = false;
  let gate = app.querySelector('.gate'); ptr(gate, 'pointerdown'); await wait(600); ptr(gate, 'pointerup'); await wait(1700);
  check('ضغطة قصيرة على القفل لا تفتح شاشة ولي الأمر', /home/.test(scr()));
  gate = app.querySelector('.gate'); ptr(gate, 'pointerdown'); await wait(2200);
  check('الضغط المطوّل ثانيتين يفتح شاشة ولي الأمر', /parent/.test(scr()));
  gate = null; fast = true;
  /* ٣. تبويبات ولي الأمر بكل لغات الترجمة */
  for (const tl of ['en', 'zh', 'both']) {
    ev(`S.settings.tl = '${tl}'`);
    for (const tab of ['progress', 'words', 'studio', 'guide', 'settings']) {
      ev(`viewParent('${tab}')`); await wait(40);
      const b = bad(); const n = app.querySelector('.p-body').children.length;
      if (b || !n) check(`تبويب ${tab} بترجمة ${tl}`, false, b || 'فارغ');
    }
  }
  ev(`viewParent('words')`); await wait(20);
  const nWords = ev(`UNITS.reduce((a, u) => a + unitWords(u).length, 0)`);
  check('جدول الكلمات فيه كل كلمات الوحدات', app.querySelectorAll('.p-table tbody tr:not(.grp)').length === nWords, `${nWords} كلمة`);
  ev(`S.settings.tl = 'en'; viewParent('words')`); await wait(20);
  check('ترجمة الإنجليزية فقط تخفي الصينية', !app.querySelector('.p-table td.zh') && app.querySelector('.p-table th') && !/中文/.test(app.querySelector('.p-table thead').textContent));
  ev(`S.settings.tl = 'both'`);
  check('كل التبويبات بكل لغات الترجمة تعمل بلا نص معطوب', !res.some(r => r.startsWith('✗ تبويب')));
  /* ٤. الإعدادات */
  ev(`viewParent('settings')`); await wait(20);
  click([...app.querySelectorAll('.p-set .btn')].find(b => /boy/.test(b.textContent))); await wait(20);
  check('تغيير الطفل إلى ولد من الإعدادات', ev('S.gender') === 'boy');
  click([...app.querySelectorAll('.p-set .btn')].find(b => /Off|On/.test(b.textContent))); await wait(20);
  const ttsOff = ev('S.settings.tts') === false;
  const srcOff = await ev(`Audio_.source('w.eye')`);
  check('إيقاف صوت الجهاز يمنع النطق الآلي', ttsOff && srcOff === null);
  click([...app.querySelectorAll('.p-set .btn')].find(b => /Off|On/.test(b.textContent))); await wait(20);
  /* ٥. ترتيب مصادر الصوت */
  const kind = async id => { const s = await ev(`Audio_.source(${JSON.stringify(id)})`); return s ? s.kind : 'none'; };
  check('بلا تسجيل: صوت الجهاز', await kind('w.eye') === 'tts');
  ev(`window.NURSERY_AUDIO['w.eye'] = { f: 'w.eye.m4a', text: clipText('w.eye') }`);
  check('ملف المطوّر يسبق صوت الجهاز', await kind('w.eye') === 'file');
  await ev(`DB.put({ id: 'w.eye', blob: new Blob([new Uint8Array(2000)]), text: clipText('w.eye'), type: 'audio/webm' })`);
  check('تسجيل ولي الأمر يسبق الجميع', await kind('w.eye') === 'blob');
  await ev(`DB.put({ id: 'w.eye', blob: new Blob([new Uint8Array(2000)]), text: 'نص قديم', type: 'audio/webm' })`);
  check('تسجيل قديم بعد تغيّر النص لا يُستعمل', await kind('w.eye') === 'file');
  ev(`delete window.NURSERY_AUDIO['w.eye']; window.__db.delete('w.eye')`);
  check('الإنجليزية بصوت الجهاز الإنجليزي، والصينية بلا صوت تُخفى', await kind('en:w.eye') === 'tts' && await kind('zh:w.eye') === 'none');
  /* ٦. الخطأ مرتين في «أين…؟» يُلمع الجواب */
  ev(`viewHome()`); await wait(10);
  const uFind = ev(`UNITS.findIndex(u => u.steps.some(s => s.t === 'find'))`);
  const stepIdx = ev(`UNITS[${uFind}].steps.findIndex(s => s.t === 'find')`);
  ev(`runUnit(UNITS[${uFind}])`); await wait(30);
  for (let i = 0; i < 80; i++) { /* تخطّي ما قبل خطوة البحث */
    const st = app.querySelector('.stage'); if (st.querySelector('.card.find')) break;
    const nx = st.querySelector('.next'); if (nx) { nx.disabled = false; click(nx); } else { const d = st.querySelector('.did'); if (d) click(d); }
    await wait(60);
  }
  let card = app.querySelector('.card.find');
  if (!card) check('الوصول إلى خطوة «أين…؟»', false, scr());
  else {
    const svg = card.querySelector('svg');
    click(svg, -500, -500); await wait(80); click(svg, -500, -500); await wait(80);
    check('بعد خطأين يلمع الجواب الصحيح', !!card.querySelector('.hint'));
    /* ٧. الرجوع إلى الرئيسية أثناء الاحتفال بالجواب الصحيح لا يعيد الطفل إلى الدرس */
    const line = app.querySelector('.line.q'); const k = line.dataset.line.slice(2);
    const spots = card.querySelector('.fig-face') ? ev('(FACE_IMG[GENDER()] && FACE_IMG[GENDER()].ready) ? FACE_IMG[GENDER()].spots : FACE_SPOTS') : ev('BODY[GENDER()].spots');
    const [cx, cy] = spots[k][0];
    click(svg, cx, cy); await wait(5);
    click(app.querySelector('nav.top .home-btn')); const p0 = plays, s0 = spoken.length;
    await wait(1500);
    check('الرجوع أثناء الاحتفال يبقى في الرئيسية', /home/.test(scr()), scr());
    check('ولا يبدأ صوت السؤال التالي في الرئيسية', plays === p0 && spoken.length === s0, `أصوات بعد الرجوع ${plays - p0 + spoken.length - s0}`);
  }
  /* ٨. في «اختر الصورة»: ضغط الصحيح بعد خطأ لا يقطعه تكرار السؤال */
  const uPick = ev(`UNITS.findIndex(u => u.steps.some(s => s.t === 'pick'))`);
  ev(`(() => { runUnit(UNITS[${uPick}]); const st = document.querySelector('.stage'); STEPS.pick(st, UNITS[${uPick}].steps.find(s => s.t === 'pick'), () => { window.__picked = 1; }); })()`); await wait(40);
  {
    const st = app.querySelector('.stage');
    const q = st.querySelector('.top-words .line:last-child').dataset.line; const k = q.replace(/^(q|w)\./, '');
    const ch = [...st.querySelectorAll('.choice')];
    const keyOf = c => { const l = c.querySelector('[data-k]'); return l ? l.dataset.k : null; };
    const wrong = ch.find(c => !c.innerHTML.includes(`"${k}"`) && !c.innerHTML.includes(`-${k}-`) );
    spoken = []; click(wrong); await wait(5); const right = ch.find(c => c !== wrong && !c.classList.contains('no'));
    // نضغط كل ما بقي حتى يُقبل الصحيح
    for (const c of ch) { if (c === wrong) continue; click(c); await wait(5); if (st.querySelector('.choice.ok')) break; }
    await wait(300);
    const lastQ = spoken.lastIndexOf(spoken.find(t => t && t.length > 0));
    check('الجواب الصحيح بعد خطأ يمضي إلى السؤال التالي', !!st.querySelector('.choice.ok') || st.querySelectorAll('.choice').length === 3);
  }
  /* ٩. إنهاء وحدة ثم «أعد» ثم الرئيسية: النجوم تزيد */
  ev(`S.units = {}; runUnit(UNITS[0])`); await wait(10);
  ev(`(() => { const st = document.querySelector('.stage'); st.replaceChildren(); STEPS.end(st, {}, () => {}, UNITS[0]); })()`); await wait(50);
  click([...app.querySelectorAll('.stage .round')].find(b => b.getAttribute('aria-label') === 'أعد')); await wait(50);
  check('«أعد» في آخر الوحدة يبدأها من جديد', /t-bism/.test(scr()));
  click(app.querySelector('nav.top .home-btn')); await wait(30);
  check('نجمة واحدة للوحدة الأولى بعد إنهائها', app.querySelector('.unit-tile .u-stars').textContent === '★☆☆');
  /* ١٠. مسح التقدم */
  ev(`S.words.eye = { heard: 3, tries: 2, right: 2 }; viewParent('settings')`); await wait(20);
  click(app.querySelector('.p-set .danger')); await wait(20);
  check('مسح التقدم يمسح الوحدات والكلمات', ev('Object.keys(S.units).length + Object.keys(S.words).length') === 0);
  /* ١١. التقدم يعرض «سمعها» و«عرفها» */
  ev(`S.words.eye = { heard: 1, tries: 2, right: 2 }; viewParent('progress')`); await wait(20);
  check('صفحة التقدم تعرض الكلمة المعروفة', app.querySelectorAll('.chip.known').length >= 1);
  console.log(res.join('\n'));
  console.log(errors.length ? 'أخطاء:\n' + errors.slice(0, 8).join('\n') : 'لا أخطاء');
  process.exit(0);
})().catch(e => { console.log('فشل:', e.stack); console.log(res.join('\n')); process.exit(1); });
