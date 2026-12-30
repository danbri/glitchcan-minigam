"""Rows H and K: the step of the height from one sentence to the next, and the pause between them.  python3 between.py <plan.json of our texts p1 to p4> <lines.jsonl ...>"""
import sys, json, warnings, numpy as np; from ft import load; warnings.simplefilter('ignore')
X=[x for f in sys.argv[2:] for x in load(f) if '-' not in x['reader']]; S={}; gap={}; gapall=[]
for x in X:
    cut=[-1]+[n for n,e in enumerate(x['end'][:-1]) if e and e in '.?!']+[len(x['text'])-1]; ch='_'.join(x['id'].split('_')[:3]); v=x['v']; o=[]
    for a,b in zip(cut,cut[1:]):
        k=(v[:,0]>a)&(v[:,0]<=b); o.append((np.nanmean(v[k,2]) if np.isfinite(v[k,2]).sum()>=3 else np.nan,b-a))
    for c in cut[1:-1]: gap.setdefault(x['reader'],[]).append(x['quiet'][c])
    S.setdefault((x['reader'],ch),{})[int(x['id'].split('_')[3])]=o
D={}
for (r,ch),d in S.items():
    for n,o in d.items():
        q=o+([d[n+1][0]] if n+1 in d else [])
        for a,b in zip(q,q[1:]): D.setdefault(r,[]).append(abs(a[0]-b[0]))
A=[[np.nanmedian(v),np.nanquantile(v,.9),len(v)] for v in D.values() if np.isfinite(v).sum()>=8]; q=lambda a: np.quantile(np.array(a),[.05,.25,.5,.75,.95]).round(2)
print(len(A),'readers with 8 or more pairs,',sum(a[2] for a in A),'pairs'); print('step of the height to the next sentence, middle ',q([a[0] for a in A])); print('                                         90 %    ',q([a[1] for a in A]))
O=json.load(open(sys.argv[1]))
for f in O:
    d=[]
    for i,v in O[f].items():
        if len(v)<2: continue
        m=[np.mean([np.mean(y) for y in s['y']]) for s in v]; d+=list(np.abs(np.diff(m)))
    print(f,'middle %.2f, 90 %% %.2f, highest %.2f, %d pairs'%(np.median(d),np.quantile(d,.9),max(d),len(d)))
g=np.concatenate(list(gap.values())); print('pause between two sentences in one utterance, s: 5 25 50 75 95 %',q(g),len(g),'; middle of each reader',q([np.median(v) for v in gap.values() if len(v)>=3]))
