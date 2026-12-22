import sys,os,json,argparse,importlib.util
HERE=os.path.dirname(os.path.abspath(__file__))  # usage: python3 -I <this> <work dir with d/ (bdl) and rms/ (donor)>
sp=importlib.util.spec_from_file_location('s',os.path.join(HERE,'../../../tools/swap.py')); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
import numpy as np
S=sys.argv[1]
a=argparse.Namespace(dir=S+'/d',donor=S+'/rms',ids='')
tok=[];pau={c:{'pre':[],'mid':[],'post':[]} for c in 'RBD'}
wd={c:{} for c in 'RBD'}
for it in m.load(a):
    F=m.FREQ; ph=it.ph; n=it.n; t=np.arange(n)*m.DT
    L={c:{b:10*np.log10(np.exp(it.S[c].ls[:,(F>=lo)&(F<hi)]).sum(1)) for b,(lo,hi) in {'lo':(0,500),'f1':(0,1000),'f2':(1000,2500),'hi':(2500,8001),'all':(0,8001)}.items()} for c in 'RBD'}
    for i,p in enumerate(ph):
        mk=(t>=p['t0'])&(t<p['t1'])
        if mk.sum()<4: continue
        son=p['p'] in m.VOW or p['p'] in m.CLASSES['lrwy'] or p['p'] in m.CLASSES['nas']
        tok.append((p['p'],son,i/len(ph),i>=len(ph)-4,{c:{b:(L[c][b][mk].mean(),L[c][b][mk].std()) for b in L[c]} for c in 'RBD'},it.id))
    for c in 'RBD':
        for nm,mk in (('pre',t<ph[0]['t0']),('post',t>=ph[-1]['t1']),('mid',(t>=ph[0]['t0'])&(t<ph[-1]['t1'])&it.masks()['pause'])):
            if mk.any(): pau[c][nm].append((mk.sum()*5,L[c]['all'][mk].mean(),L[c]['all'][mk].max()))
for nm in ('pre','mid','post'):
    for c in 'RBD': v=np.array(pau[c][nm]); print(nm,c,'n',len(v),'ms/lev/max',v.mean(0).round(1))
for b in ('lo','f1','f2','hi','all'):
    print(b,'per-token SD over vowels:',{c:round(float(np.std([x[4][c][b][0] for x in tok if x[0] in m.VOW and not x[3]])),2) for c in 'RBD'},
     'final4:',{c:round(float(np.mean([x[4][c][b][0] for x in tok if x[1] and x[3]])-np.mean([x[4][c][b][0] for x in tok if x[1] and not x[3]])),2) for c in 'RBD'},
     'within-phone SD son:',{c:round(float(np.mean([x[4][c][b][1] for x in tok if x[1]])),2) for c in 'RBD'},
     'r(token, R) vowels:',{c:round(float(np.corrcoef([x[4]['R'][b][0] for x in tok if x[0] in m.VOW],[x[4][c][b][0] for x in tok if x[0] in m.VOW])[0,1]),2) for c in 'BD'},
     'slope vs position:',{c:round(float(np.polyfit([x[2] for x in tok if x[0] in m.VOW],[x[4][c][b][0] for x in tok if x[0] in m.VOW],1)[0]),1) for c in 'RBD'})
from collections import defaultdict
g=defaultdict(list)
for x in tok: g[x[0]].append(x)
print('phone n | lo R B D | f2 R B D| hi R B D')
for p,v in sorted(g.items(),key=lambda q:-len(q[1])):
    print(p,len(v),*['| '+' '.join('%6.1f'%np.mean([x[4][c][b][0] for x in v]) for c in 'RBD') for b in ('lo','f2','hi')])
