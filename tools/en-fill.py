#!/usr/bin/env python3
# أداة المترجم: python3 tools/en-fill.py en/strings/<ورقة>.json <من> <إلى> < ترجمات.json — تملأ القيم بالترتيب، وتتحقق من العدد.
# fill.py <file> <start> <end_inclusive> : JSON array from stdin must have exactly end-start+1 items.
# An item may be {"f": {"arabic fragment": "english", ...}} : the key itself with those fragments replaced (for long HTML/SVG templates).
import json,sys,re
p=sys.argv[1]; st=int(sys.argv[2]); en=int(sys.argv[3]); raw=sys.stdin.read(); open('build/en-fill-last.json','w').write(raw); tr=json.loads(raw)  # نسخة من الدفعة الأخيرة لإعادة استعمالها إن فشل العدّ
if len(tr)!=en-st+1: sys.exit(f'COUNT MISMATCH: got {len(tr)} expected {en-st+1}')
# عنصر null يُترك كما هو. وعنصر مقاطع فيه خطأ يُترك فارغاً ويُذكر، وتُملأ البقية (فلا يُعاد إرسال الدفعة كلها).
d=json.load(open(p)); ks=list(d); bad=[]
for i,t in enumerate(tr):
    k=ks[st+i]
    if t is None: continue
    if isinstance(t,dict):
        s=k; err=None
        for a,b in sorted(t['f'].items(), key=lambda x:-len(x[0])):
            if a not in s: err=f'FRAGMENT NOT FOUND: {a}'; break
            s=s.replace(a,b)
        left=re.findall(r'[؀-ۿ][^<>"]*', s)
        if not err and left: err=f'ARABIC LEFT: {left}'
        if err: bad.append(f'{st+i}: {err}'); continue
        t=s
    d[k]=t
json.dump(d,open(p,'w'),ensure_ascii=False,indent=1); open(p,'a').write('\n')
for b in bad: print('SKIPPED', b)
print('filled',st,'->',en,'remaining',sum(1 for v in d.values() if not v))
