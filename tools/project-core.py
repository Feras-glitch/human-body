# -*- coding: utf-8 -*-
"""لبّ كتاب المعلم لكل درس، لمشروع Claude «العلوم - جسم الإنسان» (قرار صاحب المشروع 8 ديسمبر 2026):
مساحة المشروع لا تتسع للكتب كاملة، فيُرفع منها ما يحتاجه الحوار لفهم الدرس، والكامل في المستودع وPDF.

يبقى: رأس الكتاب، والأهداف، والنطاق، والمادة العلمية، والتصورات الخاطئة، والتجربة، وخطة التدريس، ونص الشرح،
ودفتر الأطلس، ومن الإثراء «في حياتي» و«علماء حضارتنا» و«الطبقة القيمية والإيمانية»، والأسئلة المتوقعة، والتنويع.
يُحذف: التدريب والتحقق بمفاتيحه (8)، وبقية الإثراء (الرسالة، الجواز، ابحث عن الخطأ، اصنعه بحجمه)، والتقييم (10)، والمصادر (13).

الاستعمال: python3 tools/project-core.py [U01.L01 …]  ← dist/project-core/<درس>-كتاب-المعلم.md
(بعد: for f in lessons/*.json; do node tools/generate.mjs $f; done)"""
import glob, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
os.chdir(ROOT)
OUT = 'dist/project-core'
os.makedirs(OUT, exist_ok=True)
DROP = re.compile(r'## (8\.|10\.|13\.)')
KEEP_9B = ('### في حياتي', '### علماء حضارتنا', '### الطبقة القيمية')

ids = sys.argv[1:] or sorted(os.path.basename(os.path.dirname(f)) for f in glob.glob('build/U*.L*/teacher.md'))
total = 0
for id_ in ids:
    t = open(f'build/{id_}/teacher.md', encoding='utf-8').read()
    out = []
    for sec in re.split(r'(?m)^(?=## )', t):
        if DROP.match(sec):
            continue
        if sec.startswith('## 9ب.'):
            subs = re.split(r'(?m)^(?=### )', sec)
            sec = subs[0] + ''.join(s for s in subs[1:] if s.startswith(KEEP_9B))
        out.append(sec)
    body = ''.join(out)
    note = (f'> **لبّ كتاب المعلم** لمشروع Claude. الكتاب الكامل (بالتدريب والتقييم ومفاتيح الإجابة والمصادر) في المستودع: '
            f'`build/{id_}/teacher.md`، وفي PDF الوحدة. المصدر: `lessons/{id_}.json`.\n\n')
    i = body.find('\n\n') + 2  # بعد العنوان
    body = body[:i] + note + body[i:]
    open(f'{OUT}/{id_}-كتاب-المعلم.md', 'w', encoding='utf-8').write(body)
    total += len(body)
print(f'{OUT}: {len(ids)} درساً، {total} حرفاً')
