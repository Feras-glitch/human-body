#!/usr/bin/env node
// «Journey Inside My Body» النسخة الإنجليزية (قرار صاحب المشروع، 6 ديسمبر 2026): تطبيق ثالث مستقل من المصدر نفسه.
// لا يمسّ app/v2: يُنسخ التطبيق العربي المبني إلى dist/en-www ثم يُترجم فيه كل نص عربي ظاهر من جداول en/strings/*.json
// (المفتاح هو النص العربي نفسه، فإن تغيّر العربي بعد الترجمة صار نصاً بلا ترجمة ويظهر في التقرير)،
// وتُطبَّق تعديلات الشيفرة الخاصة بالإنجليزية من en/patches.mjs (كل تعديل يجب أن يطابق موضعاً واحداً، وإلا يفشل البناء).
// الاستعمال: npm run build && node tools/build-en.mjs [مجلد الإخراج]   — التقرير في build/en-missing.json
import { cpSync, mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const req = createRequire(import.meta.url);
/* محلّل الشيفرة acorn 8.18 (رخصة MIT) مضمَّن في tools/vendor ليعمل البناء بلا إنترنت */
const acorn = req('./vendor/acorn.cjs'), walk = req('./vendor/acorn-walk.cjs');
const OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'dist/en-www', SRC = 'app/v2';
const AR = /[؀-ۿ]/;

/* الجداول: كل ملف في en/strings يحمل {"النص العربي": "English"}؛ القيمة الفارغة تعني «لم يُترجم بعد» */
const MAP = new Map(), ORIGIN = new Map();
for (const f of readdirSync('en/strings').filter(f => f.endsWith('.json')).sort()) {
  const o = JSON.parse(readFileSync('en/strings/' + f, 'utf8'));
  for (let [k, v] of Object.entries(o)) { if (k.startsWith('//')) continue; if (typeof v === 'string' && v.trim()) { if (v === '∅') v = ''; if (v === '=') v = k; /* ∅ = الترجمة نص فارغ (لاحقة تأنيث مثلاً)؛ = يبقى النص كما هو (نمط أو قائمة نطق عربية لا تُعرض) */ if (MAP.has(k) && MAP.get(k) !== v) console.warn(`⚠ ترجمتان للنص نفسه (${ORIGIN.get(k)} و${f}): ${k.slice(0, 50)}`); MAP.set(k, v); ORIGIN.set(k, f); } }
}
/* النص الشرعي العربي لا يُترجم ولا يُعدّ ناقصاً: متن الحديث وراويه من السجل، ونص الآية، وكل ما فيه ﴿ ﴾ */
const SKIP = new Set();
{ const H = JSON.parse(readFileSync('hadith/registry.json', 'utf8')), V = JSON.parse(readFileSync('quran/verses.json', 'utf8'));
  for (const [k, h] of Object.entries(H)) if (k !== '_meta') { SKIP.add(h.text); SKIP.add(h.lead); SKIP.add(h.text + '.'); }
  for (const v of Object.values(V)) for (const f of ['text', 'emlaey', 'uthmani']) if (typeof v[f] === 'string') SKIP.add(v[f]); }
const used = new Set(), missing = new Map(); // النص ← الملفات
const miss = (s, where) => { if (!missing.has(s)) missing.set(s, new Set()); missing.get(s).add(where); };
const tr = (s, where) => { if (!AR.test(s) || SKIP.has(s) || /^\s*﴿[^﴾]*﴾\s*$/.test(s)) return s; if (MAP.has(s)) { used.add(s); return MAP.get(s); } miss(s, where); return s; };

/* النصوص في الشيفرة: سلاسل '…' و"…" تُستبدل كاملة؛ والقوالب `…${x}…` مفتاحها أجزاؤها بعلامات {{0}} {{1}}…
   فتستطيع الترجمة أن تغيّر ترتيب ما بين ${} */
const esc = s => JSON.stringify(s);
const escTpl = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
function translateJS(src, where) {
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true }); }
  catch (e) { throw new Error(`${where}: تعذّر تحليل الشيفرة: ${e.message}`); }
  const edits = [];
  /* المصطلح العربي يبقى عربياً: قيمة ar في كائن مصطلح (فيه zh) لا تُترجم، فالإنجليزية في en */
  const keepAr = new Set();
  walk.full(ast, n => { if (n.type !== 'ObjectExpression') return; const key = p => p.key && (p.key.name ?? p.key.value);
    if (!n.properties.some(p => key(p) === 'zh')) return; for (const p of n.properties) { if (key(p) === 'ar' && p.value?.type === 'Literal') keepAr.add(p.value.start);
      /* صيغ المطابقة العربية (match) لا تُترجم: الإنجليزية في en/terms-match.json */
      if (key(p) === 'match' && p.value?.type === 'ArrayExpression') for (const e of p.value.elements) if (e?.type === 'Literal') keepAr.add(e.start); } });
  walk.full(ast, n => {
    if (n.type === 'Literal' && keepAr.has(n.start)) return;
    if (n.type === 'Literal' && typeof n.value === 'string' && AR.test(n.value)) {
      const t = tr(n.value, where); if (t !== n.value) edits.push([n.start, n.end, esc(t)]);
    } else if (n.type === 'TemplateLiteral' && n.quasis.some(q => AR.test(q.value.cooked ?? ''))) {
      const key = n.quasis.map((q, i) => (q.value.cooked ?? q.value.raw) + (i < n.expressions.length ? `{{${i}}}` : '')).join('');
      const t = tr(key, where); if (t === key) return;
      edits.push([n.start, n.end, null, { text: escTpl(t), exprs: n.expressions.map(e => [e.start, e.end]), key }]);
    }
  });
  /* ما بداخل ${…} في قالب مترجَم يُترجم هو أيضاً: تُطبَّق التعديلات تداخلاً */
  edits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const render = (from, to) => { let out = '', p = from;
    for (let i = 0; i < edits.length; i++) { const [s0, e0, r, tpl] = edits[i]; if (s0 < p || e0 > to || s0 < from) continue;
      out += src.slice(p, s0);
      if (tpl) out += '`' + tpl.text.replace(/\{\{(\d+)\}\}/g, (m, k) => { const x = tpl.exprs[+k]; if (!x) throw new Error(`${where}: علامة {{${k}}} لا مقابل لها في: ${tpl.key.slice(0, 60)}`); return '${' + render(x[0], x[1]) + '}'; }) + '`';
      else out += r;
      p = e0; }
    return out + src.slice(p, to); };
  return render(0, src.length);
}
/* صفحات HTML: الشيفرة المضمّنة، والنصوص بين الوسوم، وقيم title وalt وaria-label وplaceholder */
function translateHTML(html, where) {
  return html.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/).map(part => {
    if (/^<script\b/.test(part)) { const m = part.match(/^(<script\b[^>]*>)([\s\S]*?)(<\/script>)$/); return /\bsrc=/.test(m[1]) || !AR.test(m[2]) ? part : m[1] + translateJS(m[2], where) + m[3]; }
    if (/^<style\b/.test(part)) return part;
    return part.replace(/>([^<]*[؀-ۿ][^<]*)</g, (m, t) => { const k = t.trim(); const v = tr(k, where); return '>' + t.replace(k, () => v) + '<'; })
      .replace(/\b(title|alt|aria-label|placeholder|content)="([^"]*[؀-ۿ][^"]*)"/g, (m, a, t) => `${a}="${tr(t, where).replace(/"/g, '&quot;')}"`);
  }).join('');
}

/* 1) النسخ: التطبيق المبني كله، بلا التسجيلات العربية (تلاوات القرآن تبقى) */
if (!existsSync(SRC + '/U01.L01.html')) throw new Error('شغّل npm run build أولاً');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(SRC)) {
  if (/-template\.html$/.test(f)) continue;
  if (f === 'audio') { mkdirSync(OUT + '/audio', { recursive: true }); cpSync(SRC + '/audio/quran', OUT + '/audio/quran', { recursive: true }); continue; }
  cpSync(join(SRC, f), join(OUT, f), { recursive: true });
}
for (const f of readdirSync('en/www')) cpSync('en/www/' + f, join(OUT, f), { recursive: true });

/* 1ب) النصوص الشرعية بالإنجليزية: ما أقرّه صاحب المشروع وحده (approved: true). حواشي رواد لولي الأمر والمعلم
   (قراره 2026-12-08): مطوية تحت «Notes for parents and teachers»، والنص يُعرض كما هو */
{ const Q = JSON.parse(readFileSync('en/quran-rwwad.json', 'utf8')), H = existsSync('en/hadith-en.json') ? JSON.parse(readFileSync('en/hadith-en.json', 'utf8')) : {};
  const q = {}, h = {}; for (const [k, v] of Object.entries(Q)) if (!k.startsWith('_') && v.approved) q[k] = { en: v.shown ?? v.en, fn: v.footnotes || '' };
  for (const [k, v] of Object.entries(H)) if (!k.startsWith('_') && v.status === 'approved') h[k] = { en: v.en, src: v.source || '' };
  const src = Q._source;
  writeFileSync(join(OUT, 'faith-en.js'), `/* مولَّد: tools/build-en.mjs — ترجمة معاني الآيات: ${src.name} (${src.version})، ${src.site} */
const FAITH_EN = ${JSON.stringify({ q, h, qsrc: `${src.name}, ${src.version} (QuranEnc.com)` })};
const enEsc = s => String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const enVerse = k => { const t = FAITH_EN.q[k]; return t ? \`<div class="en-mean" lang="en">\${enEsc(t.en)}\${t.fn ? '<details class="en-fn"><summary>Notes for parents and teachers</summary><small>'+enEsc(t.fn)+'</small></details>' : ''}<small>Translation of the meanings: \${enEsc(FAITH_EN.qsrc)}</small></div>\` : ''; };
const enHadith = k => { const t = FAITH_EN.h[k]; return t ? \`<div class="en-mean" lang="en">\${enEsc(t.en)}\${t.src ? '<small>'+enEsc(t.src)+'</small>' : ''}</div>\` : ''; };
const enHadithText = k => (FAITH_EN.h[k] || {}).en || '';
/* صيغ إضافية لكل مصطلح إنجليزي يُعرف بها أول ذكره (en/terms-match.json) */
const EN_MATCH = ${existsSync('en/terms-match.json') ? readFileSync('en/terms-match.json', 'utf8').trim() : '{}'};
`); }

/* 2) تعديلات الشيفرة الخاصة بالإنجليزية: قبل الترجمة، على النص العربي كما هو في المصدر */
const { PATCHES } = await import('../en/patches.mjs');
for (const p of PATCHES) {
  for (const file of [].concat(p.file)) {
    const fp = join(OUT, file); const s = readFileSync(fp, 'utf8');
    if (p.re) { const n = (s.match(p.re) || []).length; if (!n) throw new Error(`تعديل «${p.why}» في ${file}: لا موضع له — تغيّر المصدر؟`); writeFileSync(fp, s.replace(p.re, p.replace)); continue; }
    const n = s.split(p.find).length - 1;
    if (n !== (p.count || 1)) throw new Error(`تعديل «${p.why}» في ${file}: وجد ${n} موضعاً بدل ${p.count || 1} — تغيّر المصدر؟`);
    writeFileSync(fp, s.split(p.find).join(p.replace));
  }
}

/* 3) الترجمة */
const files = [];
const list = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (!/^(img|fonts|audio)$/.test(f)) list(p); } else files.push(p); } };
list(OUT);
for (const fp of files) {
  const rel = fp.slice(OUT.length + 1);
  if (rel.endsWith('.js')) { const s = readFileSync(fp, 'utf8'); if (AR.test(s)) writeFileSync(fp, translateJS(s, rel)); }
  else if (rel.endsWith('.html')) {
    let s = readFileSync(fp, 'utf8').replace(/<html lang="ar" dir="rtl">/, '<html lang="en" dir="ltr">');
    s = s.replace('<link rel="stylesheet" href="engine.css">', '<link rel="stylesheet" href="engine.css">\n<link rel="stylesheet" href="en.css">')
      .replace('<script src="lesson-runtime.js"></script>', '<script src="faith-en.js"></script>\n<script src="lesson-runtime.js"></script>');
    writeFileSync(fp, translateHTML(s, rel));
  }
}

/* 3ب) بصمة النسخة الإنجليزية «en-…» (tools/build-info.mjs): لا تُثبَّت فيها حزمة تحديث عربية ولا العكس */
if (existsSync(join(OUT, 'build-info.json'))) {
  const bi = JSON.parse(readFileSync(join(OUT, 'build-info.json'), 'utf8'));
  if (!String(bi.content).startsWith('en-')) bi.content = 'en-' + bi.content;
  writeFileSync(join(OUT, 'build-info.json'), JSON.stringify(bi) + '\n');
  writeFileSync(join(OUT, 'build-info.js'), `/* مولَّد: tools/build-info.mjs — لا يُعدَّل يدوياً */\nwindow.BUILD_INFO = ${JSON.stringify(bi)};\n`);
}

/* 4) التقرير: ما بقي بلا ترجمة (مرتّباً بملفه) وما في الجداول ولم يُستعمل */
const byFile = {}; for (const [s, w] of missing) for (const f of w) (byFile[f] ||= []).push(s);
const unused = [...MAP.keys()].filter(k => !used.has(k)).map(k => ({ file: ORIGIN.get(k), ar: k }));
mkdirSync('build', { recursive: true });
writeFileSync('build/en-missing.json', JSON.stringify({ missing: byFile, unused }, null, 1));
const nMiss = missing.size, nAll = nMiss + used.size;
console.log(`${OUT}: ${used.size}/${nAll} نصاً مترجماً (${(100 * used.size / Math.max(1, nAll)).toFixed(1)}%)، بلا ترجمة ${nMiss}، وغير مستعمل في الجداول ${unused.length} — build/en-missing.json`);
// --strict (الحزم وCI): لا تُبنى النسخة الإنجليزية ونص عربي فيها بلا ترجمة
if (process.argv.includes('--strict') && nMiss) { console.error(`✗ ${nMiss} نصاً بلا ترجمة: انظر build/en-missing.json`); process.exit(1); }
