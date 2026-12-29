"""Formants of the woman's body at a man's pitch (many harmonics: LPC is exact there), against slt and clb, bdl and rms"""
import sys,json,glob,numpy as np; sys.path.insert(0,'/home/user/wt-identitychk/geckopeach/research/identity-20261229/scripts'); import measure as m
O=json.load(open('/home/user/wt-identitychk/geckopeach/research/identity-20261229/data/measures.json')); F={k:O[k]['formants'] for k in O}
for n,w in (('presentlow',0),('higherlow',0),('womanlow',1),('womanlow',0)):
    L=[(f,json.load(open(f[:-3]+'json'))) for f in sorted(glob.glob('v-low/%s/*.wav'%n))]; F[n+('-5500' if w else '-5000')]=m.voice(n,L,bool(w),.011)['formants']
W={k:np.mean([F['slt'][k],F['clb'][k]],0) for k in F['slt'] if k in F['clb']}; M={k:np.mean([F['bdl'][k],F['rms'][k]],0) for k in F['bdl'] if k in F['rms']}
for n in ('womanlow-5500','womanlow-5000','woman'): print(n,'against slt+clb',m.off(F[n],W))
for n in ('presentlow-5000','present','higherlow-5000','higher','lower'): print(n,'against bdl+rms',m.off(F[n],M))
K=[k for k in F['womanlow-5500'] if k in F['presentlow-5000'] and k in W and k in M]
a=np.array([np.array(F['womanlow-5500'][k][:3])/F['presentlow-5000'][k][:3] for k in K]); b=np.array([W[k][:3]/M[k][:3] for k in K])
print('woman/present'); [print(k,x.round(2),y.round(2)) for k,x,y in zip(K,a,b)]; print('mean',a.mean(0).round(2),b.mean(0).round(2),'corr',[round(np.corrcoef(a[:,i],b[:,i])[0,1],2) for i in range(3)])
