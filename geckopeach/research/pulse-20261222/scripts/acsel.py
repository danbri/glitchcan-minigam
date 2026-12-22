# acoustic reference sentences: from the USED prompts only (never the test set); all prompts with /t th d/ before /r l/ first
import json,subprocess,re,sys
import pyarrow.parquet as pq
P='/home/user/wt-pulse/geckopeach'
U=json.load(open('unused.json')); used=set(U['used'])
import glob
ids={}
import os
def tab(f): return {r['file'][:-4].split('-')[-1]:r['text'] for r in pq.read_table(f,columns=['file','text']).to_pylist()}
T=[tab(f) for f in ['../hist/arctic-slt.parquet','pq/clb.parquet','pq/lnh.parquet','pq/ljm.parquet','../hist/arctic-bdl.parquet','pq/rms.parquet','pq/aew.parquet']]
print([len(t) for t in T])
ok=[i for i in sorted(T[0]) if i in used and all(t.get(i)==T[0][i] for t in T)]
print(len(ok),'used prompts in all seven')
json.dump([T[0][i] for i in ok],open('t.json','w'))
ph=json.loads(subprocess.run(['node',P+'/research/men-20261222/scripts/engine.mjs','phones','t.json'],capture_output=True,text=True,check=True).stdout)
C={};sel=[]
for i,p in zip(ok,ph):
    w=[w for q in p for w in q['words']]
    if not all(x['source']=='lexicon' for x in w): continue
    n=0
    for x in w:
        for a,b in zip(x['phones'],x['phones'][1:]):
            if a in('T','TH','D') and b in('R','L'): C[a+b]=C.get(a+b,0)+1;n+=1
    if n: sel.append(i)
print(C,len(sel)); json.dump([{'id':i,'text':T[0][i]} for i in sel],open('ac.json','w'))
