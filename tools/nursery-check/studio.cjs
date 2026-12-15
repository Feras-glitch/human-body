/* سيناريوهات الاستوديو بميكروفون ومسجّل مزيّفين وقاعدة بيانات في الذاكرة */
const { JSDOM } = require('jsdom'); const vm = require('vm');
const fs = require('fs'), path = require('path');
const root = process.argv[2];
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { url: 'file:///nursery/index.html', pretendToBeVisual: true, runScripts: 'outside-only' });
const w = dom.window; const errors = []; const ctx = dom.getInternalVMContext();
const realST = w.setTimeout.bind(w);
w.addEventListener('error', e => errors.push(String(e.error && e.error.stack || e.message)));
process.on('unhandledRejection', e => errors.push('rej: ' + (e && e.stack || e)));
w.HTMLMediaElement.prototype.play = function () { realST(() => this.onended && this.onended(), 1); return Promise.resolve(); };
w.HTMLMediaElement.prototype.pause = () => {};
const alerts = []; w.alert = m => alerts.push(m); w.confirm = () => true;
let endAfterFirst = false, gum = 0, liveStreams = 0, denyNext = false, emptyNext = false, rejectMime = false;
function Track() { this.readyState = 'live'; this.kind = 'audio'; liveStreams++; }
Track.prototype.stop = function () { if (this.readyState === 'live') liveStreams--; this.readyState = 'ended'; };
w.navigator.mediaDevices = { getUserMedia: async () => { gum++; if (denyNext) { denyNext = false; throw new w.DOMException('denied', 'NotAllowedError'); } const t = new Track(); return { getTracks: () => [t], getAudioTracks: () => [t], _t: t }; } };
class MR {
  constructor(stream, o) { if (rejectMime && o && o.mimeType) throw new w.DOMException('mime', 'NotSupportedError'); if (!stream.getTracks().some(t => t.readyState === 'live')) throw new w.DOMException('no live track', 'NotSupportedError'); this.stream = stream; this.state = 'inactive'; this.mimeType = (o && o.mimeType) || 'audio/webm'; }
  static isTypeSupported(m) { return m === 'audio/webm'; }
  start() { if (!this.stream.getTracks().some(t => t.readyState === 'live')) throw new w.DOMException('ended', 'InvalidStateError'); this.state = 'recording'; }
  stop() { if (this.state === 'inactive') return; this.state = 'inactive'; realST(() => { this.ondataavailable && this.ondataavailable({ data: new w.Blob([new Uint8Array(emptyNext ? 10 : 2000)], { type: this.mimeType }) }); realST(() => { this.onstop && this.onstop(); if (endAfterFirst) this.stream.getTracks().forEach(t => { if (t.readyState === 'live') liveStreams--; t.readyState = 'ended'; }); }, 2); }, 2); }
}
w.MediaRecorder = MR;
for (const f of ['data.js', 'art.js', 'audio/index.js', 'app.js']) new vm.Script(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }).runInContext(ctx);
const ev = s => new vm.Script(s).runInContext(ctx);
/* قاعدة بيانات في الذاكرة */
ev(`(() => { const m = new Map(); DB.put = async r => { m.set(r.id, r); }; DB.del = async id => { m.delete(id); }; DB.get = async id => m.get(id) || null; DB.all = async () => [...m.values()]; window.__db = m; })()`);
const app = w.document.getElementById('app');
const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const wait = ms => new Promise(r => realST(r, ms));
const rows = () => [...app.querySelectorAll('.s-row')];
const rowOf = t => rows().find(r => r.querySelector('.s-text div').textContent === t);
const errOf = t => { const e = rowOf(t) && rowOf(t).querySelector('.s-err'); return e ? e.textContent : ''; };
const saved = () => ev('window.__db.size');
const results = []; const check = (name, ok, extra = '') => results.push(`${ok ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`);
(async () => {
  ev(`viewParent('studio')`); await wait(30);
  const texts = rows().slice(0, 6).map(r => r.querySelector('.s-text div').textContent);
  // أ: تسجيل الأولى ثم إيقافها ثم الثانية
  click(rowOf(texts[0]).querySelector('.rec')); await wait(20); click(rowOf(texts[0]).querySelector('.rec')); await wait(40);
  click(rowOf(texts[1]).querySelector('.rec')); await wait(20); click(rowOf(texts[1]).querySelector('.rec')); await wait(40);
  check('تسجيل كلمتين متتاليتين', saved() === 2, `المحفوظ ${saved()}`);
  // ب: بدء الثالثة ثم الضغط على تسجيل الرابعة دون إيقاف
  click(rowOf(texts[2]).querySelector('.rec')); await wait(20); click(rowOf(texts[3]).querySelector('.rec')); await wait(40);
  const fourthRec = rowOf(texts[3]).classList.contains('recording');
  check('الضغط على كلمة أخرى أثناء التسجيل', saved() === 3 && fourthRec, `المحفوظ ${saved()}، الرابعة تسجّل: ${fourthRec}`);
  if (fourthRec) { click(rowOf(texts[3]).querySelector('.rec')); await wait(40); }
  // ج: انتهاء مسار الميكروفون بعد تسجيل (كما يحدث في بعض الأجهزة)
  endAfterFirst = true; const before = saved();
  click(rowOf(texts[4]).querySelector('.rec')); await wait(20); click(rowOf(texts[4]).querySelector('.rec')); await wait(40);
  click(rowOf(texts[5]).querySelector('.rec')); await wait(20); click(rowOf(texts[5]).querySelector('.rec')); await wait(40);
  endAfterFirst = false;
  check('التسجيل بعد انقطاع الميكروفون', saved() === before + 2, `المحفوظ ${saved() - before} من 2`);
  // د: «ما لم يُسجَّل فقط» يخفي المسجّل
  ev(`Studio.missing = true; Studio.render(document.querySelector('.p-body'))`); await wait(30);
  check('قائمة غير المسجّل تخفي المسجّل', !rows().some(r => r.classList.contains('ok')), `${rows().length} صف`);
  ev(`Studio.missing = false; Studio.render(document.querySelector('.p-body'))`); await wait(30);
  // هـ: إعادة التسجيل لا تزيد العدد، والحذف ينقصه
  const n0 = saved(); click(rowOf(texts[0]).querySelector('.rec')); await wait(20); click(rowOf(texts[0]).querySelector('.rec')); await wait(40);
  check('إعادة تسجيل كلمة', saved() === n0);
  const del = rowOf(texts[0]).querySelectorAll('.btn.mini'); click(del[del.length - 1]); await wait(30);
  check('حذف تسجيل', saved() === n0 - 1 && !rowOf(texts[0]).classList.contains('ok'));
  // و: الانتقال بين اللغات أثناء التسجيل يوقفه ولا يعلق
  click(rowOf(texts[1]).querySelector('.rec')); await wait(20);
  click(app.querySelectorAll('.s-langs .btn')[1]); await wait(40);
  const enRows = rows(); click(enRows[0].querySelector('.rec')); await wait(20); click(rows()[0].querySelector('.rec')); await wait(40);
  check('تبديل اللغة أثناء التسجيل ثم التسجيل بالإنجليزية', ev(`[...window.__db.keys()].some(k => /^f\\.en\\./.test(k) || k.startsWith('en.'))`) || ev(`window.__db.size`) > n0 - 1, `المفاتيح: ${ev('[...window.__db.keys()].join(",")')}`);
  // ز: التصدير ثم الاستيراد
  let exported = null; w.URL.createObjectURL = b => { exported = b; return 'blob:x'; }; w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {};
  await ev(`Studio.export()`); const txt = exported ? await new Promise(r => { const fr = new w.FileReader(); fr.onload = () => r(fr.result); fr.readAsText(exported); }) : '';
  const j = txt ? JSON.parse(txt) : { clips: {} }; const nExp = Object.keys(j.clips).length;
  check('التصدير', nExp === saved() && nExp > 0, `${nExp} تسجيلاً`);
  ev(`window.__db.clear()`);
  const file = new w.File([txt], 'a.json', { type: 'application/json' });
  await ev(`(f) => Studio.import(f, document.querySelector('.p-body'))`)(file); await wait(30);
  check('الاستيراد يعيد كل التسجيلات', saved() === nExp, `${saved()} من ${nExp}`);
  click(app.querySelectorAll('.s-langs .btn')[0]); await wait(60);
  // ط: منع الميكروفون يظهر رسالة في الصف ولا يعلق ما بعده
  denyNext = true; click(rowOf(texts[2]).querySelector('.rec')); await wait(30);
  const e1 = errOf(texts[2]); const nA = saved();
  click(rowOf(texts[2]).querySelector('.rec')); await wait(20); click(rowOf(texts[2]).querySelector('.rec')); await wait(40);
  check('منع الإذن ثم السماح', /لم يُسمح/.test(e1) && saved() >= nA, e1.slice(0, 30));
  // ي: تسجيل فارغ يظهر رسالة
  emptyNext = true; const nB = saved();
  click(rowOf(texts[5]).querySelector('.rec')); await wait(20); click(rowOf(texts[5]).querySelector('.rec')); await wait(40); emptyNext = false;
  check('تسجيل بلا صوت يظهر رسالة', /لم يُلتقط/.test(errOf(texts[5])) && saved() === nB);
  // ك: جهاز يرفض صيغة الصوت المطلوبة
  rejectMime = true; ev(`window.__db.delete(${JSON.stringify('')})`);
  click(rowOf(texts[4]).querySelector('.rec')); await wait(20); const recOk = rowOf(texts[4]).classList.contains('recording'); click(rowOf(texts[4]).querySelector('.rec')); await wait(40); rejectMime = false;
  check('جهاز يرفض صيغة الصوت', recOk && !errOf(texts[4]));
  // ل: الإيقاف التلقائي
  ev('Studio.MAX = 1'); click(rowOf(texts[3]).querySelector('.rec')); await wait(1700);
  check('الإيقاف التلقائي بعد المدة القصوى', !rows().some(r => r.classList.contains('recording')) && ev('Studio.take') === null);
  ev('Studio.MAX = 20');
  // م: فشل الحفظ في الجهاز
  ev(`window.__put = DB.put; DB.put = async () => { throw new Error('quota'); }`);
  click(rowOf(texts[1]).querySelector('.rec')); await wait(20); click(rowOf(texts[1]).querySelector('.rec')); await wait(40);
  check('فشل الحفظ يظهر رسالة', /تعذّر حفظ/.test(errOf(texts[1])));
  ev(`DB.put = window.__put`);
  // ن: ضغطات سريعة متتالية لا تفسد الحالة
  for (let i = 0; i < 6; i++) { click(rowOf(texts[i % 3]).querySelector('.rec')); await wait(3); }
  await wait(120); if (ev('Studio.take')) { click(app.querySelector('.s-row.recording .rec')); await wait(60); }
  const nC = saved(); click(rowOf(texts[0]).querySelector('.rec')); await wait(20); click(rowOf(texts[0]).querySelector('.rec')); await wait(40);
  check('ضغطات سريعة ثم تسجيل عادي', !ev('Studio.take') && saved() >= nC && liveStreams === 0, `مسارات ${liveStreams}`);
  // ح: الخروج من الاستوديو يطلق الميكروفون
  click(app.querySelector('.p-head .home-btn')); await wait(30);
  check('الخروج يطلق الميكروفون', liveStreams === 0, `مسارات مفتوحة ${liveStreams}`);
  console.log(results.join('\n'));
  console.log('تنبيهات:', alerts.length ? alerts.join(' | ') : 'لا شيء');
  console.log(errors.length ? 'أخطاء:\n' + errors.slice(0, 8).join('\n') : 'لا أخطاء');
  process.exit(0);
})().catch(e => { console.log("فشل:", e.stack); console.log(results.join("\n")); console.log(errors.join("\n")); process.exit(1); });
