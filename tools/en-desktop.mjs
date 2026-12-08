#!/usr/bin/env node
// غلاف ويندوز للنسخة الإنجليزية «Journey Inside My Body» (تطبيق مستقل ثالث): يأخذ ملفات packaging/desktop
// ويكتب نسخها الإنجليزية في مجلد آخر، باستبدالات حرفية. كل استبدال يجب أن يقع، وإلا توقف البناء
// (تغيّر الأصل فيُحدَّث الجدول هنا)، ولا يبقى في الناتج حرف عربي خارج التعليقات.
//   node tools/en-desktop.mjs OUT_DIR
// الهوية منفصلة عن التطبيق العربي: HumanBodyEN.exe، ومجلد البيانات %APPDATA%\HumanBodyCurriculumEN،
// وAppUserModelId com.feras.humanbody.en، ومجلد التثبيت HumanBodyEN، ومفتاح الإزالة HumanBodyCurriculumEN؛
// فيُثبَّت التطبيقان معاً ولا يمسّ أحدهما تقدّم الآخر.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = process.argv[2];
if (!out) { console.error('الاستعمال: node tools/en-desktop.mjs OUT_DIR'); process.exit(2); }
mkdirSync(out, { recursive: true });
const SRC = 'packaging/desktop';
const AR = /[؀-ۿ]/;
let bad = 0;

function port(file, pairs, comment) {
  let s = readFileSync(`${SRC}/${file}`, 'utf8');
  for (const [a, b] of pairs) {
    if (!s.includes(a)) { console.error(`✗ ${file}: لم أجد «${a.slice(0, 70)}»`); bad++; continue; }
    s = s.split(a).join(b);
  }
  s.split('\n').forEach((line, i) => {
    const code = line.replace(comment, '');
    if (AR.test(code)) { console.error(`✗ ${file}:${i + 1} بقي نص عربي: ${code.trim().slice(0, 90)}`); bad++; }
  });
  writeFileSync(`${out}/${file}`, s);
}

const APP = 'Journey Inside My Body';

port('main.js', [
  ["app.setName('HumanBodyCurriculum');", "app.setName('HumanBodyCurriculumEN');"],
  ["app.setAppUserModelId('com.feras.humanbody');", "app.setAppUserModelId('com.feras.humanbody.en');"],
  ["dev: 'نسخة تطوير'", "dev: 'Development build'"],
  ["draft: 'مسودة غير معتمدة — محتوى لم يعتمده المراجعان العلمي والشرعي بعد؛ للتجربة لا للنشر'", "draft: 'Unapproved draft — content not yet approved by the science and Islamic studies reviewers; for trying out, not for publishing'"],
  ["release: 'إصدار معتمد'", "release: 'Approved release'"],
  ["title: 'رحلة داخل جسمي', icon: ICON", `title: '${APP}', icon: ICON`],
  ["label: 'التطبيق'", "label: 'App'"],
  ["label: 'الصفحة الرئيسية'", "label: 'Home'"],
  ["label: 'رجوع'", "label: 'Back'"],
  ["label: 'تقدّم'", "label: 'Forward'"],
  ["label: 'شاشة ولي الأمر والمعلم'", "label: 'Parent and teacher screen'"],
  ["label: 'خروج'", "label: 'Quit'"],
  ["label: 'العرض'", "label: 'View'"],
  ["label: 'ملء الشاشة'", "label: 'Full screen'"],
  ["label: 'تكبير'", "label: 'Zoom in'"],
  ["label: 'تصغير'", "label: 'Zoom out'"],
  ["label: 'الحجم الأصلي'", "label: 'Actual size'"],
  ["label: 'إعادة تحميل الصفحة'", "label: 'Reload page'"],
  ["label: 'مساعدة'", "label: 'Help'"],
  ["label: 'عن التطبيق'", "label: 'About the app'"],
  ["title: 'رحلة داخل جسمي', buttons: ['حسناً']", `title: '${APP}', buttons: ['OK']`],
  ["message: '«رحلة داخل جسمي»: جسم الإنسان للأطفال 8–12' + (bi.kind === 'draft' ? ' — مسودة غير معتمدة' : '')",
    `message: '${APP}: the human body for children aged 8–12' + (bi.kind === 'draft' ? ' — unapproved draft' : '')`],
  ["'نوع البناء غير معروف'", "'Unknown build type'"],
  ["\\nالإصدار ${app.getVersion()} · بصمة المحتوى ", "\\nVersion ${app.getVersion()} · content fingerprint "],
  ['`البصمة نفسها على غلاف كتاب المعلم: إن اختلفت فالكتاب والتطبيق من نسختين مختلفتين.\\n\\nيعمل بلا إنترنت. يُحفظ التقدّم على هذا الجهاز.\\n`',
    "`The same fingerprint is on the cover of the teacher's book: if they differ, the book and the app come from different versions.\\n\\nWorks without the internet. Progress is saved on this computer.\\n`"],
  ['`المصادر والرخص: «مساعدة» ← «المصادر والرخص».\\n\\nالنطق الآلي يحتاج صوتاً عربياً في ويندوز:\\nالإعدادات ← الوقت واللغة ← الكلام ← إضافة أصوات ← العربية.`',
    '`Sources and licences: Help → Sources and licences.\\n\\nRead-aloud uses an English voice in Windows:\\nSettings → Time & language → Speech → Add voices → English.`'],
  ["label: 'المصادر والرخص'", "label: 'Sources and licences'"],
  ["error: 'غير مسموح.'", "error: 'Not allowed.'"],
  ["'تعذّر تثبيت الحزمة.'", "'The pack could not be installed.'"],
  ["title: 'حفظ نسخة من النتائج'", "title: 'Save a copy of the results'"],
], /\/\/.*$|\/\*.*?\*\//g);

port('update.js', [
  ["'الملف ليس حزمة تحديث (ليس zip سليماً).'", "'This file is not an update pack (not a valid zip).'"],
  ["'الحزمة فيها ملفات أكثر من المسموح.'", "'The pack has more files than allowed.'"],
  ["'طريقة ضغط غير مدعومة.'", "'Unsupported compression method.'"],
  ["'الحزمة أكبر من المسموح.'", "'The pack is larger than allowed.'"],
  ["'الملف ليس حزمة تحديث موقّعة.'", "'This file is not a signed update pack.'"],
  ["'التوقيع غير صحيح: الحزمة ليست من المطوّر، أو عُدّل فيها شيء.'", "'The signature is not valid: the pack is not from the developer, or something in it was changed.'"],
  ["'نوع الحزمة غير معروف.'", "'Unknown pack type.'"],
  ['`الحزمة مبنية على نسخة أخرى من التطبيق (${info.base})، وهذه النسخة ${shipped}. اطلب حزمة لهذه النسخة.`',
    '`The pack was built for another version of the app (${info.base}); this version is ${shipped}. Ask for a pack for this version.`'],
  ["'مسار غير مسموح في الحزمة: '", "'Path not allowed in the pack: '"],
  ["'ملف في الحزمة لا يطابق بصمته: '", "'A file in the pack does not match its fingerprint: '"],
], /\/\/.*$|\/\*.*?\*\//g);

const pkg = JSON.parse(readFileSync(`${SRC}/package.json`, 'utf8'));
pkg.name = 'human-body-curriculum-en';
pkg.productName = APP;
pkg.description = 'Journey Inside My Body: the human body for children aged 8–12 — works offline (English edition)';
writeFileSync(`${out}/package.json`, JSON.stringify(pkg, null, 2) + '\n');

port('installer.nsi', [
  ['!error "SRC غير محدد"', '!error "SRC is not set"'],
  ['!error "LIST غير محدد (قائمة الملفات من build-windows.sh)"', '!error "LIST is not set (the file list from build-en-windows.sh)"'],
  ['!define LABEL " (مسودة غير معتمدة)"', '!define LABEL " (unapproved draft)"'],
  ['!define APPNAME "رحلة داخل جسمي"', `!define APPNAME "${APP}"`],
  ['!define OLDNAME "جسم الإنسان"', '!define OLDNAME "Human Body EN legacy"'],
  ['!define EXENAME "HumanBody.exe"', '!define EXENAME "HumanBodyEN.exe"'],
  ['Uninstall\\HumanBodyCurriculum"', 'Uninstall\\HumanBodyCurriculumEN"'],
  ['InstallDir "$LOCALAPPDATA\\Programs\\HumanBody"', 'InstallDir "$LOCALAPPDATA\\Programs\\HumanBodyEN"'],
  ['"Software\\HumanBodyCurriculum"', '"Software\\HumanBodyCurriculumEN"'],
  ['BrandingText "${APPNAME}: جسم الإنسان للأطفال ${VERSION}${LABEL}"', 'BrandingText "${APPNAME}: the human body for children ${VERSION}${LABEL}"'],
  ['"ProductName" "Human Body Curriculum"', '"ProductName" "Human Body Curriculum (English)"'],
  ['"FileDescription" "Human Body Curriculum Setup"', '"FileDescription" "Human Body Curriculum (English) Setup"'],
  ['!define MUI_FINISHPAGE_RUN_TEXT "شغّل «${APPNAME}» الآن"', '!define MUI_FINISHPAGE_RUN_TEXT "Run ${APPNAME} now"'],
  ['!insertmacro MUI_LANGUAGE "Arabic"', '!insertmacro MUI_LANGUAGE "English"'],
  ['"«${APPNAME}» مفتوح الآن.$\\r$\\nأغلقه أولاً بعد أن ينهي الطفل ما يفعله (ما لم يُحفظ من تسجيل أو رسم يضيع)، ثم اختر «إعادة المحاولة»."',
    '"${APPNAME} is open now.$\\r$\\nClose it first, once the child has finished what they are doing (an unsaved recording or drawing would be lost), then choose Retry."'],
  ['\\إزالة ${OLDNAME}.lnk"', '\\Uninstall ${OLDNAME}.lnk"'],
  ['\\إزالة ${APPNAME}.lnk"', '\\Uninstall ${APPNAME}.lnk"'],
  ['"$APPDATA\\HumanBodyCurriculum\\*.*"', '"$APPDATA\\HumanBodyCurriculumEN\\*.*"'],
  ['"$APPDATA\\HumanBodyCurriculum"', '"$APPDATA\\HumanBodyCurriculumEN"'],
  ['"هل تحذف أيضاً تقدّم الأطفال وتسجيلاتهم ورسومهم من هذا الجهاز؟$\\r$\\n$\\r$\\n«لا»: تبقى، وتعود كما هي إن ثبّتّ التطبيق من جديد.$\\r$\\n«نعم»: تُحذف نهائياً، ولا تُسترجع إلا من نسخة احتياطية."',
    '"Also delete the children\'s progress, recordings and drawings from this computer?$\\r$\\n$\\r$\\nNo: they stay, and come back as they were if you install the app again.$\\r$\\nYes: they are deleted for good, and can only be restored from a backup."'],
], /;.*$/g);

if (bad) { console.error(`en-desktop: ${bad} مشكلة`); process.exit(1); }
console.log(`en-desktop: كُتبت main.js وupdate.js وpackage.json وinstaller.nsi في ${out}`);
