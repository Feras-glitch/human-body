#!/usr/bin/env node
// الكتب الإنجليزية (كتاب المعلم ودفتر الأطلس): يترجم بيانات كل درس (lessons/<درس>.json) بجداول en/strings وen/books
// إلى build/en/lessons/<درس>.json، ومنها يولّد tools/generate-en.mjs الكتب. لا يمسّ lessons/.
//   node tools/en-books.mjs                 — يترجم الدروس كلها، ويذكر ما بقي بلا ترجمة
//   node tools/en-books.mjs --todo U01.L01  — يضيف ما ينقص هذا الدرس إلى en/books/U01.L01.json (قيمة فارغة)
// ما يبقى عربياً عمداً: نص الآية والحديث وعبارة التظليل فيهما (faith.*.text/highlight)، والمصطلح العربي وصيغه
// (concepts[].term.ar/match)، وسجل التغييرات (لا يُطبع في الكتب).
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';

const AR = /[؀-ۿ]/;
const T = {};
for (const dir of ['en/strings', 'en/books']) if (existsSync(dir))
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) for (const [k, v] of Object.entries(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')))) if (v) T[k] = v;
const KEEP = [/^faith\.(opening|closing)\.(text|highlight)$/, /^concepts\.\d+\.term\.(ar|match)(\.\d+)?$/, /^version\.changelog/, /^sources\.\d+\.url$/, /^dedication\./];
const keep = (p) => KEEP.some((r) => r.test(p));
const val = (k) => (T[k] === '=' ? k : T[k] === '∅' ? '' : T[k]);

const todo = process.argv[2] === '--todo' ? process.argv[3] : null;
const ids = readdirSync('lessons').filter((f) => /^U\d\d\.L\d\d\.json$/.test(f)).map((f) => f.slice(0, 7)).filter((id) => !todo || id === todo).sort();
mkdirSync('build/en/lessons', { recursive: true });
let missingAll = 0;
for (const id of ids) {
  const L = JSON.parse(readFileSync(`lessons/${id}.json`, 'utf8'));
  const miss = [];
  const walk = (v, p) => {
    if (typeof v === 'string') {
      if (!AR.test(v) || keep(p)) return v;
      if (T[v] !== undefined && T[v] !== '') return val(v);
      miss.push(v); return v;
    }
    if (Array.isArray(v)) return v.map((x, i) => walk(x, p ? `${p}.${i}` : String(i)));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, p ? `${p}.${k}` : k)]));
    return v;
  };
  const E = walk(L, '');
  writeFileSync(`build/en/lessons/${id}.json`, JSON.stringify(E, null, 1));
  const uniq = [...new Set(miss)];
  missingAll += uniq.length;
  if (todo) {
    mkdirSync('en/books', { recursive: true });
    const p = `en/books/${id}.json`, cur = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
    let added = 0; for (const s of uniq) if (!(s in cur)) { cur[s] = ''; added++; }
    writeFileSync(p, JSON.stringify(cur, null, 1) + '\n');
    console.log(`${p}: أضيف ${added}، والمجموع ${Object.keys(cur).length}، بلا ترجمة ${Object.values(cur).filter((v) => !v).length}`);
  } else if (uniq.length) console.log(`${id}: بلا ترجمة ${uniq.length}`);
}
if (!todo) console.log(`build/en/lessons: ${ids.length} دروس، بلا ترجمة ${missingAll}`);
