#!/usr/bin/env python3
"""يحذف من ورقة ترجمة ما تُرجم في ورقة أخرى (فلا يُترجم النص مرتين): python3 tools/en-dedupe.py en/strings/U01.L02.json"""
import json, sys, glob
p = sys.argv[1]; d = json.load(open(p))
done = {}
for f in glob.glob('en/strings/*.json'):
    if f == p: continue
    for k, v in json.load(open(f)).items():
        if v: done[k] = v
out = {k: v for k, v in d.items() if v or k not in done}
json.dump(out, open(p, 'w'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print(p, 'حُذف', len(d) - len(out), 'مكرراً؛ بقي', len(out), 'منها بلا ترجمة', sum(1 for v in out.values() if not v))
