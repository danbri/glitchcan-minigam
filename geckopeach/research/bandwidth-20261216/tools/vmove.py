# vmove.py REF ENG: per stressed vowel, median F1/F2 path (9 points, 10-90%) relative to mid, ref vs engine; durations
import json, sys, os, collections, numpy as np
def key(d):
    c=collections.Counter(); out={}
    for r in json.load(open(os.path.join(d,'vow.json'))):
        out[(r['id'],c[r['id']])]=r; c[r['id']]+=1
    return out
A,B=key(sys.argv[1]),key(sys.argv[2])
ks=[k for k in A if k in B and A[k]['p']==B[k]['p'] and A[k]['stress'] in (1,2) and not A[k]['func']]
by=collections.defaultdict(list)
for k in ks:
    a=np.array(A[k]['tr'],float); b=np.array(B[k]['tr'],float)
    if (a[:,:2]==0).any() or (b[:,:2]==0).any(): continue
    by[A[k]['p']].append((a,b,A[k]['dur'],B[k]['dur']))
print('vow  n  dur ref/eng ms | F2 path ref (10,30,50,70,90 - mid) | eng | mid|dF2| 30-70 ref eng | all ref eng')
tot=[]
for v in sorted(by, key=lambda v:-len(by[v])):
    L=by[v]
    if len(L)<6: continue
    a=np.array([x[0] for x in L]); b=np.array([x[1] for x in L])
    ra=np.median(a[:,:,1]-a[:,4:5,1],0); rb=np.median(b[:,:,1]-b[:,4:5,1],0)
    ma=np.median(np.abs(a[:,2:7,1]-a[:,4:5,1]).mean(1)); mb=np.median(np.abs(b[:,2:7,1]-b[:,4:5,1]).mean(1))
    aa=np.median(np.abs(a[:,:,1]-a[:,4:5,1]).mean(1)); ab=np.median(np.abs(b[:,:,1]-b[:,4:5,1]).mean(1))
    m1a=np.median(a[:,4,:2],0); m1b=np.median(b[:,4,:2],0)
    print('%-3s %3d %4.0f/%4.0f | %s | %s | %3.0f %3.0f | %3.0f %3.0f | mid F1F2 %s %s'%(v,len(L),1000*np.median([x[2] for x in L]),1000*np.median([x[3] for x in L]),
      ' '.join('%5.0f'%x for x in ra[[0,2,4,6,8]]),' '.join('%5.0f'%x for x in rb[[0,2,4,6,8]]),ma,mb,aa,ab,m1a.astype(int),m1b.astype(int)))
