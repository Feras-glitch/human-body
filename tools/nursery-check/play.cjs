/* يلعب كل وحدة من أولها إلى آخرها بالإجابات الصحيحة، للولد والبنت */
const { JSDOM } = require('jsdom'); const vm = require('vm');
const fs = require('fs'), path = require('path');
const root = process.argv[2];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { url: 'file:///nursery/index.html', pretendToBeVisual: true, runScripts: 'outside-only' });
const w = dom.window; const errors = []; const ctx = dom.getInternalVMContext();
const realST = w.setTimeout.bind(w); w.setTimeout = (f, ms, ...a) => realST(f, Math.min(ms || 0, 2), ...a);
w.addEventListener('error', e => errors.push(String(e.error && e.error.stack || e.message)));
process.on('unhandledRejection', e => errors.push('rej: ' + (e && e.stack || e)));
w.HTMLMediaElement.prototype.play = function () { realST(() => this.onended && this.onended(), 1); return Promise.resolve(); };
w.HTMLMediaElement.prototype.pause = () => {};
w.Element.prototype.setPointerCapture = () => {};
const ident = { inverse() { return this; } };
w.SVGElement.prototype.getScreenCTM = function () { return ident; };
w.SVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; };
for (const f of ['data.js', 'art.js', 'audio/index.js', 'app.js']) new vm.Script(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }).runInContext(ctx);
const ev = s => new vm.Script(s).runInContext(ctx);
const app = w.document.getElementById('app');
const click = (el, x, y) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: x || 0, clientY: y || 0 }));
const ptr = (el, type, x, y) => { const e = new w.MouseEvent(type, { bubbles: true, clientX: x, clientY: y }); e.pointerId = 1; el.dispatchEvent(e); };
const wait = ms => new Promise(r => realST(r, ms));
const seenTypes = {};
async function playUnit(g, ui) {
  ev(`S.gender='${g}'; runUnit(UNITS[${ui}])`);
  const t0 = Date.now(); let actions = 0;
  while (Date.now() - t0 < 30000) {
    await wait(8);
    const main = app.firstElementChild; const t = (main.className.match(/t-(\w+)/) || [])[1];
    seenTypes[t] = (seenTypes[t] || 0) + 1;
    if (t === 'end') return { ok: true, actions };
    const st = app.querySelector('.stage'); if (!st) continue;
    const mark = el => { if (el.dataset.done) return false; el.dataset.done = 1; actions++; return true; };
    const q = st.querySelector('.card.find');
    if (q) {
      const line = st.querySelector('.line.q'); const k = line.dataset.line.slice(2);
      const svg = q.querySelector('svg');
      if (svg.dataset.k === k) { const nx = st.querySelector('.next:not([disabled])'); if (nx && mark(nx)) click(nx); continue; }
      svg.dataset.k = k;
      const spots = q.querySelector('.fig-face') ? ev('(FACE_IMG[GENDER()] && FACE_IMG[GENDER()].ready) ? FACE_IMG[GENDER()].spots : FACE_SPOTS') : ev(`BODY[GENDER()].spots`);
      const [cx, cy] = spots[k][0]; actions++; click(svg, cx, cy); continue;
    }
    const piece = [...st.querySelectorAll('.piece:not(.done)')][0];
    if (piece && !piece.dataset.done) {
      const pieces = ev('(FACE_IMG[GENDER()] && FACE_IMG[GENDER()].ready) ? ART.piecesImg(FACE_IMG[GENDER()]) : ART.pieces(GENDER())'); const all = [...st.querySelectorAll('.piece')];
      const idx = Number(piece.dataset.i ?? -1);
      // نحدد القطعة بمطابقة محتواها
      const p = pieces.find(p => (p.key || p.id) === piece.dataset.k);
      piece.dataset.done = 1; actions++; ptr(piece, 'pointerdown', p.home[0], p.home[1]); ptr(piece, 'pointerup', p.home[0], p.home[1]); continue;
    }
    const finger = st.querySelector('.finger:not(.on)'); if (finger) { actions++; click(finger); continue; }
    const mObj = st.querySelector('.card.match .col:first-child .m-item:not([disabled])');
    if (mObj) { const k = mObj.dataset.k; click(mObj); const o = st.querySelector(`.card.match .col:last-child .m-item[data-k="${k}"]`); click(o); actions++; await wait(5); continue; }
    if (st.querySelector('.slots')) {
      const want = ev(`(() => { const s = UNITS[${ui}].steps.find(s => s.t === 'order'); return STORIES[s.id].frames.filter(f => s.take.includes(f.id)).map(f => f.scene); })()`);
      const got = st.querySelectorAll('.slot.full').length;
      if (got < want.length) { const c = [...st.querySelectorAll('.choice')].find(c => (c.querySelector('img')||{}).getAttribute?.('src')?.includes(`n-${want[got]}-`) && !c.disabled); if (c && !c.dataset.done) { c.dataset.done = 1; actions++; click(c); continue; } }
    }
    const choice = st.querySelector('.choices .choice:not(.no):not(.ok):not([data-tried])');
    if (choice && !st.querySelector('.slots')) {
      if (!st.querySelector('.choice.ok')) { choice.dataset.tried = 1; actions++; click(choice); await wait(5); continue; }
    }
    const did = st.querySelector('.did:not([data-done])'); if (did) { did.dataset.done = 1; actions++; click(did); continue; }
    const nx = st.querySelector('.next:not([disabled]):not([data-done])'); if (nx) { nx.dataset.done = 1; actions++; click(nx); continue; }
  }
  const main = app.firstElementChild;
  return { ok: false, actions, where: main.className, text: app.textContent.slice(0, 120) };
}
(async () => {
  const units = ev('UNITS.length'); let fail = 0;
  for (const g of ['boy', 'girl']) for (let i = 0; i < units; i++) {
    const r = await playUnit(g, i);
    console.log(`${r.ok ? '✓' : '✗'} ${g} u${i + 1} (${r.actions} نقرة)${r.ok ? '' : ' توقف عند ' + r.where + ' :: ' + r.text}`);
    if (!r.ok) fail++;
  }
  const S = ev('JSON.stringify(S.units)'); console.log('units:', S);
  console.log('step types seen:', Object.keys(seenTypes).join(' '));
  // صفحة كلماتي: أزرار الإنجليزية والصينية مخفية لأن لا تسجيل ولا صوت جهاز هنا
  ev(`runUnit(UNITS[0])`); ev(`(() => { const st = document.querySelector('.stage'); STEPS.mywords(st, {}, () => {}, UNITS[1]); })()`); await wait(50);
  console.log('mywords rows:', app.querySelectorAll('.mw-row').length, 'hidden en/zh:', app.querySelectorAll('.say-en[hidden], .say-zh[hidden]').length, 'ar buttons:', app.querySelectorAll('.say-ar').length);
  console.log('mywords sample:', app.querySelector('.mw-row').textContent);
  // صوت جهاز مزيّف بالصينية فقط
  w.speechSynthesis = { getVoices: () => [{ lang: 'zh-CN', name: 'zh' }], speak: u => realST(() => u.onend && u.onend(), 1), cancel() {} };
  w.SpeechSynthesisUtterance = function (t) { this.text = t; };
  ev(`(() => { const st = document.querySelector('.stage'); STEPS.mywords(st, {}, () => {}, UNITS[1]); })()`); await wait(50);
  console.log('with zh voice → visible zh:', app.querySelectorAll('.say-zh:not([hidden])').length, 'visible en:', app.querySelectorAll('.say-en:not([hidden])').length);
  // الاستوديو بالصينية مع فلتر الناقص
  ev(`viewParent('studio')`); await wait(30);
  ev(`Studio.missing = true; Studio.render(document.querySelector('.p-body'), 'الكل', 'zh')`); await wait(30);
  console.log('studio zh rows:', app.querySelectorAll('.s-row').length, '| tabs:', [...app.querySelectorAll('.s-langs .btn')].map(b => b.textContent).join(' / '));
  console.log(errors.length ? 'أخطاء:\n' + errors.slice(0, 10).join('\n') : 'لا أخطاء', fail ? `\nفشل ${fail}` : '');
  process.exit(0);
})();
