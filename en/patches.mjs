// تعديلات الشيفرة الخاصة بالنسخة الإنجليزية (tools/build-en.mjs). تُطبَّق على نسخة dist/en-www قبل ترجمة النصوص،
// ولا تمسّ app/v2. كل تعديل يجب أن يطابق نصه في المصدر عدد المرات المذكور (1 إن لم يُذكر)، وإلا يفشل البناء:
// فإن تغيّرت الشيفرة العربية عُرف ذلك عند أول بناء ولم يمرّ التعديل صامتاً.
export const PATCHES = [
  /* النطق: القارئ الآلي بالإنجليزية، بلا قائمة النطق العربية المشكّلة */
  { why: 'القارئ الآلي بالإنجليزية', file: 'engine.js',
    find: "const v=localVoice('ar'); if(!v && voicesKnown()) return; const u=new SpeechSynthesisUtterance(pron(t)); u.lang='ar';",
    replace: "const v=localVoice('en'); if(!v && voicesKnown()) return; const u=new SpeechSynthesisUtterance(t); u.lang='en-US';" },
  /* لافتة «لا صوت للقراءة الآلية»: تُفحص الإنجليزية بدل العربية */
  { why: 'لافتة الصوت: الإنجليزية', file: 'engine.js',
    find: "if(window.AndroidApp){ if(AndroidApp.ttsReady()&&!AndroidApp.ttsArabic()) note(); return; }",
    replace: "if(window.AndroidApp){ return; }" },
  { why: 'لافتة الصوت: الإنجليزية', file: 'engine.js',
    find: "if(vs.length&&!localVoice('ar')) note();", replace: "if(vs.length&&!localVoice('en')) note();" },
  /* المصطلح: الإنجليزية أولاً ثم العربية ثم الصينية والبنين (قرار 6 ديسمبر) */
  { why: 'رأس بطاقة المصطلح بأربع لغات', file: 'lesson-runtime.js',
    find: '<span class="chip">${c.term.ar}</span> <bdi class="term-en" dir="ltr" lang="en">${c.term.en}</bdi><button type="button" class="say-en" data-term="${c.id}" aria-label="استمع إلى المصطلح بالإنجليزية: ${c.term.en}">🔊</button>${c.term.zh?` <small class="note" lang="zh">${c.term.zh}</small>`:\'\'}',
    replace: '<span class="chip">${c.term.en}</span><button type="button" class="say-en" data-term="${c.id}" aria-label="Listen: ${c.term.en}">🔊</button> <bdi class="term-ar" dir="rtl" lang="ar">${c.term.ar}</bdi>${c.term.zh?` <small class="note term-zh"><span lang="zh">${c.term.zh}</span> <i lang="zh-Latn">${c.term.pinyin||\'\'}</i></small>`:\'\'}' },
  /* المسرد: English ثم عربي ثم 中文 مع البنين */
  { why: 'المسرد بالترتيب الإنجليزي', file: 'lesson-runtime.js',
    find: '<button class="opt" style="margin:0;padding:10px 6px;text-align:center;font-family:var(--display);font-size:1.1rem" data-say="ar" data-k="${t.id}">${t.ar}</button><button class="opt" style="margin:0;padding:10px 6px;text-align:center" data-say="en" data-k="${t.id}" dir="ltr">${t.en}</button>',
    replace: '<button class="opt" style="margin:0;padding:10px 6px;text-align:center;font-weight:700;font-size:1.1rem" data-say="en" data-k="${t.id}" dir="ltr">${t.en}</button><button class="opt" style="margin:0;padding:10px 6px;text-align:center;font-family:var(--display);font-size:1.1rem" data-say="ar" data-k="${t.id}" dir="rtl" lang="ar">${t.ar}</button>' },
  /* الآية: تبقى بخط المصحف كما هي، وتحتها ترجمة معانيها (رواد) إن أقرّها صاحب المشروع — ولا تُقرأ آلياً */
  { why: 'معنى الآية تحت بطاقتها', file: 'lesson-runtime.js', count: 2,
    find: '<div class="ref">[سورة ${V.surah_ar}: الآية ${V.ayah}]</div></div>`',
    replace: '<div class="ref">[سورة ${V.surah_ar}: الآية ${V.ayah}]</div>${enVerse(k)}</div>`' },
  { why: 'معنى آية الافتتاح والختام', file: 'lesson-runtime.js',
    find: '<div class="ref">[سورة ${V.surah_ar}: الآية ${V.ayah}]</div>` : `<div class="lead">قال الله تعالى:</div><div class="txt">${esc(f.text)}</div><div class="ref">[${esc(f.reference)}]</div>`; }',
    replace: '<div class="ref">[سورة ${V.surah_ar}: الآية ${V.ayah}]</div>${enVerse(f.quran_key)}` : `<div class="lead">قال الله تعالى:</div><div class="txt">${esc(f.text)}</div><div class="ref">[${esc(f.reference)}]</div>${enVerse(f.quran_key)}`; }' },
  /* الحديث: متنه العربي كما هو، وتحته ترجمته (HadeethEnc أو ترجمة أقرّها صاحب المشروع)؛ والقارئ الآلي يقرأ الترجمة لا المتن العربي */
  { why: 'ترجمة الحديث تحت بطاقته', file: 'lesson-runtime.js',
    find: '<div class="ref">${hadithRef(h)}</div></div>`;',
    replace: '<div class="ref">${hadithRef(h)}</div>${enHadith(h.key)}</div>`;' },
  { why: 'ترجمة حديث الافتتاح والختام', file: 'lesson-runtime.js',
    find: '<div class="ref">${hadithRef(f)}</div>`; }',
    replace: '<div class="ref">${hadithRef(f)}</div>${enHadith(f.hadith_key)}`; }' },
  { why: 'نطق ترجمة الحديث لا متنه العربي', file: 'lesson-runtime.js',
    find: "const hadithSpeech = h => h.lead+' '+h.text+'.';",
    replace: "const hadithSpeech = h => enHadithText(h.key);" },
  { why: 'نطق ترجمة حديث الافتتاح والختام', file: 'lesson-runtime.js',
    find: "else speak([tx(f.lead||SAY.prophet_said), tx(QT(f)+'.'), tx(f.reflection), ...cardsSay]);",
    replace: "else speak([enHadithText(f.hadith_key), tx(f.reflection), ...cardsSay]);" },
  /* التعريف عند أول ذكر: يُبحث عن المصطلح الإنجليزي وصيغه (match المترجمة) في نص المشهد الإنجليزي، من أول الكلمة */
  { why: 'صيغ المصطلح بالإنجليزية', file: 'lesson-runtime.js',
    find: "const FORMS = LD.concepts.map(c=>({c, forms:[c.term.ar, ...(c.term.match||[])].map(_stem).filter(f=>f.length>=3)}));",
    replace: "const FORMS = LD.concepts.map(c=>({c, forms:[c.term.en, ...((typeof EN_MATCH!=='undefined'&&EN_MATCH[c.id])||[])].map(f=>String(f||'').toLowerCase().trim()).filter(f=>f.length>=3).map(f=>new RegExp('(^|[^a-z])'+f.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&'))) }));" },
  { why: 'نص المشهد بحروف صغيرة', file: 'lesson-runtime.js',
    find: ".join(' ')).join(' ')); const toShow=[];", replace: ".join(' ')).join(' ')).toLowerCase(); const toShow=[];" },
  { why: 'مطابقة المصطلح من أول الكلمة', file: 'lesson-runtime.js', count: 2,
    find: "forms.some(f=>text.includes(f))", replace: "forms.some(f=>f.test(text))" },
  /* آيات وأحاديث مكتوبة يدوياً في مشاهد الوحدة الأولى: معناها تحتها (ما أُقرّ وحده) */
  { why: 'معنى الإسراء 36 في مشهد U01.L01', file: 'scenes/U01.L01.js',
    find: "<div class=\"ref\">[سورة ${V?V.surah_ar:'الإسراء'}: الآية ${V?V.ayah:36}]</div>",
    replace: "<div class=\"ref\">[سورة ${V?V.surah_ar:'الإسراء'}: الآية ${V?V.ayah:36}]</div>${enVerse('17:36')}" },
  { why: 'معنى الحجرات 6 في مشهد U01.L02', file: 'scenes/U01.L02.js',
    find: '<div class="ref">[سورة الحجرات: الآية 6]</div>', replace: "<div class=\"ref\">[سورة الحجرات: الآية 6]</div>${enVerse('49:6')}" },
  { why: 'ترجمة حديث مسلم المقدمة 5 في مشهد U01.L02', file: 'scenes/U01.L02.js',
    find: '<div class="ref">مسلم، المقدمة 5 — حديث صحيح</div>', replace: "<div class=\"ref\">مسلم، المقدمة 5 — حديث صحيح</div>${enHadith('muslim:intro-5')}" },
  { why: 'نطق ترجمة الحديث لا متنه العربي', file: 'scenes/U01.L02.js',
    find: "speak('وعن أبي هريرة رضي الله عنه، عن النبي صلى الله عليه وسلم قال: كفى بالمرء كذباً أن يحدّث بكل ما سمع. رواه مسلم.')",
    replace: "speak(enHadithText('muslim:intro-5'))" },
  /* التواريخ بالإنجليزية: كل toLocale…('ar') و('ar-EG') في الصفحتين */
  { why: 'التواريخ بالإنجليزية', file: ['index.html', 'review.html'], re: /toLocale(Date|Time)?String\('ar(?:-EG)?'/g, replace: "toLocale$1String('en'" },
];
