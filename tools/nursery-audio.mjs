#!/usr/bin/env node
/* «أنا وجسمي»: يحوّل ملف التسجيلات المصدَّر من شاشة ولي الأمر إلى ملفات صوت داخل التطبيق.
   الاستعمال:  node tools/nursery-audio.mjs ana-wa-jismi-audio-YYYY-MM-DD.json
   - يكتب كل تسجيل في nursery/audio/<id>.<ext> (العربية، والإنجليزية en:، والصينية zh:)
   - يحوّل webm/ogg إلى m4a إن وُجد ffmpeg (ليعمل على آيباد)، وإلا يبقيه كما هو.
   - يكتب nursery/audio/index.js بخريطة {id:{f,text}}؛ التطبيق لا يستعمل ملفاً تغيّر نصّه بعد تسجيله. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'nursery');
const require = createRequire(import.meta.url);
const { allLines, allForeign } = require(join(root, 'data.js'));
/* كل معرّف وبصمته: العبارات العربية، وكلمات «كلماتي» بالإنجليزية (en:) والصينية (zh:) */
const TEXT = Object.fromEntries([...allLines().map(l => [l.id, l.ar]), ...allForeign().map(l => [l.id, l.text])]);

const src = process.argv[2];
if (!src) { console.error('الاستعمال: node tools/nursery-audio.mjs <ملف التصدير.json>'); process.exit(1); }
const j = JSON.parse(readFileSync(src, 'utf8'));
if (j.app !== 'ana-wa-jismi') { console.error('هذا ليس ملف تسجيلات «أنا وجسمي».'); process.exit(1); }

const outDir = join(root, 'audio'); mkdirSync(outDir, { recursive: true });
const idxPath = join(outDir, 'index.js');
let map = {};
if (existsSync(idxPath)) { try { map = JSON.parse(readFileSync(idxPath, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch { map = {}; } }
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const extOf = t => (/mp4|m4a|aac/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : /mpeg|mp3/.test(t) ? 'mp3' : /wav/.test(t) ? 'wav' : 'webm');
const safe = id => id.replace(/[^a-zA-Z0-9._-]/g, '_');

let added = 0, skipped = 0, stale = 0;
for (const [id, c] of Object.entries(j.clips || {})) {
  const text = TEXT[id];
  if (text == null || typeof c.data !== 'string') { skipped++; continue; }
  if (c.text !== text) { stale++; console.warn(`⚠️ ${id}: النص تغيّر بعد التسجيل، لن يُستعمل حتى يُعاد تسجيله.`); continue; }
  let ext = extOf(String(c.type || '')); const base = join(outDir, safe(id));
  writeFileSync(`${base}.${ext}`, Buffer.from(c.data, 'base64'));
  if (hasFfmpeg && (ext === 'webm' || ext === 'ogg')) {
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${base}.${ext}`, '-ac', '1', '-c:a', 'aac', '-b:a', '64k', `${base}.m4a`]);
    if (r.status === 0) { unlinkSync(`${base}.${ext}`); ext = 'm4a'; }
  }
  map[id] = { f: `${safe(id)}.${ext}`, text }; added++;
}
const sorted = Object.fromEntries(Object.keys(map).sort().map(k => [k, map[k]]));
writeFileSync(idxPath, `/* مولَّد من tools/nursery-audio.mjs — لا تحرّره يدوياً */\nwindow.NURSERY_AUDIO = ${JSON.stringify(sorted, null, 1)};\n`);
const total = Object.keys(TEXT).length;
console.log(`أُضيف ${added}، تُرك ${skipped}، نصّه تغيّر ${stale}. المسجَّل الآن ${Object.keys(sorted).length} من ${total} عبارة.`);
if (!hasFfmpeg) console.log('ملاحظة: ffmpeg غير موجود، فبقيت الملفات بصيغتها الأصلية (قد لا تعمل webm على آيباد).');
