#!/usr/bin/env node
// ورقة عمل المترجم: يضيف إلى en/strings/<الاسم>.json ما ينقص ترجمته من الملفات المطلوبة (قيمة فارغة "")،
// ولا يمسّ ما تُرجم. يقرأ build/en-missing.json الذي يكتبه tools/build-en.mjs.
//   node tools/en-todo.mjs ui            — واجهة المحرك والصفحات العامة
//   node tools/en-todo.mjs U01.L01       — كل ما يخص الدرس: صفحته، واختباره، ومشاهده، وبياناته في شاشة ولي الأمر وصفحة الوحدة وصفحة «من أين أبدأ؟»
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const name = process.argv[2]; if (!name) throw new Error('الاسم مطلوب: ui أو معرّف درس');
const { missing } = JSON.parse(readFileSync('build/en-missing.json', 'utf8'));
const UI_FILES = ['engine.js', 'lesson-runtime.js', 'test-runtime.js', 'state.js', 'recording.js', 'audio-key.js', 'index.html', 'review.html', 'guide.html', 'licenses.html'];
const tpl = ['app/v2/unit-template.html', 'app/v2/placement-template.html', 'app/v2/index-template.html', 'app/v2/review.html'].map(f => readFileSync(f, 'utf8')).join('\n');
const all = new Map(); for (const [f, l] of Object.entries(missing)) for (const s of l) { if (!all.has(s)) all.set(s, new Set()); all.get(s).add(f); }
const isUI = (s, fs) => [...fs].some(f => UI_FILES.includes(f)) || (/^(U\d\d\.unit\.html|placement\.html)$/.test([...fs][0]) && tpl.includes(s));
let pick;
if (name === 'ui') pick = [...all].filter(([s, fs]) => isUI(s, fs)).map(([s]) => s);
else {
  const L = JSON.parse(readFileSync(`lessons/${name}.json`, 'utf8')); const blob = JSON.stringify(L);
  const sc = existsSync(`app/v2/scenes/${name}.js`) ? readFileSync(`app/v2/scenes/${name}.js`, 'utf8') : '';
  const tid = name.replace(/\.L(\d\d)$/, '.T$1');
  pick = [...all].filter(([s, fs]) => !isUI(s, fs) && ([...fs].some(f => f === name + '.html' || f === tid + '.html' || f === `scenes/${name}.js`)
    || blob.includes(JSON.stringify(s).slice(1, -1)) || (sc && sc.includes(s)))).map(([s]) => s);
}
const p = `en/strings/${name}.json`; const cur = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
let added = 0; for (const s of pick) if (!(s in cur)) { cur[s] = ''; added++; }
writeFileSync(p, JSON.stringify(cur, null, 1) + '\n');
console.log(`${p}: أضيف ${added}، والمجموع ${Object.keys(cur).length}، بلا ترجمة ${Object.values(cur).filter(v => !v).length}`);
