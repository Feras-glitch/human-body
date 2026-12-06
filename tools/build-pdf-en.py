# -*- coding: utf-8 -*-
"""الكتب الإنجليزية: كتاب المعلم ودفترا الأطلس لكل وحدة، من build/en/<درس>/*.md (tools/generate-en.mjs) ← HTML،
ثم node tools/html2pdf.js build/en/pdf ← PDF. مثل tools/build-pdf.py، لكن من اليسار إلى اليمين، والآية بخط المصحف نفسه
من اليمين، والحديث بمتنه العربي من اليمين.

الاستعمال: python3 tools/build-pdf-en.py [--out DIR] [U01 U02 …]
"""
import json, glob, os, sys, datetime, importlib.util

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
os.chdir(ROOT)
_spec = importlib.util.spec_from_file_location('bp', os.path.join(ROOT, 'tools', 'build-pdf.py'))
bp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(bp)

CSS = """
@font-face{font-family:'KFGQPC Hafs Smart';src:url('%(f)s/HafsSmart_08.ttf') format('truetype');font-display:block}
@page { size: A4; margin: 18mm 16mm; }
.q{font-family:'KFGQPC Hafs Smart';font-size:17pt;line-height:2;direction:rtl;unicode-bidi:bidi-override;font-weight:400;font-synthesis:none;display:block;text-align:right}
[lang=ar]{direction:rtl;unicode-bidi:isolate;font-family:'IBM Plex Sans Arabic',sans-serif}
.hd{display:block;text-align:right;font-size:13pt;line-height:1.9;margin:4pt 0}
body { font-family: 'IBM Plex Sans Arabic','Noto Sans SC',sans-serif; direction: ltr; font-size: 11.5pt; line-height: 1.6; color:#222; }
h1 { font-size: 22pt; color:#8a1c23; border-bottom: 2px solid #8a1c23; padding-bottom: 4px; page-break-before: always; }
h1:first-of-type { page-break-before: auto; }
h2 { font-size: 16pt; color:#1f5f5a; margin-top: 18pt; }
h3 { font-size: 13.5pt; margin-top: 12pt; }
table { border-collapse: collapse; width: 100%%; margin: 8pt 0; font-size: 10pt; page-break-inside: avoid; }
th, td { border: 1px solid #bbb; padding: 4pt 6pt; vertical-align: top; text-align: left; }
th { background: #f1e7d6; }
blockquote { border-left: 4px solid #1f5f5a; margin: 8pt 0; padding: 4pt 10pt; background: #f6f3ec; }
code { font-family: monospace; font-size: 10pt; }
.cover { text-align:center; padding-top: 30%%; page-break-after: always; }
.cover h1 { border:0; font-size: 30pt; page-break-before: auto; }
.cover .motto { color:#8a1c23; font-size: 16pt; }
.cover .meta { color:#666; font-size: 10.5pt; margin-top: 30pt; }
.draw { border: 1px dashed #999; height: 140mm; margin: 6pt 0; }
"""

UNIT_EN = {}


def unit_title(unit):
    """اسم الوحدة بالإنجليزية من بيانات الدرس المترجمة"""
    f = sorted(glob.glob(f'build/en/lessons/{unit}.L*.json'))[0]
    return json.load(open(f, encoding='utf-8'))['unit']['title']


def build(unit, kind, out, stamp):
    title = {'teacher': "Teacher's book", 'student-boy': 'Atlas notebook — boy', 'student-girl': 'Atlas notebook — girl'}[kind]
    cover = (f"<div class='cover'><h1>A Journey Inside My Body</h1><div class='motto'>The human body for children aged 8–12</div>"
             f"<div class='motto'>Knowledge that benefits · learn · understand · apply · share</div>"
             f"<h2>{unit} · {unit_title(unit)}</h2><h3>{title}</h3>"
             f"<div class='meta'>Draft for review · version {stamp['version']} · content fingerprint <span class='fp'>{stamp['hash']}</span> · {stamp['date']}<br>"
             "The Qur'an text is the Ḥafṣ reading in the ʿUthmānī script from the King Fahd Glorious Qur'an Printing Complex, in the page fonts of the "
             "Madinah Muṣḥaf, second edition (QPC V2; verse glyphs from the QUL library), and the Tanzil text (tanzil.net) for search · "
             "English meanings of verses and hadiths appear only once approved; religious texts await approval by the Islamic studies reviewer<br>"
             "The same fingerprint is shown in “About the app”: if they differ, the book and the app come from different versions.</div></div>")
    parts = []
    for d in sorted(glob.glob(f'build/en/{unit}.L*/')):
        f = os.path.join(d, kind + '.md')
        if os.path.exists(f):
            t = open(f, encoding='utf-8').read().replace('[ DRAWING SPACE ]', '<div class="draw"></div>')
            parts.append(bp.md2html(t))
    html = (f"<!doctype html><html lang='en' dir='ltr'><head><meta charset='utf-8'>"
            f"<link rel='stylesheet' href='{bp.fonts_url(out)}/app-fonts.css'><link rel='stylesheet' href='{bp.fonts_url(out)}/qcf2/qcf2.css'>"
            f"<style>{CSS % {'f': bp.fonts_url(out)}}</style></head>"
            f"<body data-content-hash='{stamp['hash']}'>{cover}{''.join(parts)}</body></html>")
    os.makedirs(out, exist_ok=True)
    hp = os.path.join(out, f'{unit}-{kind}.html')
    open(hp, 'w', encoding='utf-8').write(html)
    return hp


if __name__ == '__main__':
    args = sys.argv[1:]
    out = 'build/en/pdf'
    if '--out' in args:
        i = args.index('--out')
        out = args[i + 1]
        del args[i:i + 2]
    units = args or sorted({os.path.basename(f)[:3] for f in glob.glob('build/en/U*.L*')})
    stamp = {'hash': bp.content_hash(), 'version': bp.version(), 'date': datetime.date.today().isoformat()}
    built = [build(u, k, out, stamp) for u in units for k in ['teacher', 'student-boy', 'student-girl']]
    json.dump(built, open(os.path.join(out, '_list.json'), 'w'))
    print('\n'.join(built))
