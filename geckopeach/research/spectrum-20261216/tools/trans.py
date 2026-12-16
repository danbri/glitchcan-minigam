# Transition extent: per vowel token F at 10/90% minus F at 50% (Hz), median by neighbour class; ref vs engine (same tokens).
import json, sys, os, collections, numpy as np
def key(d):
    c=collections.Counter(); out={}
    for r in json.load(open(os.path.join(d,'vow.json'))):
        out[(r['id'],c[r['id']])]=r; c[r['id']]+=1
    return out
LAB=set('P B M F V W'.split()); ALV=set('T D N S Z L TH DH'.split()); VEL=set('K G NG'.split()); PAL=set('SH ZH CH JH Y'.split())
def cls(p):
    return 'lab' if p in LAB else 'alv' if p in ALV else 'vel' if p in VEL else 'pal' if p in PAL else 'R' if p=='R' else 'other'
A,B=key(sys.argv[1]),key(sys.argv[2])
ks=[k for k in A if k in B and A[k]['p']==B[k]['p'] and A[k]['stress'] in (1,2) and not A[k]['func']]
rows=collections.defaultdict(list)
for k in ks:
    for side,i in (('on',0),('off',8)):
        nb=A[k]['prevP'] if side=='on' else A[k]['nextP']
        a=np.array(A[k]['tr'],float); b=np.array(B[k]['tr'],float)
        if (a[[i,4]]==0).any() or (b[[i,4]]==0).any(): continue
        rows[(side,cls(nb))].append(np.r_[a[i,:2]-a[4,:2], b[i,:2]-b[4,:2], np.abs(a[:,1]-a[4,1]).mean(), np.abs(b[:,1]-b[4,1]).mean()])
print('side cls n | dF1 ref eng | dF2 ref eng | mean|F2-F2mid| ref eng')
for k in sorted(rows):
    r=np.array(rows[k]); m=np.median(r,0)
    if len(r)<8: continue
    print(k, len(r), '| %4.0f %4.0f | %5.0f %5.0f | %4.0f %4.0f'%(m[0],m[2],m[1],m[3],m[4],m[5]))
