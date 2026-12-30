"""Pauses between the items of a list, by the length of the item and of the sentence: readers and the plan of our voice.  python3 lists.py <pick.json> <readers.pkl> <plan.json> [plan of our own texts]"""
import sys,json,numpy as np; from ft import load
K=json.load(open(sys.argv[1])); R={x['id']:x for x in load(sys.argv[2])}; O=json.load(open(sys.argv[3]))
def places(end): # commas between short items: item before or after of 1 or 2 words
    c=[n for n,e in enumerate(end[:-1]) if e==',']; o=[]
    for a,b in zip(c,c[1:]+[None]):
        i=c.index(a); before=a-(c[i-1] if i else a-9); after=(b-a) if b is not None else 9
        if len(c)>1: o.append((a,min(before,after)))
    return o
cells={}
for i,x in R.items():
    if K[i][0]!='list': continue
    n=len(x['text'])
    for a,m in places(x['end']):
        z='1 word' if m==1 else '2 words' if m==2 else 'longer'; s='short sentence' if n<=14 else 'long'
        d=cells.setdefault((z,s),{}); d.setdefault('readers',[]).append(x['quiet'][a])
        for f in O:
            v=O[f][i]; 
            if len(v)==1: d.setdefault(f,[]).append(v[0]['pauses'][a])
for c,d in sorted(cells.items()): print(c, {f:f'n {len(p)} pause {100*np.mean(np.array(p)>=.1):.0f} %'+(f' {np.median([q for q in p if q>=.1]):.2f} s' if max(p)>=.1 else '') for f,p in d.items()})
