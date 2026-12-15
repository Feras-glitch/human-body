/* «أنا وجسمي» — المحرك: الشاشات والأنشطة والصوت والتقدم وشاشة ولي الأمر واستوديو التسجيل.
   يعمل من المتصفح بلا خادم وبلا إنترنت. المادة كلها في data.js والرسوم في art.js. */
'use strict';

/* ================= أدوات عامة ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const AR_DIGITS = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

/* ================= الحفظ ================= */
const KEY = 'anaWaJismi.v1';
const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
S.units = S.units || {}; S.words = S.words || {}; S.settings = Object.assign({ tts: true, tl: 'both' }, S.settings || {});
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* التخزين ممتلئ أو ممنوع */ } }
const G = () => (S.gender === 'girl' ? 'g' : 'b');
const GENDER = () => (S.gender === 'girl' ? 'girl' : 'boy');
function wordStat(k) { return (S.words[k] = S.words[k] || { heard: 0, tries: 0, right: 0 }); }
function markHeard(k) { if (!WORDS[k]) return; wordStat(k).heard++; save(); }
function markTry(k, firstTry) { const w = wordStat(k); w.tries++; if (firstTry) w.right++; save(); }

/* ================= العبارات ================= */
const LINES = Object.fromEntries(allLines().map(l => [l.id, l]));
const lid = base => (LINES[base] ? base : LINES[`${base}.${G()}`] ? `${base}.${G()}` : base);
const say = base => (LINES[lid(base)] || {}).ar || '';
/* تسجيلات الإنجليزية والصينية لصفحة «كلماتي» */
const FOREIGN = Object.fromEntries(allForeign().map(l => [l.id, l]));
const langOf = id => (/^(en|zh):/.test(id) ? id.slice(0, 2) : 'ar');
const clipText = id => (LINES[id] ? LINES[id].ar : FOREIGN[id] ? FOREIGN[id].text : null);

/* ================= الصوت ================= */
const DB = {
  name: 'anaWaJismi-audio', store: 'clips', _db: null,
  open() {
    if (this._db) return this._db;
    this._db = new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no idb'));
      const r = indexedDB.open(this.name, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(this.store, { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return this._db;
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => { const t = db.transaction(this.store, mode); const st = t.objectStore(this.store); const out = fn(st); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); });
  },
  get(id) { return this.tx('readonly', st => st.get(id)).catch(() => null); },
  put(rec) { return this.tx('readwrite', st => st.put(rec)); },
  del(id) { return this.tx('readwrite', st => st.delete(id)); },
  all() { return this.tx('readonly', st => st.getAll()).catch(() => []); },
};

const Audio_ = {
  el: null, token: 0, url: null, fin: null,
  stop() {
    this.token++;
    /* يُنهي انتظار الصوت الموقوف فورًا، وإلا بقي معلقًا حتى ٢٠ ثانية ثم أكمل الدرس في الخلفية */
    if (this.fin) { const f = this.fin; this.fin = null; f(); }
    if (this.el) { this.el.onended = this.el.onerror = null; this.el.pause(); this.el = null; }
    if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { }
  },
  /* صوت الجهاز لكل لغة: العربية، والإنجليزية (الأمريكية أولاً)، والصينية المبسطة (البر الرئيسي أولاً) */
  voiceFor(lang = 'ar') {
    try {
      const vs = speechSynthesis.getVoices();
      if (lang === 'zh') return vs.find(v => /^(zh|cmn)[-_](CN|Hans)/i.test(v.lang)) || vs.find(v => /^(zh|cmn)/i.test(v.lang)) || null;
      if (lang === 'en') return vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
      return vs.find(v => /^ar/i.test(v.lang)) || null;
    } catch { return null; }
  },
  arVoice() { return this.voiceFor('ar'); },
  hasVoice(lang = 'ar') { return 'speechSynthesis' in window && !!this.voiceFor(lang); },
  /* المصدر: تسجيل ولي الأمر ← ملف المطوّر ← النطق الآلي ← لا شيء */
  async source(id) {
    const text = clipText(id); if (text == null) return null;
    const lang = langOf(id);
    const rec = await DB.get(id);
    if (rec && rec.blob && rec.text === text) return { kind: 'blob', blob: rec.blob };
    const dev = (window.NURSERY_AUDIO || {})[id];
    if (dev && dev.text === text) return { kind: 'file', src: 'audio/' + dev.f };
    if (S.settings.tts && this.hasVoice(lang)) return { kind: 'tts', text, lang };
    return null;
  },
  playEl(src, my) {
    return new Promise(res => {
      const a = new Audio(src); this.el = a; this.fin = res;
      a.onended = a.onerror = () => res();
      a.play().catch(() => res());
      setTimeout(res, 20000);
    }).then(() => { if (my === this.token) { this.fin = null; if (this.el) this.el = null; } });
  },
  speak(text, my, lang = 'ar') {
    return new Promise(res => {
      try {
        const u = new SpeechSynthesisUtterance(text.replace(/\n/g, lang === 'ar' ? '، ' : ', '));
        const v = this.voiceFor(lang); if (v) u.voice = v; u.lang = v ? v.lang : { ar: 'ar', en: 'en-US', zh: 'zh-CN' }[lang]; u.rate = lang === 'ar' ? 0.8 : 0.85; u.pitch = 1.1;
        let done = false; const fin = () => { if (!done) { done = true; res(); } };
        u.onend = u.onerror = fin; speechSynthesis.speak(u);
        setTimeout(fin, 1500 + text.length * 160);
      } catch { res(); }
    });
  },
  /* يشغّل عبارة واحدة؛ يُرجع وعداً ينتهي بانتهائها أو بإيقافها */
  async play(base, keepPrev) {
    if (!keepPrev) this.stop();
    const my = this.token, id = lid(base);
    const src = await this.source(id);
    if (my !== this.token) return false;
    flashText(id);
    if (!src) { await sleep(900); return my === this.token; }
    if (src.kind === 'tts') await this.speak(src.text, my, src.lang);
    else if (src.kind === 'file') await this.playEl(src.src, my);
    else { if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(src.blob); await this.playEl(this.url, my); }
    return my === this.token;
  },
  async seq(...bases) {
    this.stop(); const my = this.token;
    for (const b of bases) { if (my !== this.token) return false; await this.play(b, true); if (my !== this.token) return false; await sleep(250); }
    return true;
  },
};
/* إن لم يكن صوت: تنبض الكلمة المكتوبة ليقرأها ولي الأمر */
function flashText(id) { $$(`[data-line="${id}"]`).forEach(e => { e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); }); }
try { if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } } catch { }

/* أصوات قصيرة مولَّدة: دقة القلب، والنجاح، والخطأ اللطيف */
const Sfx = {
  ctx: null,
  c() { try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch { } return this.ctx; },
  tone(freq, dur, type = 'sine', vol = 0.25, when = 0) {
    const c = this.c(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  thump() { this.tone(70, 0.18, 'sine', 0.6); this.tone(60, 0.16, 'sine', 0.45, 0.22); },
  yay() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.18, i * 0.09)); },
  oops() { this.tone(330, 0.18, 'triangle', 0.15); this.tone(262, 0.25, 'triangle', 0.15, 0.15); },
  pop() { this.tone(880, 0.08, 'triangle', 0.15); },
};

/* ================= الرسوم واللمس ================= */
function figure(kind, opts = {}) {
  const wrap = h('div', { class: `fig fig-${kind}` });
  let svg, spots;
  const fimg = kind === 'face' && FACE_IMG[GENDER()];
  if (fimg && fimg.ready) {
    svg = svgEl('svg', { viewBox: `0 0 ${fimg.w} ${fimg.h}`, class: 'face-svg face-img' });
    const img = svgEl('image', { href: fimg.src, width: fimg.w, height: fimg.h });
    img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', fimg.src);
    svg.append(img); wrap.append(svg); spots = fimg.spots;
  } else if (kind === 'face') {
    wrap.innerHTML = ART.face(GENDER());
    svg = wrap.firstElementChild; spots = FACE_SPOTS;
  } else {
    const b = kind === 'back' ? BODY[GENDER() === 'girl' ? 'backGirl' : 'backBoy'] : BODY[GENDER()];
    svg = svgEl('svg', { viewBox: `0 0 ${b.w} ${b.h}`, class: 'body-svg' });
    const img = svgEl('image', { href: b.src, width: b.w, height: b.h });
    img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', b.src);
    svg.append(img); wrap.append(svg); spots = b.spots;
  }
  const layer = svgEl('g', { class: 'spots' }); svg.append(layer);
  const sw = kind === 'face' ? (fimg && fimg.ready ? 14 : 6) : 12;
  const api = {
    el: wrap, svg, spots,
    clear() { layer.innerHTML = ''; },
    mark(part, cls = 'hl') {
      for (const [cx, cy, rx, ry] of (spots[part] || [])) layer.append(svgEl('ellipse', { cx, cy, rx: rx + sw, ry: ry + sw, class: cls, 'stroke-width': sw }));
    },
    point(ev) {
      const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
      const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: -1, y: -1 };
    },
    inside(part, pt) { return (spots[part] || []).some(([cx, cy, rx, ry]) => ((pt.x - cx) / rx) ** 2 + ((pt.y - cy) / ry) ** 2 <= 1); },
    /* أصغر جزء تحت الإصبع (من بين الكلمات المعروفة) */
    hit(pt) {
      let best = null, area = Infinity;
      for (const [part, list] of Object.entries(spots)) for (const [cx, cy, rx, ry] of list) {
        if (((pt.x - cx) / rx) ** 2 + ((pt.y - cy) / ry) ** 2 <= 1 && rx * ry < area && WORDS[part]) { best = part; area = rx * ry; }
      }
      return best;
    },
  };
  if (opts.mark) api.mark(opts.mark);
  return api;
}

/* صورة مشهد للولد أو البنت بحسب اختيار الطفل؛ إن لم تُحمَّل الصورة يظهر الرمز التعبيري مكانها */
const sceneSrc = key => `img/n-${key}-${G()}.webp`;
const objSrc = key => `img/n-obj-${key}.webp`;
function imgOr(src, emoji, cls = '') {
  const im = h('img', { src, alt: '', class: cls, draggable: 'false' });
  im.addEventListener('error', () => { if (emoji) im.replaceWith(h('span', { class: 'emo ' + cls }, emoji)); });
  return im;
}
function scenePic(key, emoji, cls = '') { return h('div', { class: 'pic pic-scene' }, imgOr(sceneSrc(key), emoji, cls)); }

/* صورة الكلمة حيث كانت */
function wordPicture(k, opts = {}) {
  const w = WORDS[k];
  if (w.pic === 'face' || w.pic === 'body' || w.pic === 'back') { const f = figure(w.pic, { mark: opts.mark === false ? null : k }); if (opts.both !== false && w.two) { /* كل المواضع معلَّمة أصلاً */ } return f.el; }
  if (w.pic === 'img') return h('div', { class: 'pic pic-img' }, h('img', { src: w.img, alt: '' }));
  if (w.scene) return scenePic(w.scene, w.emoji);
  if (w.organ) return h('div', { class: 'pic pic-emoji' }, organPic(w.organ), h('span', { class: 'emo small' }, w.emoji));
  return h('div', { class: 'pic pic-emoji' }, h('span', { class: 'emo' }, w.emoji));
}

/* ================= الهيكل العام للشاشة ================= */
const app = () => $('#app');
function screen(cls, ...kids) { Audio_.stop(); const s = h('main', { class: 'screen ' + (cls || '') }, ...kids); app().replaceChildren(s); return s; }
const ico = k => h('span', { class: 'ico-wrap', html: ART.icon[k] });
/* رمز الوحدة وصورة العضو: الصورة المولَّدة إن وصلت، وإلا الرمز التعبيري */
const unitIcon = u => ART_IMG.units ? h('img', { class: 'u-img', src: `img/n-unit-${u.id}.webp`, alt: '', draggable: 'false' }) : u.icon;
const organPic = (organ, cls = 'emo') => ART_IMG.organs ? h('img', { class: 'organ-img', src: `img/n-organ-${organ}.webp`, alt: '', draggable: 'false' }) : h('span', { class: cls }, ART.organEmoji[organ]);
function btn(label, onclick, cls = '', extra = {}) { return h('button', Object.assign({ class: 'btn ' + cls, onclick, type: 'button' }, extra), label); }
const speakerBtn = fn => btn(ico('speaker'), fn, 'round speaker', { 'aria-label': 'استمع' });
const nextBtn = fn => btn(ico('next'), () => { Sfx.pop(); fn(); }, 'round next', { 'aria-label': 'التالي' });
function lineText(id, cls = '') { const real = lid(id); return h('div', { class: 'line ' + cls, 'data-line': real, onclick: () => Audio_.play(real) }, say(real)); }
function celebrate(host = document.body) {
  Sfx.yay();
  const burst = h('div', { class: 'burst' });
  for (let i = 0; i < 14; i++) { const s = h('span', {}, ['⭐', '🌟', '✨', '💛'][i % 4]); s.style.setProperty('--a', (i * 360 / 14) + 'deg'); burst.append(s); }
  host.append(burst); setTimeout(() => burst.remove(), 1200);
}
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* زر الاستماع لكلمة بلغة ما؛ زر الإنجليزية أو الصينية يختفي إن لم يكن تسجيل ولا صوت جهاز لتلك اللغة */
function langBtn(id) {
  const lang = langOf(id);
  const b = btn(ico('speaker'), () => Audio_.play(id), `mini mw-say say-${lang}`, { 'aria-label': { ar: 'استمع', en: 'Listen', zh: '听' }[lang] });
  if (lang !== 'ar') {
    b.hidden = true;
    const check = () => Audio_.source(id).then(src => { b.hidden = !src; return !!src; });
    /* أصوات الجهاز قد تُحمَّل بعد فتح الصفحة */
    check().then(ok => { if (!ok) setTimeout(check, 800); });
  }
  return b;
}

/* صورة صغيرة للكلمة: لأجزاء الوجه والجسم يُقرَّب الرسم على الجزء المضيء */
function miniPic(k) {
  const w = WORDS[k];
  if (!['face', 'body', 'back'].includes(w.pic)) return wordPicture(k);
  const f = figure(w.pic, { mark: k }); const sp = f.spots[k] || [];
  if (sp.length) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [cx, cy, rx, ry] of sp) { x0 = Math.min(x0, cx - rx); x1 = Math.max(x1, cx + rx); y0 = Math.min(y0, cy - ry); y1 = Math.max(y1, cy + ry); }
    const size = Math.max(x1 - x0, y1 - y0), half = size / 2 + size * 0.45 + 40;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    f.svg.setAttribute('viewBox', `${cx - half} ${cy - half} ${2 * half} ${2 * half}`);
  }
  return f.el;
}

/* ================= البداية: ولد أم بنت ================= */
function viewWho() {
  const pick = g => { S.gender = g; save(); Audio_.play(`p.${g}`).then(() => viewHome()); };
  screen('who',
    h('h1', { class: 'title' }, 'أَنا وَجِسْمِي'),
    h('div', { class: 'who-q' }, lineText('p.whoAreYou'), speakerBtn(() => Audio_.play('p.whoAreYou'))),
    h('div', { class: 'who-row' },
      h('button', { class: 'who-card boy', onclick: () => pick('boy'), type: 'button' }, h('img', { src: BODY.boy.src, alt: '' }), h('span', {}, say('p.boy'))),
      h('button', { class: 'who-card girl', onclick: () => pick('girl'), type: 'button' }, h('img', { src: BODY.girl.src, alt: '' }), h('span', {}, say('p.girl')))),
  );
}

/* ================= الرئيسية ================= */
function viewHome() {
  if (!S.gender) return viewWho();
  const fi = FACE_IMG[GENDER()];
  const face = fi && fi.ready ? h('div', { class: 'home-face' }, h('img', { src: fi.src, alt: '', draggable: 'false' })) : h('div', { class: 'home-face', html: ART.face(GENDER()) });
  const grid = h('div', { class: 'units' });
  UNITS.forEach((u, i) => {
    const n = (S.units[u.id] || {}).done || 0;
    const stars = '★'.repeat(Math.min(3, n)) + '☆'.repeat(Math.max(0, 3 - n));
    grid.append(h('button', { class: 'unit-tile', style: `--c:${u.color}`, type: 'button', onclick: () => runUnit(u) },
      h('span', { class: 'u-num' }, AR_DIGITS(i + 1)), h('span', { class: 'u-icon' }, unitIcon(u)), h('span', { class: 'u-title', 'data-line': `u.${u.id}` }, u.title),
      h('span', { class: 'u-stars', 'aria-label': `${n}` }, stars)));
  });
  screen('home',
    h('header', { class: 'home-head' }, face, h('h1', { class: 'title' }, 'أَنا وَجِسْمِي')),
    grid,
    h('footer', { class: 'home-foot' }, parentGate()),
  );
}

/* زر ولي الأمر: يُضغط ضغطاً متواصلاً ثانيتين حتى لا يفتحه الطفل */
function parentGate() {
  let t = null;
  const b = h('button', { class: 'gate', type: 'button', 'aria-label': 'ولي الأمر' }, ico('lock'), h('small', {}, 'ولي الأمر · Parents (اضغط مطوّلاً · hold)'));
  const start = e => { e.preventDefault(); b.classList.add('holding'); t = setTimeout(() => { b.classList.remove('holding'); viewParent(); }, 2000); };
  const end = () => { b.classList.remove('holding'); clearTimeout(t); };
  b.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, end));
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}

/* ================= تشغيل الوحدة ================= */
function runUnit(u) {
  const steps = [{ t: 'bism' }, ...u.steps, { t: 'mywords' }, { t: 'end' }];
  let i = 0;
  const show = () => {
    const step = steps[i];
    const dots = h('div', { class: 'dots' }, steps.map((_, j) => h('i', { class: j < i ? 'on' : j === i ? 'now' : '' })));
    const stage = h('section', { class: 'stage' });
    screen(`unit t-${step.t}`, h('nav', { class: 'top', style: `--c:${u.color}` }, btn(ico('home'), viewHome, 'round home-btn', { 'aria-label': 'الرئيسية' }), dots, h('span', { class: 'u-badge' }, unitIcon(u))), stage);
    /* إن خرج الطفل إلى الرئيسية أثناء صوت أو احتفال فلا يُعاد إلى الدرس */
    STEPS[step.t](stage, step, () => { if (!stage.isConnected) return; i++; if (i < steps.length) show(); }, u);
  };
  show();
}

/* ---------- الخطوات ---------- */
const STEPS = {
  bism(stage, _s, next, u) {
    stage.append(h('div', { class: 'big-icon' }, unitIcon(u)), h('h2', { class: 'u-name', 'data-line': `u.${u.id}` }, u.title),
      h('div', { class: 'bism' }, lineText('p.bismillah', 'huge')),
      h('div', { class: 'row' }, nextBtn(async () => { await Audio_.seq('p.bismillah', `u.${u.id}`); next(); })));
  },

  end(stage, _s, _next, u) {
    const rec = S.units[u.id] = S.units[u.id] || { done: 0 }; rec.done++; rec.last = Date.now(); save();
    stage.append(h('img', { class: 'mascot', src: 'img/lammah-2.webp', alt: '' }), lineText('p.hamd', 'huge'), lineText('p.good', 'big'),
      h('div', { class: 'row' }, btn(ico('home'), viewHome, 'round home-big', { 'aria-label': 'الرئيسية' }), btn(ico('again'), () => runUnit(u), 'round', { 'aria-label': 'أعد' })));
    celebrate(stage);
    Audio_.seq('p.hamd', 'p.good', 'p.done');
  },

  learn(stage, step, next) {
    let j = 0;
    const one = () => {
      const k = step.w[j], w = WORDS[k];
      const nb = nextBtn(() => { j++; j < step.w.length ? one() : next(); });
      nb.disabled = true;
      const pic = wordPicture(k);
      pic.addEventListener('click', () => Audio_.play(`w.${k}`));
      stage.replaceChildren(
        h('div', { class: 'card learn' }, pic, h('div', { class: 'words' }, lineText(`w.${k}`, 'word'), lineText(`s.${k}`, 'sent'))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.seq(`w.${k}`, `s.${k}`)), nb));
      markHeard(k);
      const en = () => { nb.disabled = false; nb.classList.add('ready'); };
      Audio_.seq(`w.${k}`, `s.${k}`).then(en); setTimeout(en, 3500);
    };
    one();
  },

  two(stage, step, next) {
    let j = 0;
    const one = () => {
      const k = step.w[j];
      stage.replaceChildren(h('div', { class: 'card learn' }, wordPicture(k), h('div', { class: 'words' }, lineText(`t.${k}`, 'word'))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.play(`t.${k}`)), nextBtn(() => { j++; j < step.w.length ? one() : next(); })));
      Audio_.play(`t.${k}`);
    };
    one();
  },

  find(stage, step, next) {
    const list = step.w.filter(k => WORDS[k].q);
    let j = 0;
    const one = () => {
      const k = list[j]; let wrong = 0, busy = false;
      const f = figure(step.on);
      const bubble = h('div', { class: 'bubble' });
      f.el.append(bubble);
      const ask = () => Audio_.play(`q.${k}`);
      f.svg.addEventListener('click', async ev => {
        if (busy) return;
        const pt = f.point(ev);
        if (f.inside(k, pt)) {
          busy = true; f.clear(); f.mark(k, 'ok'); markTry(k, wrong === 0); celebrate(f.el);
          await Audio_.seq(`p.good`, `w.${k}`); if (!stage.isConnected) return;
          j++; j < list.length ? one() : next();
        } else {
          wrong++; Sfx.oops(); shake(f.el);
          const other = f.hit(pt);
          f.clear(); if (wrong >= 2) f.mark(k, 'hint');
          if (other) { f.mark(other, 'nope'); bubble.textContent = say(`w.${other}`); bubble.classList.add('show'); await Audio_.seq(`w.${other}`, 'p.again', `q.${k}`); bubble.classList.remove('show'); }
          else await Audio_.seq('p.again', `q.${k}`);
        }
      });
      stage.replaceChildren(h('div', { class: 'card find' }, f.el, h('div', { class: 'words' }, lineText(`q.${k}`, 'q'))),
        h('div', { class: 'row' }, speakerBtn(ask)));
      ask();
    };
    one();
  },

  pick(stage, step, next) {
    const list = shuffle(step.w);
    let j = 0;
    const one = () => {
      const k = list[j], w = WORDS[k]; let wrong = 0, busy = false;
      const others = shuffle(step.w.filter(x => x !== k)).slice(0, 2);
      const opts = shuffle([k, ...others]);
      const prompt = () => (step.mode === 'organ' || w.q) ? Audio_.play(`q.${k}`) : Audio_.seq(lid('p.listen'), `w.${k}`);
      const grid = h('div', { class: 'choices' });
      for (const o of opts) {
        const ow = WORDS[o];
        const face = step.mode === 'organ' ? h('div', { class: 'pic pic-emoji' }, organPic(ow.organ)) : wordPicture(o, { mark: true });
        const c = h('button', { class: 'choice', type: 'button' }, face);
        c.addEventListener('click', async () => {
          if (busy) return;
          if (o === k) {
            busy = true; c.classList.add('ok'); markTry(k, wrong === 0); celebrate(c);
            await Audio_.seq('p.good', `s.${k}`); if (!stage.isConnected) return; j++; j < list.length ? one() : next();
          } else { wrong++; Sfx.oops(); shake(c); c.classList.add('no'); if (await Audio_.seq('p.again') && !busy && stage.isConnected) prompt(); }
        });
        grid.append(c);
      }
      const label = (step.mode === 'organ' || w.q) ? lineText(`q.${k}`, 'q') : h('div', { class: 'q-pair' }, lineText('p.listen', 'q'), lineText(`w.${k}`, 'q'));
      stage.replaceChildren(h('div', { class: 'words top-words' }, label), grid, h('div', { class: 'row' }, speakerBtn(prompt)));
      prompt();
    };
    one();
  },

  tpr(stage, step, next) {
    let j = 0;
    const one = () => {
      const key = step.c[j], c = COMMANDS[key];
      let pic;
      if (c.show) { const w = WORDS[c.show]; const kind = w ? w.pic : 'body'; pic = figure(kind === 'face' ? 'face' : 'body', { mark: c.show }).el; }
      else if (c.scene) pic = scenePic(c.scene, c.emoji, 'pop-in');
      else pic = h('div', { class: 'pic pic-emoji' }, h('span', { class: 'emo bounce' }, c.emoji));
      const did = btn(['فَعَلْتُ! ', ico('thumb')], async () => { celebrate(stage); await Audio_.play('p.good'); if (!stage.isConnected) return; j++; j < step.c.length ? one() : next(); }, 'did');
      stage.replaceChildren(h('div', { class: 'card tpr' }, pic, h('div', { class: 'words' }, lineText(`c.${key}`, 'word'))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.play(`c.${key}`)), did));
      Audio_.play(`c.${key}`);
    };
    one();
  },

  build(stage, _s, next) {
    const g = GENDER();
    const svg = svgEl('svg', { viewBox: '0 0 400 600', class: 'build-svg' });
    const fi = FACE_IMG[g];
    const useImg = fi && fi.ready;
    svg.innerHTML = `<g class="base">${useImg ? ART.blankFaceImg(fi) : ART.blankFace(g)}</g><rect x="10" y="455" width="380" height="135" rx="28" class="tray"/>`;
    const pieces = useImg ? ART.piecesImg(fi) : ART.pieces(g);
    const trayX = pieces.length <= 3 ? [290, 165, 70] : [345, 270, 200, 130, 55];
    const trayS = useImg ? 1.25 : 0.62, dragS = useImg ? 1.1 : 0.9; /* قطع الصور صغيرة فتُكبَّر في الصندوق */
    let placed = 0;
    pieces.forEach((p, i) => {
      const gEl = svgEl('g', { class: 'piece', 'data-k': p.key || p.id }); gEl.innerHTML = p.svg;
      const tray = [trayX[i], 522];
      const set = (x, y, s) => gEl.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
      set(tray[0], tray[1], trayS);
      let drag = null;
      const pt = ev => { const q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; return q.matrixTransform(svg.getScreenCTM().inverse()); };
      gEl.addEventListener('pointerdown', ev => {
        if (gEl.classList.contains('done')) return;
        ev.preventDefault(); gEl.setPointerCapture(ev.pointerId); svg.append(gEl);
        drag = true; Sfx.pop(); Audio_.play(`w.${p.id}`); const q = pt(ev); set(q.x, q.y, dragS);
      });
      gEl.addEventListener('pointermove', ev => { if (!drag) return; const q = pt(ev); set(q.x, q.y, dragS); });
      const drop = async ev => {
        if (!drag) return; drag = false;
        const q = pt(ev);
        if (Math.hypot(q.x - p.home[0], q.y - p.home[1]) < 75) {
          set(p.home[0], p.home[1], 1); gEl.classList.add('done'); placed++; markHeard(p.id);
          Sfx.pop(); await Audio_.play(`w.${p.id}`);
          if (placed === pieces.length) { celebrate(stage); await Audio_.seq('p.good', 'p.great'); stage.append(h('div', { class: 'row' }, nextBtn(next))); }
        } else { Sfx.oops(); set(tray[0], tray[1], trayS); }
      };
      gEl.addEventListener('pointerup', drop); gEl.addEventListener('pointercancel', drop);
      svg.append(gEl);
    });
    stage.replaceChildren(h('div', { class: 'words top-words' }, lineText('p.buildFace', 'q')), h('div', { class: 'card build' }, svg),
      h('div', { class: 'row' }, speakerBtn(() => Audio_.play('p.buildFace'))));
    Audio_.play('p.buildFace');
  },

  count(stage, _s, next) {
    const hi = ART_IMG.hands, box = h('div', { class: 'card count', html: hi.ready ? ART.handsImg(hi) : ART.hands() });
    let n = 0;
    $$('.finger', box).forEach(f => f.addEventListener('click', async () => {
      if (f.classList.contains('on')) return;
      n++; f.classList.add('on'); $('.fnum', f).textContent = AR_DIGITS(n); Sfx.pop();
      const k = n; await Audio_.play(`n.${k}`);
      if (k === 10) { celebrate(stage); await Audio_.seq('p.tenFingers', 'p.good'); stage.append(h('div', { class: 'row' }, nextBtn(next))); }
    }));
    stage.replaceChildren(h('div', { class: 'words top-words' }, lineText('p.countFingers', 'q')), box,
      h('div', { class: 'row' }, speakerBtn(() => Audio_.play('p.countFingers'))));
    Audio_.play('p.countFingers');
  },

  match(stage, step, next) {
    const colors = ['#ffb84d', '#4db6ff', '#b07cff', '#4dd08a', '#ff6b8a'];
    let sel = null, made = 0;
    const left = h('div', { class: 'col' }), right = h('div', { class: 'col' });
    const objs = step.w.map(k => h('button', { class: 'm-item m-obj', type: 'button', 'data-k': k }, WORDS[k].obj ? imgOr(objSrc(WORDS[k].obj), WORDS[k].emoji) : h('span', { class: 'emo' }, WORDS[k].emoji)));
    const orgs = shuffle(step.w).map(k => h('button', { class: 'm-item', type: 'button', 'data-k': k }, organPic(WORDS[k].organ)));
    objs.forEach(o => { right.append(o); o.addEventListener('click', () => { if (o.disabled) return; objs.forEach(x => x.classList.remove('sel')); o.classList.add('sel'); sel = o; Audio_.play(`w.${o.dataset.k}`); }); });
    orgs.forEach(o => { left.append(o); o.addEventListener('click', async () => {
      if (o.disabled) return;
      if (!sel) { Audio_.play(`w.${WORDS[o.dataset.k].organ}`); return; }
      if (sel.dataset.k === o.dataset.k) {
        const c = colors[made % colors.length]; [sel, o].forEach(x => { x.disabled = true; x.style.background = c; x.classList.remove('sel'); });
        made++; markTry(o.dataset.k, true); const k = o.dataset.k; sel = null; Sfx.pop(); await Audio_.play(`s.${k}`);
        if (made === step.w.length) { celebrate(stage); await Audio_.play('p.good'); stage.append(h('div', { class: 'row' }, nextBtn(next))); }
      } else { Sfx.oops(); shake(o); Audio_.play('p.again'); }
    }); });
    stage.replaceChildren(h('div', { class: 'words top-words' }, lineText('p.matchIt', 'q')), h('div', { class: 'card match' }, right, left),
      h('div', { class: 'row' }, speakerBtn(() => Audio_.play('p.matchIt'))));
    Audio_.play('p.matchIt');
  },

  story(stage, step, next) {
    const st = STORIES[step.id]; let j = -1;
    const one = () => {
      if (j < 0) {
        stage.replaceChildren(h('div', { class: 'card story' }, h('div', { class: 'pic pic-emoji' }, h('span', { class: 'emo' }, '📖')), h('div', { class: 'words' }, lineText(`st.${step.id}`, 'word'))),
          h('div', { class: 'row' }, nextBtn(() => { j++; one(); })));
        Audio_.play(`st.${step.id}`); return;
      }
      const f = st.frames[j];
      stage.replaceChildren(h('div', { class: 'card story' }, (f.scene ? scenePic(f.scene, f.e, 'pop-in') : h('div', { class: 'pic pic-emoji' }, h('span', { class: 'emo pop-in' }, f.e))), h('div', { class: 'words' }, lineText(`st.${step.id}.${f.id}`, 'sent'))),
        h('div', { class: 'story-dots' }, st.frames.map((_, i) => h('i', { class: i <= j ? 'on' : '' }))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.play(`st.${step.id}.${f.id}`)), nextBtn(() => { j++; j < st.frames.length ? one() : next(); })));
      Audio_.play(`st.${step.id}.${f.id}`);
    };
    one();
  },

  order(stage, step, next) {
    const st = STORIES[step.id];
    const want = st.frames.filter(f => step.take.includes(f.id));
    let got = 0;
    const slots = h('div', { class: 'slots' }, want.map((_, i) => h('div', { class: 'slot' }, h('b', {}, AR_DIGITS(i + 1)))));
    const pool = h('div', { class: 'choices' });
    for (const f of shuffle(want)) {
      const c = h('button', { class: 'choice', type: 'button' }, f.scene ? scenePic(f.scene, f.e) : h('div', { class: 'pic pic-emoji' }, h('span', { class: 'emo' }, f.e)));
      c.addEventListener('click', async () => {
        if (c.disabled) return;
        if (f.id === want[got].id) {
          c.disabled = true; c.classList.add('ok'); slots.children[got].append(f.scene ? imgOr(sceneSrc(f.scene), f.e) : h('span', { class: 'emo' }, f.e)); slots.children[got].classList.add('full'); got++;
          Sfx.pop(); await Audio_.play(`st.${step.id}.${f.id}`);
          if (got === want.length) { celebrate(stage); await Audio_.play('p.good'); stage.append(h('div', { class: 'row' }, nextBtn(next))); }
        } else { Sfx.oops(); shake(c); await Audio_.play(`st.${step.id}.${f.id}`); Audio_.play('p.again'); }
      });
      pool.append(c);
    }
    stage.replaceChildren(h('div', { class: 'words top-words' }, lineText('p.orderIt', 'q')), slots, pool,
      h('div', { class: 'row' }, speakerBtn(() => Audio_.play('p.orderIt'))));
    Audio_.play('p.orderIt');
  },

  say(stage, step, next) {
    let j = 0;
    const icons = { beforeEat: '🍽️', afterEat: '🤲' };
    const one = () => {
      const k = step.p[j];
      const ph = PHRASES[k];
      const pic = ph.scene ? scenePic(ph.scene, icons[k]) : h('div', { class: 'pic pic-emoji' }, h('span', { class: 'emo' }, icons[k] || '🙂'));
      stage.replaceChildren(h('div', { class: 'card learn' }, pic, h('div', { class: 'words' }, lineText(`p.${k}`, 'sent'))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.play(`p.${k}`)), nextBtn(() => { j++; j < step.p.length ? one() : next(); })));
      Audio_.play(`p.${k}`);
    };
    one();
  },

  beat(stage, _s, next) {
    let timer = null;
    const heart = () => {
      const img = h('img', { src: WORDS.heart.img, alt: '', class: 'beat' });
      stage.replaceChildren(h('div', { class: 'card learn' }, h('div', { class: 'pic pic-img', onclick: () => Sfx.thump() }, img), h('div', { class: 'words' }, lineText('s.heart', 'sent'))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.play('s.heart')), nextBtn(lungs)));
      Audio_.play('s.heart');
      timer = setInterval(() => { Sfx.thump(); img.classList.remove('pulse'); void img.offsetWidth; img.classList.add('pulse'); }, 900);
    };
    const lungs = () => {
      clearInterval(timer);
      stage.replaceChildren(h('div', { class: 'card learn' }, h('div', { class: 'pic pic-img' }, h('img', { src: WORDS.lungs.img, alt: '', class: 'breathe' })), h('div', { class: 'words' }, lineText('s.lungs', 'sent'))),
        h('div', { class: 'row' }, speakerBtn(() => Audio_.play('s.lungs')), nextBtn(next)));
      Audio_.play('s.lungs');
    };
    heart();
    const stop = new MutationObserver(() => { if (!stage.isConnected) { clearInterval(timer); stop.disconnect(); } });
    stop.observe(app(), { childList: true });
  },

  /* «كلماتي» في آخر الدرس: كلمات الوحدة بالعربية والإنجليزية والصينية مع البينيين، ولكل لغة زر استماع.
     الصوت: تسجيل ولي الأمر أو المطوّر بتلك اللغة، وإلا صوت الجهاز لتلك اللغة، وإلا يختفي الزر (للإنجليزية والصينية). */
  mywords(stage, _s, next, u) {
    const list = h('div', { class: 'mw-list' });
    for (const k of unitWords(u)) {
      const w = WORDS[k];
      list.append(h('div', { class: 'mw-row' },
        h('div', { class: 'mw-pic', onclick: () => Audio_.play(`w.${k}`) }, miniPic(k)),
        h('div', { class: 'mw-cell mw-ar' }, lineText(`w.${k}`, 'mw-word'), langBtn(`w.${k}`)),
        h('div', { class: 'mw-cell mw-en', lang: 'en', dir: 'ltr' }, h('span', { 'data-line': `en:w.${k}` }, w.en), langBtn(`en:w.${k}`)),
        h('div', { class: 'mw-cell mw-zh', lang: 'zh', dir: 'ltr' }, h('span', { class: 'mw-zhw', 'data-line': `zh:w.${k}` }, h('span', { class: 'zh' }, w.zh), h('small', {}, w.py)), langBtn(`zh:w.${k}`))));
    }
    stage.replaceChildren(h('div', { class: 'words top-words' }, lineText('p.myWords', 'q')), h('div', { class: 'card mywords' }, list),
      h('div', { class: 'row' }, speakerBtn(() => Audio_.play('p.myWords')), nextBtn(next)));
    Audio_.play('p.myWords');
  },

  song(stage, step, next) {
    const sg = SONGS[step.id];
    const lines = sg.lines.map(l => h('div', { class: 'song-line' }, l[0]));
    const go = async () => {
      Audio_.stop(); const my = Audio_.token;
      const src = await Audio_.source(`so.${step.id}`);
      if (my !== Audio_.token) return;
      if (src && src.kind !== 'tts') { lines.forEach(l => l.classList.add('lit')); await Audio_.play(`so.${step.id}`); lines.forEach(l => l.classList.remove('lit')); return; }
      /* بلا تسجيل: سطراً سطراً بالنطق الآلي إن وُجد */
      for (let i = 0; i < sg.lines.length; i++) {
        if (my !== Audio_.token) return;
        lines.forEach((l, x) => l.classList.toggle('lit', x === i));
        if (S.settings.tts && Audio_.hasVoice()) await Audio_.speak(sg.lines[i][0], my); else await sleep(1600);
      }
      lines.forEach(l => l.classList.remove('lit'));
    };
    stage.replaceChildren(h('div', { class: 'card song' }, h('div', { class: 'note' }, '🎵'), h('h3', { 'data-line': `so.${step.id}` }, sg.title), ...lines),
      h('div', { class: 'row' }, speakerBtn(go), nextBtn(next)));
    go();
  },
};

/* ================= شاشة ولي الأمر ================= */
function viewParent(tab = 'progress') {
  const tabs = [['progress', 'التقدّم', 'Progress'], ['words', 'الكلمات', 'Words'], ['studio', 'التسجيل', 'Recording'], ['guide', 'الدليل', 'Guide'], ['settings', 'الإعدادات', 'Settings']];
  const body = h('div', { class: 'p-body' });
  const s = screen('parent',
    h('header', { class: 'p-head' }, btn(ico('home'), () => { Studio.close(); viewHome(); }, 'round home-btn', { 'aria-label': 'رجوع' }),
      h('h1', {}, 'ولي الأمر ', h('small', {}, 'Parents')),
      h('nav', { class: 'p-tabs' }, tabs.map(([id, ar, en]) => btn([ar, h('small', {}, en)], () => { Studio.close(); viewParent(id); }, id === tab ? 'on' : '')))),
    body);
  PARENT[tab](body);
  return s;
}

const unitWords = u => [...new Set(u.steps.flatMap(s => s.w || []))];
/* الترجمة لولي الأمر والمعلمة فقط، باللغة المختارة في الإعدادات */
const showEn = () => S.settings.tl !== 'zh', showZh = () => S.settings.tl !== 'en';
const tlOf = w => [showEn() ? w.en : '', showZh() ? `${w.zh} ${w.py}` : ''].filter(Boolean).join(' · ');

const PARENT = {
  progress(body) {
    for (const u of UNITS) {
      const ws = unitWords(u);
      const known = ws.filter(k => (S.words[k] || {}).right >= 2).length;
      const heard = ws.filter(k => (S.words[k] || {}).heard > 0).length;
      const done = (S.units[u.id] || {}).done || 0;
      body.append(h('div', { class: 'p-unit' },
        h('div', { class: 'p-u-head' }, h('span', { class: 'u-icon' }, unitIcon(u)), h('b', {}, u.title), h('small', {}, u.en),
          h('span', { class: 'p-badge' }, `أُنجزت ${AR_DIGITS(done)} · done ${done}×`)),
        h('div', { class: 'p-bars' },
          bar('سمعها · heard', heard, ws.length), bar('عرفها · recognized', known, ws.length)),
        h('div', { class: 'p-chips' }, ws.map(k => { const st = S.words[k] || {}; const cls = st.right >= 2 ? 'known' : st.heard ? 'heard' : ''; return h('button', { class: 'chip ' + cls, type: 'button', onclick: () => Audio_.play(`w.${k}`) }, WORDS[k].ar, h('small', {}, tlOf(WORDS[k]))); }))));
    }
    body.append(h('p', { class: 'p-note' }, '«عرفها» = أصاب موضعها أو صورتها من أول محاولة مرتين على الأقل. «Recognized» = found it on the first try at least twice.'));
  },

  words(body) {
    const cols = ['', 'العربية', 'Say it', ...(showEn() ? ['English'] : []), ...(showZh() ? ['中文', 'Pīnyīn'] : []), 'Sentence', ''];
    const t = h('table', { class: 'p-table' }, h('thead', {}, h('tr', {}, cols.map(x => h('th', {}, x)))));
    const tb = h('tbody'); t.append(tb);
    for (const u of UNITS) {
      tb.append(h('tr', { class: 'grp' }, h('td', { colspan: cols.length }, h('span', { class: 'u-icon' }, unitIcon(u)), ` ${u.title} — ${u.en}`)));
      for (const k of unitWords(u)) {
        const w = WORDS[k];
        tb.append(h('tr', {}, h('td', { class: 'emo-cell' }, w.scene ? imgOr(sceneSrc(w.scene), w.emoji) : (w.organ ? organPic(w.organ) : (w.emoji || '•'))), h('td', { class: 'ar' }, w.ar), h('td', { class: 'tr' }, w.tr), showEn() ? h('td', {}, w.en) : '', showZh() ? h('td', { class: 'zh' }, w.zh) : '', showZh() ? h('td', { class: 'py' }, w.py) : '',
          h('td', { class: 'small' }, h('span', { class: 'ar' }, w.s), h('br'), w.sen), h('td', {}, btn(ico('speaker'), () => Audio_.seq(`w.${k}`, `s.${k}`), 'mini'))));
      }
    }
    body.append(t);
    const nums = h('div', { class: 'p-chips' }, NUMBERS.map(([ar, en, tr, zh, py], i) => h('button', { class: 'chip', type: 'button', onclick: () => Audio_.play(`n.${i + 1}`) }, `${AR_DIGITS(i + 1)} ${ar}`, h('small', {}, [showEn() ? en : '', showZh() ? `${zh} ${py}` : ''].filter(Boolean).join(' · ')))));
    body.append(h('h3', {}, 'الأعداد · Numbers'), nums);
  },

  studio(body) { Studio.render(body); },

  guide(body) {
    body.append(h('div', { class: 'p-guide' },
      h('h2', {}, 'كيف نستعمل التطبيق · How to use the app'),
      h('ul', {},
        h('li', {}, 'جلسة قصيرة من ٥ إلى ٧ دقائق: وحدة واحدة أو جزء منها، والأفضل أن تجلس مع طفلك.', h('br'), h('small', {}, 'Keep sessions short (5–7 minutes): one unit or part of it. Sit with your child.')),
        h('li', {}, 'كرّر الكلمات في يومك: «هٰذا أَنْفِي»، «أَغْسِلُ يَدَيَّ».', h('br'), h('small', {}, 'Use the Arabic words during the day: at the table, at bath time, when dressing.')),
        h('li', {}, 'في الأوامر الحركية يفعل الطفل الحركة ثم يضغط «فَعَلْتُ».', h('br'), h('small', {}, 'In action commands, your child does the movement, then taps «فَعَلْتُ» (I did it).')),
        h('li', {}, 'لا خطأ يُعاقب عليه: بعد المحاولة الثانية يلمع الجواب.', h('br'), h('small', {}, 'There is no failing: after the second try the answer glows.')),
        h('li', {}, 'الصوت: سجّل العبارات بصوتك من «التسجيل»، وإلا استُعمل صوت الجهاز إن وُجد.', h('br'), h('small', {}, 'Voice: record the lines in your own voice in “Recording”. Otherwise the device voice is used if available.')),
        h('li', {}, 'في آخر كل درس صفحة «كلماتي»: الكلمات بالعربية والإنجليزية والصينية، ولكل لغة زر استماع. سجّل الإنجليزية والصينية من «التسجيل» أيضاً.', h('br'), h('small', {}, 'Each lesson ends with “My words”: the words in Arabic, English and Chinese, with a listen button for each. You can record English and Chinese in “Recording” too.'))),
      h('h2', {}, 'الكلمات · Vocabulary'), h('p', {}, 'القائمة الكاملة بالمعنى والنطق في «الكلمات». The full list with meanings and pronunciation is in “Words”.')));
  },

  settings(body) {
    const voice = Audio_.hasVoice();
    body.append(
      h('div', { class: 'p-set' }, h('b', {}, 'الطفل · Child'),
        h('div', { class: 'row' }, btn('وَلَدٌ · boy', () => { S.gender = 'boy'; save(); viewParent('settings'); }, S.gender === 'boy' ? 'on' : ''),
          btn('بِنْتٌ · girl', () => { S.gender = 'girl'; save(); viewParent('settings'); }, S.gender === 'girl' ? 'on' : ''))),
      h('div', { class: 'p-set' }, h('b', {}, 'صوت الجهاز عند غياب التسجيل · Device voice when no recording'),
        h('div', { class: 'row' }, btn(S.settings.tts ? 'مفعَّل · On' : 'متوقف · Off', () => { S.settings.tts = !S.settings.tts; save(); viewParent('settings'); }, S.settings.tts ? 'on' : '')),
        h('small', {}, voice ? 'في الجهاز صوت عربي. An Arabic voice is available.' : 'لا صوت عربي في هذا الجهاز: سجّل العبارات أو أضف صوتاً عربياً من إعدادات الجهاز. No Arabic voice on this device: record the lines or add an Arabic voice in the device settings.'),
        h('small', {}, `English: ${Audio_.hasVoice('en') ? '✓' : '✗'} · 中文: ${Audio_.hasVoice('zh') ? '✓' : '✗'}`)),
      h('div', { class: 'p-set' }, h('b', {}, 'لغة الترجمة في شاشة ولي الأمر · Translation language (parents only)'),
        h('div', { class: 'row' }, [['en', 'English'], ['zh', '中文 + Pīnyīn'], ['both', 'English + 中文']].map(([v, l]) => btn(l, () => { S.settings.tl = v; save(); viewParent('settings'); }, S.settings.tl === v ? 'on' : ''))),
        h('small', {}, 'شاشات الطفل بالعربية، إلا صفحة «كلماتي» في آخر كل درس فهي باللغات الثلاث. The child’s screens are in Arabic, except the “My words” page at the end of each lesson, which shows all three languages.')),
      h('div', { class: 'p-set' }, h('b', {}, 'التقدم · Progress'),
        btn('مسح تقدّم الطفل · Reset progress', () => { if (confirm('مسح التقدم؟ Reset progress?')) { S.units = {}; S.words = {}; save(); viewParent('settings'); } }, 'danger')),
      h('div', { class: 'p-set' }, h('b', {}, 'عن التطبيق · About'),
        h('small', {}, '«أنا وجسمي» من مشروع «رحلة داخل جسمي». رسوم الأعضاء من Servier Medical Art برخصة CC BY 4.0. الخط Baloo Bhaijaan 2 برخصة SIL OFL. Organ drawings: Servier Medical Art (CC BY 4.0). Font: Baloo Bhaijaan 2 (SIL OFL).')));
  },
};
function bar(label, n, of) { return h('div', { class: 'p-bar' }, h('span', {}, label), h('div', { class: 'track' }, h('i', { style: `width:${of ? Math.round(100 * n / of) : 0}%` })), h('b', {}, `${n}/${of}`)); }

/* ================= استوديو التسجيل ================= */
const Studio = {
  /* take: التسجيل الجاري الآن (واحد فقط في كل وقت). يُفتح الميكروفون لكل تسجيل ويُغلق بعده،
     فلا يبقى مسار ميت يمنع التسجيلات التالية، ولا يبقى الجهاز في وضع المكالمة فيخفت صوت ▶ */
  stream: null, take: null, busy: false, timer: null, MAX: 20,
  release() { if (this.stream) this.stream.getTracks().forEach(t => { try { t.stop(); } catch { } }); this.stream = null; },
  /* الخروج من الاستوديو: يُلغى التسجيل الجاري ولا يُحفظ */
  close() { this.stopTake(false, false); this.release(); },
  mime() { const c = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']; return (window.MediaRecorder && c.find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m))) || ''; },
  lang: 'ar', missing: false,
  rowOf(body, id) { return [...body.querySelectorAll('.s-row')].find(r => r.dataset.id === id) || null; },
  /* رسالة ظاهرة في صف العبارة بدل الفشل الصامت */
  say(body, id, msg) {
    const row = this.rowOf(body, id); if (!row) { alert(msg); return; }
    const old = $('.s-err', row); if (old) old.remove();
    $('.s-text', row).append(h('small', { class: 's-err', role: 'alert' }, msg));
  },
  /* الانتقال داخل الاستوديو (لغة، مجموعة، تصفية) يحفظ التسجيل الجاري أولاً */
  async go(fn) { if (this.busy) return; this.busy = true; try { await this.stopTake(true, false); } finally { this.busy = false; } fn(); },
  /* كل لغة لها قائمتها: العربية كل العبارات، والإنجليزية والصينية كلمات صفحة «كلماتي» */
  linesOf(lang) {
    if (lang === 'ar') return allLines().map(l => ({ id: l.id, text: l.ar, sub: l.en, group: l.group }));
    return allForeign().filter(l => l.lang === lang).map(l => ({ id: l.id, text: l.text, sub: lang === 'zh' ? `${l.py} · ${l.ar}` : l.ar, group: l.group }));
  },
  async render(body, group = 'الكل', lang = this.lang) {
    this.lang = lang;
    const all = this.linesOf(lang); const groups = lang === 'ar' ? ['الكل', ...new Set(all.map(l => l.group))] : ['الكل'];
    if (!groups.includes(group)) group = 'الكل';
    const clips = Object.fromEntries((await DB.all()).map(c => [c.id, c]));
    const ok = all.filter(l => clips[l.id] && clips[l.id].text === l.text).length;
    const list = h('div', { class: 's-list' });
    const sel = h('select', { onchange: () => this.go(() => { body.replaceChildren(); this.render(body, sel.value); }) }, groups.map(g => h('option', { value: g, selected: g === group }, g)));
    /* لكل لغة عدد ما لم يُسجَّل بعد، حتى يُكمَل الناقص (والعربية أولاً لأن صوت الجهاز العربي يخطئ في التشكيل) */
    const left = v => this.linesOf(v).filter(l => !(clips[l.id] && clips[l.id].text === l.text)).length;
    const langs = h('div', { class: 'row s-langs' }, [['ar', 'العربية'], ['en', 'English'], ['zh', '中文']].map(([v, l]) => {
      const n = left(v);
      return btn([l, h('small', {}, n ? `ناقص ${AR_DIGITS(n)} · ${n} left` : 'اكتمل ✓ · complete')], () => this.go(() => this.render(body, 'الكل', v)), v === lang ? 'on' : '');
    }));
    const missBtn = btn(this.missing ? '✓ ما لم يُسجَّل فقط · Not recorded only' : 'ما لم يُسجَّل فقط · Not recorded only', () => this.go(() => { this.missing = !this.missing; this.render(body, group); }), 'mini' + (this.missing ? ' on' : ''));
    const note = lang === 'ar'
      ? 'اقرأ النص بصوت واضح وبطيء وبالتشكيل كما هو. اضغط ⏺ للتسجيل ثم ⏹. Read slowly and clearly, exactly as written. Press ⏺ to record, ⏹ to stop.'
      : 'سجّل نطق الكلمة بهذه اللغة لصفحة «كلماتي». إن لم يوجد تسجيل استُعمل صوت الجهاز لهذه اللغة. Record each word in this language for the “My words” page. Without a recording, the device voice for this language is used.';
    body.replaceChildren(
      langs,
      h('div', { class: 's-head' },
        h('div', {}, h('b', {}, `سُجِّل ${AR_DIGITS(ok)} من ${AR_DIGITS(all.length)}`), h('small', {}, ` · ${ok} of ${all.length} recorded`)),
        sel, missBtn,
        btn('⬇️ تصدير · Export', () => this.export(), 'mini'),
        h('label', { class: 'btn mini' }, '⬆️ استيراد · Import', h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => this.import(e.target.files[0], body) }))),
      h('p', { class: 'p-note' }, note),
      list);
    if (!window.MediaRecorder || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) list.append(h('p', { class: 'warn' }, 'هذا المتصفح لا يسجّل الصوت. This browser cannot record audio.'));
    for (const l of all.filter(l => group === 'الكل' || l.group === group)) {
      const c = clips[l.id]; const state = !c ? 'none' : c.text === l.text ? 'ok' : 'stale';
      if (this.missing && state === 'ok') continue;
      const badge = { none: '○', ok: '✓', stale: '⚠️' }[state];
      const row = h('div', { class: `s-row ${state}`, 'data-id': l.id },
        h('span', { class: 's-badge', title: state === 'stale' ? 'النص تغيّر بعد التسجيل · text changed' : '' }, badge),
        h('div', { class: 's-text' }, h('div', lang === 'ar' ? { class: 'ar' } : { class: 'fl', lang, dir: 'ltr' }, l.text), h('small', {}, l.sub)),
        btn('⏺', () => this.toggle(l, body, group), 'mini rec', { 'aria-label': 'تسجيل · Record' }),
        btn('▶', () => Audio_.play(l.id), 'mini'),
        c ? btn('🗑', async () => { if (!confirm('حذف هذا التسجيل؟ Delete this recording?')) return; try { await DB.del(l.id); } catch { } this.render(body, group); }, 'mini', { 'aria-label': 'حذف · Delete' }) : '');
      list.append(row);
    }
    /* إن أُعيد رسم القائمة أثناء التسجيل يبقى الصف الجاري ظاهرًا كما هو */
    if (this.take) this.mark(body);
    if (!list.querySelector('.s-row')) list.append(h('p', { class: 'p-note' }, 'سُجِّل كل ما في هذه القائمة. Everything in this list is recorded.'));
  },
  /* يُظهر الصف الذي يُسجَّل الآن: ⏹ وعدّاد الثواني */
  mark(body) {
    const t = this.take; if (!t) return;
    const row = this.rowOf(body, t.id); if (!row) return;
    row.classList.add('recording'); $('.rec', row).textContent = '⏹';
    let tm = $('.s-timer', row); if (!tm) { tm = h('small', { class: 's-timer' }); $('.s-text', row).append(tm); }
    const s = Math.floor((Date.now() - t.at) / 1000);
    tm.textContent = `⏺ ${AR_DIGITS(s)} / ${AR_DIGITS(this.MAX)} ث · ${s}s`;
  },
  /* الضغط على ⏺: إن كان صف آخر يُسجَّل حُفظ تسجيله أولاً ثم بدأ هذا الصف؛ والضغط على الصف نفسه يوقفه */
  async toggle(line, body, group) {
    if (this.busy) return;
    this.busy = true;
    try {
      const t = this.take;
      if (t) { await this.stopTake(true, true); if (t.id === line.id) return; }
      try { await this.startTake(line, body, group); }
      catch (e) {
        this.take = null; this.release();
        const denied = e && /NotAllowed|Permission|Security/i.test(e.name || '');
        const nomic = e && /NotFound|NotReadable|Overconstrained|Abort/i.test(e.name || '');
        this.say(body, line.id, denied ? 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات الجهاز ثم أعد المحاولة. Microphone permission was denied.'
          : nomic ? 'الميكروفون مشغول أو غير موجود. أغلق التطبيقات الأخرى التي تستعمله ثم أعد المحاولة. The microphone is busy or missing.'
          : 'تعذّر بدء التسجيل. أعد المحاولة. Recording could not start, please try again.');
      }
    } finally { this.busy = false; }
  },
  async startTake(line, body, group) {
    if (!window.MediaRecorder || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { const e = new Error('unsupported'); e.name = 'NotSupportedError'; throw e; }
    Audio_.stop();
    const open = async () => {
      this.release();
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
      if (!this.stream.getAudioTracks().some(t => t.readyState === 'live')) { const e = new Error('no live track'); e.name = 'NotReadableError'; throw e; }
      const type = this.mime();
      let rec; try { rec = new MediaRecorder(this.stream, type ? { mimeType: type } : undefined); } catch { rec = new MediaRecorder(this.stream); }
      rec.start();
      return { rec, type };
    };
    /* محاولة ثانية بميكروفون جديد إن فشلت الأولى لسبب غير المنع */
    let r; try { r = await open(); } catch (e) { if (/NotAllowed|Permission|Security|NotSupported/i.test(e.name || '')) throw e; r = await open(); }
    const t = { id: line.id, text: line.text, body, group, rec: r.rec, type: r.type, chunks: [], at: Date.now() };
    t.rec.ondataavailable = e => { if (e.data && e.data.size) t.chunks.push(e.data); };
    t.done = new Promise(res => { t.rec.onstop = res; t.rec.onerror = res; });
    this.take = t; this.mark(body);
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (this.take !== t) return;
      if (Date.now() - t.at >= this.MAX * 1000) { if (!this.busy) { this.busy = true; this.stopTake(true, true).finally(() => { this.busy = false; }); } }
      else this.mark(t.body);
    }, 500);
  },
  /* يوقف التسجيل الجاري، ويحفظه إن طُلب، ثم يطلق الميكروفون */
  async stopTake(save, rerender) {
    const t = this.take; if (!t) return;
    this.take = null; clearInterval(this.timer); this.timer = null;
    try { if (t.rec.state !== 'inactive') t.rec.stop(); } catch { }
    await Promise.race([t.done, new Promise(r => setTimeout(r, 4000))]);
    this.release();
    if (!save) return;
    const blob = new Blob(t.chunks, { type: (t.rec.mimeType || t.type || 'audio/webm').split(';')[0] });
    let msg = '';
    if (blob.size < 800) msg = 'لم يُلتقط صوت. سجّل مرة أخرى وتكلّم قرب الميكروفون. No sound was captured, please record again.';
    else {
      try { await DB.put({ id: t.id, blob, text: t.text, type: blob.type, at: Date.now() }); }
      catch { msg = 'تعذّر حفظ التسجيل في الجهاز. قد تكون المساحة ممتلئة. The recording could not be saved.'; }
    }
    if (rerender) await this.render(t.body, t.group);
    if (msg) this.say(t.body, t.id, msg);
  },
  async export() {
    const clips = await DB.all(); const out = { app: 'ana-wa-jismi', version: 1, at: new Date().toISOString(), clips: {} };
    for (const c of clips) out.clips[c.id] = { text: c.text, type: c.type, data: await blobToB64(c.blob) };
    const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })), download: `ana-wa-jismi-audio-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  },
  async import(file, body) {
    if (!file) return;
    try {
      const j = JSON.parse(await readText(file)); let n = 0;
      for (const [id, c] of Object.entries(j.clips || {})) { if (clipText(id) == null || typeof c.data !== 'string') continue; await DB.put({ id, text: String(c.text || ''), type: String(c.type || ''), blob: b64ToBlob(c.data, c.type), at: Date.now() }); n++; }
      alert(`استُورد ${n} تسجيلاً. Imported ${n} recordings.`);
    } catch { alert('الملف غير صالح. Invalid file.'); }
    this.render(body);
  },
};
/* قراءة ملف نصي، وتعمل أيضًا في متصفحات الأجهزة القديمة التي لا تعرف file.text() */
const readText = f => f.text ? f.text() : new Promise((r, x) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result)); fr.onerror = x; fr.readAsText(f); });
const blobToB64 = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(b); });
function b64ToBlob(b64, type) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: type || 'audio/webm' }); }

/* ================= البدء ================= */
document.addEventListener('visibilitychange', () => { if (document.hidden) Audio_.stop(); });
document.addEventListener('gesturestart', e => e.preventDefault());
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
viewHome();
