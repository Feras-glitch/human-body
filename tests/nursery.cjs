/* «أنا وجسمي»: فحص سلامة المادة دون متصفح. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'nursery');
const D = require(path.join(root, 'data.js'));
const { FACE_SPOTS } = require(path.join(root, 'art.js'));
const appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const stepImpl = new Set([...appSrc.matchAll(/^  ([a-z]+)\(stage/gm)].map(m => m[1]));

test('كل خطوة لها تنفيذ في المحرك، وكل ما تشير إليه موجود', () => {
  for (const u of D.UNITS) for (const s of u.steps) {
    assert.ok(stepImpl.has(s.t), `${u.id}: نوع خطوة بلا تنفيذ ${s.t}`);
    for (const w of s.w || []) assert.ok(D.WORDS[w], `${u.id}/${s.t}: كلمة غير موجودة ${w}`);
    for (const c of s.c || []) assert.ok(D.COMMANDS[c], `${u.id}/${s.t}: أمر غير موجود ${c}`);
    if (s.t === 'song') assert.ok(D.SONGS[s.id], `${u.id}: أنشودة غير موجودة ${s.id}`);
    if (s.t === 'story' || s.t === 'order') assert.ok(D.STORIES[s.id], `${u.id}: قصة غير موجودة ${s.id}`);
    if (s.t === 'find') for (const w of s.w) {
      const spots = s.on === 'face' ? [FACE_SPOTS] : [D.BODY.boy.spots, D.BODY.girl.spots];
      for (const sp of spots) assert.ok(sp[w] && sp[w].length, `${u.id}: لا موضع للكلمة ${w} على ${s.on}`);
    }
    if (s.t === 'two') for (const w of s.w) assert.ok(D.WORDS[w].two, `${w}: بلا جملة المثنى`);
  }
});

test('كل كلمة تحمل العربية والإنجليزية والصينية والبينيين وصورة', () => {
  const tone = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;
  for (const [k, w] of Object.entries(D.WORDS)) {
    for (const f of ['ar', 'en', 'zh', 'py', 's', 'sen']) assert.ok(w[f], `${k}: الحقل ${f} فارغ`);
    assert.match(w.zh, /[一-鿿]/, `${k}: الصينية ليست حروفاً صينية`);
    assert.match(w.py, tone, `${k}: البينيين بلا علامات النغمات`);
    if (w.pic === 'face') assert.ok(FACE_SPOTS[k], `${k}: لا موضع على الوجه`);
    if (w.pic === 'body') assert.ok(D.BODY.boy.spots[k] && D.BODY.girl.spots[k], `${k}: لا موضع على الجسم`);
    if (w.pic === 'img') assert.ok(fs.existsSync(path.join(root, w.img)), `${k}: الصورة غير موجودة ${w.img}`);
    if (w.pic === 'emoji') assert.ok(w.emoji, `${k}: بلا رمز`);
  }
});

test('العبارات: معرّفات فريدة، عربي وإنجليزي، والمذكر والمؤنث معاً', () => {
  const L = D.allLines(); const ids = new Set();
  for (const l of L) {
    assert.ok(!ids.has(l.id), `معرّف مكرر ${l.id}`); ids.add(l.id);
    assert.ok(l.ar && l.en, `${l.id}: نص ناقص`);
    assert.doesNotMatch(l.ar, /[A-Za-z]/, `${l.id}: حروف لاتينية في النص العربي`);
  }
  for (const id of ids) {
    if (id.endsWith('.b')) assert.ok(ids.has(id.slice(0, -2) + '.g'), `${id}: بلا صيغة المؤنث`);
    if (id.endsWith('.g')) assert.ok(ids.has(id.slice(0, -2) + '.b'), `${id}: بلا صيغة المذكر`);
  }
  for (const n of D.NUMBERS) assert.equal(n.length, 5, 'كل عدد: عربي، إنجليزي، نطق، صيني، بينيين');
});

test('لا عامية في النصوص', () => {
  const colloquial = ['على عيني', 'عَلَى عَيْنِي', 'عشان', 'إيش', 'ايش', 'كده', 'يلا', 'يَلّا', 'مش ', 'هيك', 'بدي'];
  const strip = s => s.normalize('NFC').replace(/[ً-ْٰ]/g, '');
  for (const l of D.allLines()) for (const c of colloquial) assert.ok(!strip(l.ar).includes(strip(c)), `${l.id}: «${c}»`);
});

test('ملفات التطبيق المحفوظة للعمل بلا إنترنت موجودة', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const list = [...sw.match(/const CORE = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
  for (const f of list) assert.ok(fs.existsSync(path.join(root, f)), `غير موجود: ${f}`);
  for (const b of Object.values(D.BODY)) assert.ok(fs.existsSync(path.join(root, b.src)), `غير موجود: ${b.src}`);
});

test('صفحة «كلماتي»: لكل وحدة كلمات، ولكل كلمة تسجيل بالإنجليزية والصينية بمعرّف فريد', () => {
  for (const t of ['bism', 'mywords', 'end']) assert.ok(stepImpl.has(t), `لا تنفيذ للخطوة ${t}`);
  for (const u of D.UNITS) assert.ok(u.steps.some(s => (s.w || []).length), `${u.id}: بلا كلمات`);
  const ar = new Set(D.allLines().map(l => l.id)); const seen = new Set();
  for (const l of D.allForeign()) {
    assert.match(l.id, /^(en|zh):w\./); assert.ok(l.text, `${l.id}: بلا نص`);
    assert.ok(!ar.has(l.id) && !seen.has(l.id), `معرّف مكرر ${l.id}`); seen.add(l.id);
  }
  assert.equal(seen.size, Object.keys(D.WORDS).length * 2);
});

test('صور المشاهد: كل مشهد له صورة للولد وأخرى للبنت، وكل شيء في المطابقة له صورة', () => {
  const root = path.join(__dirname, '..', 'nursery');
  const scenes = new Set();
  for (const w of Object.values(D.WORDS)) if (w.scene) scenes.add(w.scene);
  for (const c of Object.values(D.COMMANDS)) if (c.scene) scenes.add(c.scene);
  for (const p of Object.values(D.PHRASES)) if (p.scene) scenes.add(p.scene);
  for (const s of Object.values(D.STORIES)) for (const f of s.frames) if (f.scene) scenes.add(f.scene);
  assert.ok(scenes.size >= 31, `عدد المشاهد ${scenes.size}`);
  for (const k of scenes) for (const g of ['b', 'g']) assert.ok(fs.existsSync(path.join(root, `img/n-${k}-${g}.webp`)), `غير موجود: n-${k}-${g}`);
  for (const w of Object.values(D.WORDS)) {
    if (w.obj) assert.ok(fs.existsSync(path.join(root, `img/n-obj-${w.obj}.webp`)), `غير موجود: n-obj-${w.obj}`);
    assert.notEqual(w.pic, 'emoji', 'بقيت كلمة برمز تعبيري');
  }
  for (const s of Object.values(D.STORIES)) for (const f of s.frames) assert.ok(f.scene, `إطار بلا صورة: ${f.id}`);
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const f of fs.readdirSync(path.join(root, 'img')).filter(f => f.startsWith('n-'))) assert.ok(sw.includes(`'img/${f}'`), `ليس في CORE: ${f}`);
});

test('رسم الوجه: قطع التركيب ظاهرة في الصندوق، ومواضع اللمس فوق أجزائها', () => {
  const { ART } = require(path.join(root, 'art.js'));
  for (const g of ['boy', 'girl']) {
    const svg = ART.face(g);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), g);
    for (const p of ART.pieces(g)) {
      /* كل قطعة مرسومة حول (0,0)، فلا إزاحة رأسية بقيت فيها تُخرجها من الصندوق */
      const m = p.svg.match(/^<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)/);
      const dy = m ? Number(m[2]) : 0;
      assert.ok(Math.abs(dy + p.home[1]) < 1 || Math.abs(dy) < 1, `${p.key || p.id}: القطعة خارج موضعها (${dy})`);
    }
  }
  const [[ex, ey]] = FACE_SPOTS.ear, [[nx, ny]] = FACE_SPOTS.nose, [[mx, my]] = FACE_SPOTS.mouth;
  assert.deepEqual([ex, ey, nx, ny, mx, my], [80, 228, 200, 240, 200, 298]);
});

test('لا نمط يحدّد عرض شاشة أو ارتفاعها (الرئيسية كانت تأخذ مقاس زر 🏠)', () => {
  const css = fs.readFileSync(path.join(root, 'app.css'), 'utf8');
  const screens = [...new Set([...appSrc.matchAll(/screen\('([a-z-]+)'/g)].map(m => m[1]))];
  assert.ok(screens.includes('home'));
  for (const s of screens) {
    for (const m of css.matchAll(new RegExp(`(^|[\\s,}])\\.${s}\\s*\\{([^}]*)\\}`, 'gm')))
      assert.ok(!/(^|;|\s)(width|height)\s*:/.test(m[2]), `النمط .${s} يحدّد مقاس الشاشة «${s}» كلها`);
  }
});

test('صور الوجه المولَّدة: الملفات موجودة، ولكل جزء يُسأل عنه موضع لمس داخل الصورة، والقطع تُقصّ منها', () => {
  const { ART } = require(path.join(root, 'art.js'));
  for (const g of ['boy', 'girl']) {
    const fi = D.FACE_IMG[g];
    if (!fi.ready) continue;
    for (const f of [fi.src, fi.blank]) assert.ok(fs.existsSync(path.join(root, f)), `صورة ناقصة: ${f}`);
    for (const k of Object.keys(FACE_SPOTS)) {
      assert.ok(fi.spots[k] && fi.spots[k].length, `${g}: لا موضع لمس لـ ${k}`);
      for (const [cx, cy, rx, ry] of fi.spots[k]) assert.ok(cx - rx >= 0 && cy - ry >= 0 && cx + rx <= fi.w && cy + ry <= fi.h, `${g}/${k}: خارج الصورة`);
    }
    const ps = ART.piecesImg(fi);
    assert.ok(ps.length >= 3 && ps.every(p => p.svg.includes(fi.src) && p.home[0] > 0 && p.home[0] < 400 && p.home[1] > 0 && p.home[1] < 400), g);
    if ((fi.blankHas || []).includes('ear')) assert.ok(!ps.some(p => p.id === 'ear'), `${g}: الأذن ظاهرة في الوجه الفارغ فلا تكون قطعة`);
  }
});

test('الصور البديلة للرموز: إن فُعّلت فملفاتها موجودة وفي CORE، ولليدين عشرة أصابع', () => {
  const A = D.ART_IMG, sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const need = [];
  if (A.units) for (const u of D.UNITS) need.push(`img/n-unit-${u.id}.webp`);
  if (A.organs) for (const o of ['eye', 'ear', 'nose', 'tongue', 'hand']) need.push(`img/n-organ-${o}.webp`);
  if (A.hands.ready) {
    need.push(A.hands.src);
    assert.equal(A.hands.fingers.length, 10, 'لليدين عشرة أصابع');
    for (const [cx, cy] of A.hands.fingers) assert.ok(cx > 0 && cx < A.hands.w && cy > 0 && cy < A.hands.h, 'إصبع خارج الصورة');
  }
  for (const f of need) { assert.ok(fs.existsSync(path.join(root, f)), `صورة ناقصة: ${f}`); assert.ok(sw.includes(`'${f}'`), `ليست في CORE: ${f}`); }
  const { ART } = require(path.join(root, 'art.js'));
  for (const k of ['home', 'speaker', 'next', 'again', 'lock', 'thumb']) assert.ok(ART.icon[k].startsWith('<svg'), k);
});

test('الاستوديو: لا يتوقف التسجيل بعد أول عبارة (ميكروفون جديد لكل تسجيل، ولا فشل صامت)', () => {
  const st = appSrc.slice(appSrc.indexOf('const Studio = {'), appSrc.indexOf('async export()'));
  assert.ok(!/this\.stream \|\| await/.test(st), 'لا يُعاد استعمال ميكروفون قديم قد يكون انقطع');
  assert.ok(/release\(\)/.test(st) && /stopTake\(/.test(st), 'يُطلق الميكروفون بعد كل تسجيل');
  assert.ok(!/if \(this\.recId !== line\.id\) return;/.test(st), 'الضغط على عبارة أخرى أثناء التسجيل لا يُهمل بصمت');
  for (const m of ['لم يُسمح', 'لم يُلتقط', 'تعذّر حفظ', 'تعذّر بدء']) assert.ok(st.includes(m), `رسالة ظاهرة: ${m}`);
  assert.ok(/MAX: \d+/.test(st), 'للتسجيل مدة قصوى يتوقف بعدها');
});

test('الخروج إلى الرئيسية أثناء صوت أو احتفال لا يعيد الطفل إلى الدرس ولا يشغّل السؤال التالي', () => {
  assert.ok(/if \(this\.fin\) \{ const f = this\.fin;/.test(appSrc), 'إيقاف الصوت يُنهي انتظاره فورًا');
  assert.ok(/\(\) => \{ if \(!stage\.isConnected\) return; i\+\+;/.test(appSrc), 'الانتقال إلى الخطوة التالية مشروط بظهور الدرس');
  const n = (appSrc.match(/if \(!stage\.isConnected\) return;/g) || []).length;
  assert.ok(n >= 4, `فحص الشاشة بعد الانتظار: ${n}`);
});
