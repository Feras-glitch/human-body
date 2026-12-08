#!/usr/bin/env node
// الكتب الإنجليزية: كتاب المعلم ودفترا الأطلس (طالب/طالبة) لدرس واحد، من بياناته المترجمة (build/en/lessons، يبنيها
// tools/en-books.mjs) — النسخة الإنجليزية من tools/generate.mjs بالبنية نفسها، بلا قوائم التسجيل وبيانات التطبيق.
// node tools/generate-en.mjs U03.L01  →  build/en/U03.L01/teacher.md, student-boy.md, student-girl.md
// النصوص الشرعية: الآية بخط المصحف كما هي، والحديث بمتنه العربي كما في السجل؛ وتحتهما المعنى بالإنجليزية إن أقرّه
// صاحب المشروع وحده (approved في en/quran-rwwad.json، وstatus: approved في en/hadith-en.json)، وإلا ملاحظة «بانتظار الاعتماد».
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { expand } from './text.mjs';
import { atlasData, locateView, customReplaced } from './atlas-names.mjs';

const id = process.argv[2];
const L = JSON.parse(readFileSync(`build/en/lessons/${id}.json`, 'utf8'));
const out = join('build', 'en', id);
mkdirSync(out, { recursive: true });

/* جداول الترجمة لما يأتي من خارج بيانات الدرس (مراجع الأحاديث ودرجاتها، وأسماء مناطق الجسم) */
const TT = {};
for (const dir of ['en/strings', 'en/books']) if (existsSync(dir))
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) for (const [k, v] of Object.entries(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')))) if (v) TT[k] = v;
const AR = /[؀-ۿ]/;
const MISS = new Set();
const tr = (s) => { if (!s || !AR.test(s)) return s; const v = TT[s]; if (v && v !== '=') return v === '∅' ? '' : v; MISS.add(s); return s; };

const X = (t) => typeof t === 'string' ? t.replace(/\{اسم\}/g, '[Name]') : t;
const MK = /\{([^{}|]*)\|([^{}|]*)\}/g;
const both = (t) => t.replace(/\{اسم\}/g, '[Name]').replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, b) => a === b ? a : `${a} / ${b}`);
const ATL = atlasData('dist/en-www');
const CUSTOM = customReplaced(L.id);
const TARGET_EN = { left_ventricle: 'the left ventricle', right_atrium: 'the right atrium', right_ventricle: 'the right ventricle', left_atrium: 'the left atrium', knee: 'the knee joint', plasma: 'the plasma layer' };
const HOW = { 'سؤال اختيار': 'a multiple-choice question', 'يلمسه الطفل على رسم الخلية': 'the child taps it on the cell drawing', 'يلمسه الطفل على رسم الجسم': 'the child taps it on the body drawing' };
const locEN = (it) => {
  if (CUSTOM.has(it.id)) return { prompt: it.prompt, answer: TARGET_EN[it.atlas_target] || it.atlas_target, how: 'the child taps it on a drawing made for this item' };
  const v = locateView(it, ATL, false);
  return { ...v, prompt: tr(v.prompt), options: v.options?.map(tr), answer: typeof v.answer === 'string' ? v.answer.split(' أو ').map(tr).join(' or ') : v.answer, how: HOW[v.how] || v.how };
};
const lv = (x) => x === 'A' ? 'A (8–9)' : x === 'B' ? 'B (10–12)' : '';
const byObj = (arr, oid) => arr.filter((i) => i.objective === oid);
const src = (ids = []) => ids.map((i) => `[${i}]`).join('');
const ABC = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const TYPE = { choose: 'choose', choose_reason: 'choose with a reason', compare: 'compare', explain_open: 'explain (open)', fix_model: 'fix the model', locate_on_atlas: 'find on the body', predict: 'predict', sequence: 'put in order', true_false_why: 'true or false, and why' };
const optList = (it) => (it.options || []).map((o, i) => `   ${ABC[i] ?? i + 1}. ${o}`).join('\n');
const ansText = (it) => {
  if (Array.isArray(it.answer) && it.options) return it.answer.map((i) => it.options[i]).join(' → ');
  if (typeof it.answer === 'number' && it.options) return it.options[it.answer];
  return String(it.answer);
};
let G = X;
const itemBlock = (it, withKey) => {
  const loc = it.type === 'locate_on_atlas' ? locEN(it) : null;
  if (loc) it = { ...it, prompt: loc.prompt, options: loc.options, answer: loc.answer };
  let s = `**${it.id}** (${TYPE[it.type] || it.type}, objective ${it.objective.split('.').pop()}${it.level ? ', level ' + lv(it.level) : ''})\n${G(it.prompt)}\n`;
  if (it.options?.length) s += optList(it) + '\n';
  if (withKey) {
    s += `> **Answer:** ${ansText(it)}${loc && !loc.options ? ` (${loc.how})` : ''}`;
    if (it.rubric) s += ` — rubric ${it.rubric}`;
    if (it.detects) s += ` — detects ${it.detects}`;
    if (it.feedback_wrong) s += `\n> **Hint after a wrong answer:** ${G(it.feedback_wrong)}`;
    if (it.explanation || it.feedback_correct) s += `\n> **Why (the child sees this after answering):** ${G(it.explanation || it.feedback_correct)}`;
    const fbo = it.feedback_by_option || {}, ks = Object.keys(fbo).map(Number).filter((k) => Number.isInteger(k)).sort((x, y) => x - y);
    if (ks.length) { s += `\n> **Reply to each wrong option:**`; for (const k of ks) s += `\n> - ${ABC[k] ?? k + 1}: ${G(fbo[k])}`; }
    s += '\n';
  }
  return s + '\n';
};
const altBlock = (it) => it.alt ? `> **Second-try alternative** (shown in the app after the test to a child who got ${it.id} wrong the first time):\n\n` + itemBlock({ ...it.alt, id: it.id + '.alt', objective: it.objective, level: it.level, type: it.alt.type || it.type }, true) : '';

/* النصوص الشرعية */
const QV = JSON.parse(readFileSync('quran/verses.json', 'utf8'));
const HD = JSON.parse(readFileSync('hadith/registry.json', 'utf8'));
const QE = JSON.parse(readFileSync('en/quran-rwwad.json', 'utf8'));
const HE = existsSync('en/hadith-en.json') ? JSON.parse(readFileSync('en/hadith-en.json', 'utf8')) : {};
const SURAH = { 2: 'Al-Baqarah', 3: 'Āl ʿImrān', 4: 'An-Nisāʾ', 5: 'Al-Māʾidah', 6: 'Al-Anʿām', 7: 'Al-Aʿrāf', 11: 'Hūd', 16: 'An-Naḥl', 17: 'Al-Isrāʾ', 24: 'An-Nūr', 30: 'Ar-Rūm', 49: 'Al-Ḥujurāt', 51: 'Adh-Dhāriyāt', 56: 'Al-Wāqiʿah', 67: 'Al-Mulk', 78: 'An-Nabaʾ', 80: 'ʿAbasa', 95: 'At-Tīn' };
const SURA = (k) => { const v = QV[k]; return v ? `[Sūrat ${SURAH[v.surah_no] || v.surah_no} ${v.surah_no}:${v.ayah}]` : `[${k}]`; };
const HL = (t, h) => h && t.includes(h) ? t.replace(h, `**${h}**`) : t;
const AYA = (it) => { const v = QV[it.quran_key]; const t = HL(it.text, it.highlight); const hz = /^۞\s*/.test(t) ? '۞ ' : ''; const body = t.replace(/^۞\s*/, ''); if (!v) return `${hz}﴿${body}﴾`; return `<span class="q" data-key="${it.quran_key}"${it.hl_words ? ` data-hl="${it.hl_words.join('-')}"` : ''}>${hz}﴿${body}﴾</span>`; };
const QSRC = `${QE._source.name}, ${QE._source.version} (QuranEnc.com)`;
const verseEN = (k) => { const v = QE[k]; return v && v.approved ? `\n\n> *Translation of the meanings (${QSRC}):* ${v.shown ?? v.en}${v.footnotes ? ` *(Translator's notes: ${v.footnotes})*` : ''}` : `\n\n> *[English translation of the meaning awaiting the project owner's approval]*`; };
const hadithEN = (k) => { const v = HE[k]; return v && v.status === 'approved' ? `\n\n> *In English:* ${v.en}${v.source ? ` *(${v.source})*` : ''}` : `\n\n> *[English translation awaiting the project owner's approval]*`; };
const HK = (k) => { const h = HD[k]; if (!h || k === '_meta') throw new Error('حديث غير موجود في السجل: ' + k); return h; };
const gradeEN = (h) => [tr(h.grade), h.grader ? tr(h.grader) : ''].filter(Boolean).join(', ');
const HQ = (h, k) => `<span class="hd" lang="ar" dir="rtl">${h.lead} ${h.narration ? h.text : '«' + h.text + '»'}</span> (${tr(h.source)}; ${gradeEN(h)})${k ? hadithEN(k) : ''}`;

const extras = (E) => {
  let x = '';
  if (L.organ_letter) x += `\n### A letter from my body — ${L.organ_letter.from}\n\n> ${E(L.organ_letter.text)}\n`;
  if (L.passport?.length) { x += `\n### My body passport\n\n| Item | Inputs | Calculation | Unit | Note |\n|---|---|---|---|---|\n`; for (const q of L.passport) x += `| ${E(q.label)} | ${(q.inputs || []).join(', ') || '—'} | ${E(q.formula)} | ${q.unit} | ${E(q.note || '')} |\n`; }
  if (L.find_the_error?.length) { x += `\n### Find the mistake\n\n| # | The deliberate mistake in the drawing | Correct version |\n|---|---|---|\n`; L.find_the_error.forEach((f, i) => x += `| ${i + 1} | ${f.error} | ${f.answer} |\n`); }
  if (L.true_size?.length) { x += `\n### Make it life-size\n`; for (const t of L.true_size) x += `- ${E(t.text)}\n`; }
  if (L.unit_review) { const u = L.unit_review; x += `\n### Unit review: how its lessons connect\n\n> ${E(u.text)}\n\n| Lesson | Its idea |\n|---|---|\n`; for (const l of u.links) x += `| ${l.lesson} | ${E(l.idea)} |\n`; x += `\n**A question that ties it together (not scored):** ${E(u.question.prompt)}\n${u.question.options.map((o, i) => `   ${ABC[i] ?? i + 1}. ${E(o)}`).join('\n')}\n> **Answer:** ${E(u.question.options[u.question.answer])} — ${E(u.question.why)}\n`; }
  if (L.life_application?.length) {
    x += `\n### In my life — wisdom and effect\n`;
    for (const a of L.life_application) x += `\n**The situation:** ${E(a.situation)}\n\n- **What happens in the body:** ${E(a.science)}\n- **What I do:** ${E(a.action)}\n${a.why ? `- **Why:** ${E(a.why)}\n` : ''}${(a.quran || []).map((k) => `- **The verse:** ${AYA({ quran_key: k, text: QV[k]?.text || '' })} ${SURA(k)}${verseEN(k).replace(/\n\n> /, ' — ')}\n`).join('')}${(a.hadith || []).map((k) => `- **The hadith:** ${HQ(HK(k), null)}${hadithEN(k).replace(/\n\n> /, ' — ')}\n`).join('')}- **The value:** ${E(a.value)}${a.reference ? ` *(${a.reference})*` : ''}\n`;
  }
  if (L.history?.length) { x += `\n### Scientists of our civilisation and the history of science\n\n| Who | Where from and when | Exactly what they did | What they didn't do | The lesson for this curriculum |\n|---|---|---|---|---|\n`; for (const h of L.history) x += `| ${h.who} | ${h.origin ? h.origin + '; ' : ''}${h.where_when} | ${h.did} | ${h.did_not} | ${h.method_lesson} |\n`; }
  if (L.faith) {
    x += `\n### The values and faith layer (purpose · value · reflection — not scientific proof)\n`;
    const FQ = (lbl, c, raw) => {
      if (raw.grade === 'قرآن') return `\n**${lbl}:** ${AYA(raw)} ${SURA(raw.quran_key)}${verseEN(raw.quran_key)}\n\n${E(c.reflection || '')}${raw.reviewed ? '' : ' *[awaiting approval by the Islamic studies reviewer]*'}\n`;
      const h = raw.hadith_key ? { ...HK(raw.hadith_key), text: raw.text } : { lead: 'قال رسول الله ﷺ:', text: raw.text, source: raw.reference, grade: raw.grade };
      const t = HL(raw.text, raw.highlight);
      return `\n**${lbl}:** <span class="hd" lang="ar" dir="rtl">${h.lead} ${h.narration ? t : '«' + t + '»'}</span> (${tr(h.source)}; ${gradeEN(h)}${c.level ? ', ' + c.level : ''})${raw.full_verified === false ? ' *[the text is being checked word for word against the source]*' : ''}${raw.hadith_key ? hadithEN(raw.hadith_key) : ''}\n\n${E(c.reflection || '')}${raw.reviewed ? '' : ' *[awaiting approval by the Islamic studies reviewer]*'}\n`;
    };
    const RAW = JSON.parse(readFileSync(`lessons/${id}.json`, 'utf8')).faith;
    for (const [lbl, pos] of [['Opening', 'opening'], ['Closing', 'closing']]) { const c = L.faith[pos]; if (!c) continue; x += FQ(lbl, c, RAW[pos]);
      if (c.concept) x += `\n- **The idea for the child:** ${E(c.concept)}\n`; if (c.body_effect) x += `- **What happens in the body:** ${E(c.body_effect)}\n`; if (c.avoid) x += `- **A misunderstanding to avoid:** ${E(c.avoid)}\n`;
      for (const k of c.hadith || []) x += `- **The hadith:** ${HQ(HK(k), k)}\n`; }
    if (L.faith.values?.length) x += `\n**Values:** ${L.faith.values.join('; ')}\n`;
  }
  return x;
};

// ============ Teacher's book ============
let T = `# ${L.id} — ${L.title.en || L.title.ar}\n*Knowledge that benefits*\n`;
T += `**Unit:** ${L.unit.id} ${L.unit.title} | **Content version:** ${L.version.content} | **Last science review:** ${L.version.science_reviewed_on} | **Lesson:** ${L.duration_min?.classroom ?? 45} minutes\n\n`;
T += `> **Driving question:** ${L.driving_question}\n\n`;
T += `## 1. Objectives\n\n| ID | Level | What the child shows | How we see it |\n|---|---|---|---|\n`;
for (const o of L.objectives) T += `| ${o.id.split('.').pop()} | ${lv(o.level)} | ${o.statement} | ${o.evidence} |\n`;
T += `\n## 2. Scope\n\n**Prerequisites:**\n`;
for (const p of L.scope.prerequisites) T += `- ${p.ref}${p.hard ? ' (required)' : ''} — ${p.why}\n`;
T += `\n**What this lesson opens up:** ${L.scope.opens.join('; ')}\n\n**Deferred knowledge (not taught here, and the child isn't asked about it):**\n\n| What | Why | Where to |\n|---|---|---|\n`;
for (const d of L.scope.deferred) T += `| ${d.what} | ${d.why} | ${d.to} |\n`;
T += `\n## 3. The science\n\n**The central fact:** ${L.science.central_fact}\n\n### Required facts\n\n| # | Level | Fact | Source |\n|---|---|---|---|\n`;
for (const f of L.science.facts) T += `| ${f.id} | ${lv(f.level)} | ${f.text} | ${src(f.source)} |\n`;
if (L.science.numbers?.length) { T += `\n### Numbers and measurements\n`; for (const n of L.science.numbers) T += `- ${n.text} ${src(n.source)}\n`; }
T += `\n### Background for the teacher (one level deeper)\n\n${L.science.teacher_background}\n\n### Allowed simplifications\n`;
for (const s of L.science.allowed_simplifications) T += `- ${s}\n`;
T += `\n### How do we know? (told to the pupils)\n`;
for (const h of L.science.how_we_know) T += `- ${h.text} ${src(h.source)}\n`;
if (L.science.what_changed?.length) { T += `\n### What people used to think, and what changed\n`; for (const w of L.science.what_changed) T += `- ${w}\n`; }
T += `\n### Limits of the model (what the lesson's drawing doesn't show)\n`;
for (const m of L.science.model_limits) T += `- ${m}\n`;
if (L.science.animal_comparison) T += `\n### Comparison with animals\n${L.science.animal_comparison.text} ${src(L.science.animal_comparison.source)}\n`;
if (L.science.open_questions?.length) { T += `\n### What nobody knows yet (real open questions)\n`; for (const q of L.science.open_questions) T += `- **${q.q}** — ${q.why_open}\n`; T += `\n> Say it to the child as it is: “nobody knows yet” is an honest, motivating sentence, not a gap in the teacher.\n`; }
T += `\n### The wonder minute (choose one to open or close the lesson)\n`;
for (const n of (L.science.numbers || []).slice(0, 3)) T += `- 🔢 ${n.text}\n`;
if (L.science.animal_comparison) T += `- 🐾 ${L.science.animal_comparison.text.split(/(?<=[.?!])\s/)[0]}\n`;
for (const q of L.science.open_questions || []) T += `- ❓ ${q.q}\n`;
T += `- 🧪 ${L.experiment.expected}\n`;
T += `\n## 4. Misconception alerts\n\n| ID | What the child will say | The teacher's reply | Diagnostic item |\n|---|---|---|---|\n`;
for (const m of L.misconceptions) T += `| ${m.ref} | “${m.child_says}” | ${m.teacher_response} | ${m.diagnostic_item} |\n`;
T += `\n## 5. The experiment: ${L.experiment.title}\n\n**Materials:** ${L.experiment.materials.join(', ')}\n\n**Steps:**\n`;
L.experiment.steps.forEach((s, i) => T += `${i + 1}. ${X(s)}\n`);
T += `\n**Safety (read before starting):**\n`; for (const s of L.experiment.safety) T += `- ⚠ ${X(s)}\n`;
T += `\n**What we expect:** ${L.experiment.expected}\n\n**The explanation (given after the experiment, not before):** ${X(L.experiment.explain)}\n\n**What the child records:** ${L.experiment.record}\n`;
if (L.experiment.alternatives?.length) { T += `\n**Alternatives:**\n`; for (const a of L.experiment.alternatives) T += `- ${a}\n`; }
T += `\n## 6. Teaching plan — two lessons (the default)\n\nThe lesson is taught over two lessons; it isn't crammed into one. What matters is the learning, not the template.\n\n| Lesson | Time | Content |\n|---|---|---|\n| First: the science | 45 min | The values opening (two minutes) and the driving question; the whole experiment with its safety rules; the explanation on the atlas; explaining the experiment after the explanation; practice, then the check |\n| Second: understanding and life | 30–45 min | The atlas notebook (drawing from memory); how we know and the scientists of our civilisation; the values layer with its explanation (the idea, the grade, the effect, the misunderstanding); “in my life” with its reason; a letter from my body; my body passport; delayed recall if it's due; the dedication when the unit is complete |\n\n**Appendix: the single lesson (45 min) if you must** — the second lesson is cut down to the notebook and the values layer in 10 minutes, and the rest is left for home:\n\n| Minutes | Activity |\n|---|---|\n`;
for (const p of L.teacher?.lesson_plan_45 || []) T += `| ${p.minutes} | ${p.activity} |\n`;
T += `\n## 7. The explanation script (what's said at the board / what the child hears in the app)\n\n`;
T += `**The opening (not scored):** ${X(L.flow.hook.text)}${L.flow.hook.options ? ' — ' + L.flow.hook.options.join(' / ') : ''}\n\n`;
for (const e of L.flow.explain) T += `**${e.id}** (level ${lv(e.level)}; on the atlas: ${e.atlas?.highlight?.join(', ') || '—'}${e.atlas?.animate ? ', animation: ' + e.atlas.animate : ''})\n${X(e.text)}\n\n`;
T += `**How do we know?** ${X(L.flow.how_we_know.text)}\n\n**The model-limits question:** ${X(L.flow.how_we_know.limit_question)}\n`;
T += `\n> Where the child's text differs for a boy and a girl, both are written here: “boy / girl”. The app speaks to each child in their own form automatically. [Name] = the child's name.\n`;
T += `\n## 8. Practice, then the check — with answer keys\n\n### Guided practice\n`;
for (const it of L.flow.practice) T += itemBlock(it, true);
T += `### Check with a new example\n`;
for (const it of L.flow.check) T += itemBlock(it, true);
T += `## 9. The atlas notebook\n\n- **Draw:** ${X(L.flow.notebook.draw)}\n- **Label:** ${L.flow.notebook.label.join(', ')}\n- **Write:** ${L.flow.notebook.write}\n`;
T += `## 9b. Enrichment\n` + extras(X) + `\n`;
T += `\n## 10. Assessment — answer keys and marking rubrics\n\n`;
for (const o of L.objectives) {
  T += `### Objective ${o.id.split('.').pop()} — ${o.statement}\n`;
  for (const it of byObj(L.assessment.items, o.id)) T += itemBlock(it, true) + altBlock(it);
}
T += `### Delayed recall — three returns (3, then 7, then 21 days after finishing the lesson)\n\nThese items come back at each return without opening the lesson, and in the app they're joined by whatever the child got wrong in the lesson test; then the child writes what they remember in their own words.\n\n`; for (const it of L.assessment.delayed_recall) T += itemBlock(it, true);
T += `### Transfer to a new context\n`; for (const it of L.assessment.transfer) T += itemBlock(it, true);
if (L.assessment.class_diagnostic?.length) { T += `### Class diagnostic before the lesson (no marks)\n`; for (const it of L.assessment.class_diagnostic) T += itemBlock(it, true); }
T += `### Marking rubrics\n\n| Rubric | 0 | 1 | 2 |\n|---|---|---|---|\n`;
for (const r of L.assessment.rubrics) T += `| ${r.for} | ${r.levels['0']} | ${r.levels['1']} | ${r.levels['2']} |\n`;
T += `\n## 11. Questions pupils are likely to ask\n\n`;
for (const q of L.teacher?.expected_questions || []) T += `**Q: ${q.q}**\nA: ${q.a}\n\n`;
if (L.teacher?.differentiation) T += `## 12. Differentiation\n\n- **Pupils who are struggling:** ${L.teacher.differentiation.struggling}\n- **Pupils who are ahead:** ${L.teacher.differentiation.advanced}\n- **Accessibility:** ${L.teacher.differentiation.accessibility}\n\n`;
if (L.teacher?.kit?.length) T += `**Add to the teacher's kit:** ${L.teacher.kit.join(', ')}\n\n`;
T += `## 13. Sources\n\n`;
for (const s of L.sources) T += `- **[${s.id}]** ${s.title} — ${s.publisher}. ${s.url} (accessed ${s.accessed}). *${s.used_for}*\n`;
writeFileSync(join(out, 'teacher.md'), both(T));

// ============ The atlas notebook — two versions: boy / girl ============
for (const g of ['m', 'f']) {
  const E = (t) => expand(String(t ?? ''), g, '________');
  G = E;
  let S = `# ${L.id} — ${L.title.en || L.title.ar}\n\n*Know yourself, and help others*\n\n**My name:** ________    **Today's question:** ${E(L.driving_question)}\n\n`;
  S += `## My experiment: ${L.experiment.title}\n\n`;
  L.experiment.steps.forEach((t, i) => S += `${i + 1}. ${E(t)}\n`);
  S += `\n**Safety rules:**\n`; for (const t of L.experiment.safety) S += `- ${E(t)}\n`;
  S += `\n| At rest | After moving | After resting |\n|---|---|---|\n| ______ | ______ | ______ |\n\nI noticed that: ______________________________________________\n\n`;
  S += `## Numbers that amaze me\n`; for (const n of L.science.numbers || []) S += `- ${E(n.text)}\n`;
  S += `\n## I draw from memory\n\n${E(L.flow.notebook.draw)}\n\n[ DRAWING SPACE ]\n\n\n\n\n**I label:** ${L.flow.notebook.label.join(' · ')}\n\n**I write:** ${E(L.flow.notebook.write)}\n\n`;
  S += `## How do we know?\n\n${E(L.flow.how_we_know.text)}\n\n**${E(L.flow.how_we_know.limit_question)}**\n\n______________________________________________\n\n`;
  S += `## I check my understanding\n\n`;
  for (const it of L.flow.check) S += itemBlock(it, false);
  S += `## The lesson test\n\n`;
  for (const o of L.objectives) for (const it of byObj(L.assessment.items, o.id)) S += itemBlock(it, false);
  S += `## Memory comes back: after 3 days, then 7, then 21\n\n`; for (const it of L.assessment.delayed_recall) S += itemBlock(it, false);
  S += `## I think further\n\n`; for (const it of L.assessment.transfer) S += itemBlock(it, false);
  S += extras(E).replace(/^### /gm, '## ');
  if (L.history?.length) {
    const yr = (t) => { const m = (t || '').match(/\d{3,4}/); return m ? +m[0] : 9999; };
    const RAWH = JSON.parse(readFileSync(`lessons/${id}.json`, 'utf8')).history || [];
    const rows = L.history.filter((h, i) => !(RAWH[i]?.who || '').includes('معاً')).sort((a, b) => yr(a.where_when) - yr(b.where_when));
    S += `## Timeline: how the knowledge reached us\n\n| When | Who | What they added |\n|---|---|---|\n`;
    for (const h of rows) S += `| ${h.where_when} | ${h.who} | ${h.did} |\n`;
    S += `| Today | Me | My experiment: ${L.experiment.title} — what I noticed: ______________________ |\n\n`;
  }
  if (L.science.open_questions?.length) {
    S += `## What nobody knows yet\n\n`;
    for (const q of L.science.open_questions) S += `**${E(q.q)}**\n\n${E(q.why_open)}\n\n`;
    S += `**My own question that the lesson didn't answer:** ______________________________________________\n\n*(Move it to the box of saved questions in the app, and we'll come back to it in its place.)*\n\n`;
  }
  S += `## Concept cards\n\n| English | العربية | 中文 | Pinyin | Meaning |\n|---|---|---|---|---|\n`;
  for (const c of L.concepts) S += `| ${c.term.en} | <span lang="ar" dir="rtl">${c.term.ar}</span> | ${c.term.zh} | ${c.term.pinyin} | ${c.card?.A || c.card?.B || ''} |\n`;
  S = expand(S, g, '________');
  writeFileSync(join(out, g === 'm' ? 'student-boy.md' : 'student-girl.md'), S);
}
if (MISS.size) { console.log(`${id}: نصوص من خارج الدرس بلا ترجمة: ${[...MISS].join(' | ')}`); process.exitCode = 2; }
else console.log(`build/en/${id}: teacher.md، student-boy.md، student-girl.md`);
