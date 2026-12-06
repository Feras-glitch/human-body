#!/usr/bin/env python3
# أداة المترجم: python3 tools/en-fill.py en/strings/<ورقة>.json <من> <إلى> < ترجمات.json — تملأ القيم بالترتيب، وتتحقق من العدد.
# fill.py <file> <start> <end_inclusive> : JSON array from stdin must have exactly end-start+1 items.
# An item may be {"f": {"arabic fragment": "english", ...}} : the key itself with those fragments replaced (for long HTML/SVG templates).
import json,sys,re
p=sys.argv[1]; st=int(sys.argv[2]); en=int(sys.argv[3]); tr=json.load(sys.stdin)
if len(tr)!=en-st+1: sys.exit(f'COUNT MISMATCH: got {len(tr)} expected {en-st+1}')
d=json.load(open(p)); ks=list(d)
for i,t in enumerate(tr):
    k=ks[st+i]
    if isinstance(t,dict):
        s=k
        for a,b in sorted(t['f'].items(), key=lambda x:-len(x[0])):
            if a not in s: sys.exit(f'FRAGMENT NOT FOUND at {st+i}: {a}')
            s=s.replace(a,b)
        left=re.findall(r'[؀-ۿ][^<>"]*', s)
        if left: sys.exit(f'ARABIC LEFT at {st+i}: {left[:3]}')
        t=s
    d[k]=t
json.dump(d,open(p,'w'),ensure_ascii=False,indent=1); open(p,'a').write('\n')
print('filled',st,'->',en,'remaining',sum(1 for v in d.values() if not v))
