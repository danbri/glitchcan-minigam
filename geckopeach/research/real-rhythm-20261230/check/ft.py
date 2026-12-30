"""Own features of the check: from the lines of repair/collect.py (borders of PocketSphinx, pitch each 10 ms) one row for each vowel. Used by the tables of check/README rows F to K, P, Q."""
import json, numpy as np
V=('A','E','I','O','U')
def st(h): return 12*np.log2(h/100)
def feat(r):
    hz=np.asarray(r.get('hz10',r.get('hz')),float); b=np.asarray(r['b'],float); W=[dict(w,end=(q['end'] if j==len(q['words'])-1 else '')) for q in r['phrases'] for j,w in enumerate(q['words'])]; k=0; vow=[]
    for n,w in enumerate(W):
        w['a']=k
        for p,s in w['phones']:
            if p[0] in V:
                a,c=b[k]; z=hz[int(a/.01):max(int(a/.01)+1,int(np.ceil(c/.01)))]; z=z[z>0]
                third=max(1,len(z)//3); vow.append((n,int(bool(s)),np.median(st(z)) if len(z)>=2 else np.nan,(np.median(st(z[-third:]))-np.median(st(z[:third]))) if len(z)>=4 else np.nan,c-a,a,c))
            k+=1
        w['b']=k
    v=np.array(vow,float).reshape(-1,7)
    return dict(id=r['id'],reader=r['reader'],text=[w['text'] for w in W],func=np.array([w['func'] for w in W]),end=[w['end'] for w in W],v=v,quiet=np.array(r['quiet'],float),dur=b[:,1]-b[:,0],b=b)
def load(f):
    if f.endswith('pkl'): import pickle; return [feat(r) for r in pickle.load(open(f,'rb'))]
    return [feat(json.loads(l)) for l in open(f)]
