#!/usr/bin/env python3
# صفحات الوحدات تعرض نصوص الدروس بصيغة المذكر محلولة (بلا علامات {…|…}).
# هذه الأداة تبحث عن كل نص ناقص في Uxx.unit.html له مقابل مترجم في أوراق الدروس بعد حلّ العلامات،
# وتضيف ترجمته إلى en/strings/units.json. وتطبع ما لم تجد له مقابلاً.
import json,glob,re
m=json.load(open('build/en-missing.json'))['missing']
res=lambda s: re.sub(r'\{([^{}|]*)\|[^{}]*\}', r'\1', s)
src={}
for f in glob.glob('en/strings/U*.json'):
    for k,v in json.load(open(f)).items():
        if v and v not in ('=','∅'): src.setdefault(res(k),v)
p='en/strings/units.json'; d=json.load(open(p)); n=0; left=[]
for f,l in m.items():
    if not re.match(r'U\d\d\.unit\.html$',f): continue
    for s in l:
        if s in src: d[s]=src[s]; n+=1
        else: left.append((f,s))
json.dump(d,open(p,'w'),ensure_ascii=False,indent=1); open(p,'a').write('\n')
print('added',n)
for f,s in left: print('LEFT',f,s[:90])
