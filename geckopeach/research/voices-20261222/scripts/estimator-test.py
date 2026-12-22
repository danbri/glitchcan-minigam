import numpy as np
d=np.load('/tmp/claude-0/s/771556418488/scratchpad/voices/man/d.npz'); X,y,g,K,na=d['X'],d['y'],d['g'],d['K'],d['n_act']
grp=np.array([k.split('.')[0] for k in K]); cons=np.isin(grp,['CONS_KNOBS','GESTURE_KNOBS','OMEGA','PLACE','LATERAL_KNOBS']); shp=grp=='SHAPE'; ac=grp=='ACOUSTIC'
keep=~ac; X=X[:,keep]; grp=grp[keep]; shp=shp[keep]; cons=cons[keep]; na=na[keep]
tr={'raw':lambda y:y,'clip4':lambda y:np.clip(y,-4,4),'clip2':lambda y:np.clip(y,-2,2),'clip1':lambda y:np.clip(y,-1,1),'sqrt':lambda y:np.sign(y)*np.sqrt(abs(y))}
S=np.unique(g)
def z(tn,lam,w=None,reps=6):
    Y=tr[tn](y); pr=[];
    for r in range(reps):
        p=np.zeros(len(y)); sid=np.random.default_rng(r).permutation(S)
        for f in range(5):
            m=np.isin(g,sid[f::5]); P=np.diag(lam*(np.ones(X.shape[1]) if w is None else w)); b=np.linalg.solve(X[~m].T@X[~m]+P,X[~m].T@Y[~m]); 
            # Newton: step ~ b (equal curvature per active word); directional gain on raw y
            p[m]=X[m]@b/np.sqrt((b**2*na).sum())
        pr.append(p)
    p=np.mean(pr,0)
    c=np.array([(p[g==s]*y[g==s]).sum() for s in S]); return c.sum()/len(y)/.16*1000, c.mean()/(c.std(ddof=1)/len(c)**.5)
for tn in tr:
    print(tn,[ '%.1f (%.1f)'%z(tn,l) for l in (30,100,300,1000,3000,10000)])
w=np.where(shp,0.33,1.0); print('shape x3 prior',[ '%.1f (%.1f)'%z('clip2',l,w) for l in (100,300,1000,3000)])
