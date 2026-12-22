import json,re,subprocess,sys,os
B='/tmp/claude-0/s/771556418488/scratchpad/advcheck/'
n=lambda s:' '.join(re.sub(r"[^a-z ]"," ",s.lower().replace("'","")).split())
S={n(t) for t in json.load(open(B+'conf.json'))}
sys.path.insert(0,B+'wip/geckopeach/research/voices-20261222/scripts')
import common as c
for k,v in c.SETS.items(): print(k,len(v),'overlap with confirm',len(S&{n(t) for t in v}))
d,l,ch=[{n(t) for t in c.SETS[k]} for k in ('design','line','check')]
print('design&line',len(d&l),'design&check',len(d&ch),'line&check',len(l&ch))
# man step sentence sets
hits={}
for root,_,fs in os.walk(B+'new/geckopeach'):
    if 'voices-20261222' in root: continue
    for f in fs:
        if f.endswith(('.json','.py','.mjs','.js','.txt','.md','.jsonl','.tsv')):
            try: t=n(open(os.path.join(root,f),errors='ignore').read())
            except Exception: continue
            h=sum(s in t for s in S)
            if h: hits[os.path.join(root,f)[len(B):]]=h
print('files with confirm sentences:',hits)
