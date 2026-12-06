# -*- coding: utf-8 -*-
"""شيفرة أندرويد للنسخة الإنجليزية: ينسخ packaging/android/src إلى مجلد آخر ويترجم رسائلها الظاهرة (إشعارات ورسائل حزمة التحديث)
باستبدالات حرفية؛ كل استبدال يجب أن يقع، ولا يبقى نص عربي بين علامتي تنصيص. الشيفرة نفسها لا تتغير.
الاستعمال: python3 tools/en-android-src.py OUT_DIR"""
import os, re, shutil, sys

SRC = 'packaging/android/src'
OUT = sys.argv[1]
shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC, OUT)
P = 'com/feras/humanbody/'
PAIRS = {
    'MainActivity.java': [
        ('"تعذر فتح منتقي الملفات"', '"Could not open the file picker"'),
        ('"حُفظ الملف"', '"File saved"'),
        ('"لم يُحفظ الملف"', '"File not saved"'),
        ('"التسجيل يحتاج إذن الميكروفون من إعدادات التطبيق"', '"Recording needs microphone permission in the app settings"'),
        ('\\"تعذّر تثبيت الحزمة.\\"', '\\"The pack could not be installed.\\"'),
        ('"جسم الإنسان"', '"Journey Inside My Body"'),
        ('"تعذّر حفظ الملف"', '"Could not save the file"'),
        ('"تعذّر فتح نافذة الحفظ"', '"Could not open the save window"'),
    ],
    'UpdatePack.java': [
        ('"الحزمة فيها ملفات أكثر من المسموح."', '"The pack has more files than allowed."'),
        ('"الحزمة أكبر من المسموح."', '"The pack is larger than allowed."'),
        ('"الملف ليس حزمة تحديث (ليس zip سليماً)."', '"This file is not an update pack (not a valid zip)."'),
        ('"الملف ليس حزمة تحديث موقّعة."', '"This file is not a signed update pack."'),
        ('"التوقيع غير صحيح: الحزمة ليست من المطوّر، أو عُدّل فيها شيء."', '"The signature is not valid: the pack is not from the developer, or something in it was changed."'),
        ('"نوع الحزمة غير معروف."', '"Unknown pack type."'),
        ('"الحزمة مبنية على نسخة أخرى من التطبيق (" + info.base + ")، وهذه النسخة " + shipped + ". اطلب حزمة لهذه النسخة."',
         '"The pack was built for another version of the app (" + info.base + "); this version is " + shipped + ". Ask for a pack for this version."'),
        ('"مسار غير مسموح في الحزمة: "', '"Path not allowed in the pack: "'),
        ('"ملف في الحزمة لا يطابق بصمته: "', '"A file in the pack does not match its fingerprint: "'),
        ('"تعذّر تثبيت الحزمة (مساحة الجهاز؟)."', '"The pack could not be installed (device storage?)."'),
    ],
}
bad = 0
for name, pairs in PAIRS.items():
    f = os.path.join(OUT, P, name)
    s = open(f, encoding='utf-8').read()
    for a, b in pairs:
        if a not in s:
            print(f'✗ {name}: لم أجد {a[:60]}', file=sys.stderr); bad += 1
        s = s.replace(a, b)
    open(f, 'w', encoding='utf-8').write(s)
for d, _, fs in os.walk(OUT):
    for name in fs:
        for i, line in enumerate(open(os.path.join(d, name), encoding='utf-8'), 1):
            code = re.sub(r'//.*$|/\*.*?\*/', '', line)
            for lit in re.findall(r'"(?:[^"\\]|\\.)*"', code):
                if re.search('[؀-ۿ]', lit):
                    print(f'✗ {name}:{i} بقي نص عربي: {lit[:70]}', file=sys.stderr); bad += 1
if bad:
    sys.exit(1)
print('en-android-src:', OUT)
