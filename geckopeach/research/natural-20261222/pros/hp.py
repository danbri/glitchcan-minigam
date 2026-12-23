import sys; sys.path.insert(0,'/home/user/wt-pros/geckopeach/research/natural-20261222/pros')
from train import *
F,P,I,va=load();T=tables(F,P,I)
for k,g in (('dur',[dict(h=48,ep=40,wd=.02,p=.15),dict(h=48,ep=40,wd=.05,p=.2,lr=.008),dict(h=48,ep=80,wd=.05,p=.3,lr=.006),dict(h=96,ep=40,wd=.05,p=.3,lr=.006)]),('f0',[dict(h=48,ep=40,wd=.05,p=.3,lr=.006),dict(h=32,ep=80,wd=.05,p=.3)])):
    for hp in g: t=time.time(); print(k,hp,report(k,T[k],oof(T[k],hp,5)),'%.0f s'%(time.time()-t),flush=True)
