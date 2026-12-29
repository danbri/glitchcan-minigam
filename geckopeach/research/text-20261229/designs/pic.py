import sys, os, json, pickle, time, numpy as np
C='/home/user/wt-ci-sound/geckopeach/ci/sound'; R=C+'/../../research/natural-20261222'; sys.path[:0]=[C,R+'/signal',R+'/speakers',R+'/g4man',R+'/ctrl']
from hear import raw, norm, picture
from mdata import mdata
from cdata import FV
import jax, jax.numpy as jnp, optax
spk=['bdl','rms','slt','clb']; rng=np.random.default_rng(0); D,tr,va,_=mdata(spk); z=norm(); print({s:(len(tr[s]),len(va[s])) for s in spk},flush=True)
def feat(d,s):
    n=len(d['idx']); return np.concatenate([FV[d['idx']].reshape(n,-1), d['flt'], np.clip(d['pr'],-5,5), np.tile(np.eye(4)[spk.index(s)],(n,1))],1).astype(np.float32)
X={i:feat(D[i],s) for s in spk for i in tr[s]+va[s]}; Y={i:picture(D[i],z).astype(np.float32) for i in X}
I_=X[va['bdl'][0]].shape[1]; H=192; DIL=(1,2,4,8,1,2,4,8)
def lin(i,o,s=1.): return dict(w=jnp.asarray(rng.normal(size=(i,o))*s/i**.5,jnp.float32),b=jnp.zeros(o))
P=dict(a=lin(I_,H),o=lin(H,40,.1),L=[dict(k=jnp.asarray(rng.normal(size=(5,H))*.4,jnp.float32),g=lin(H,2*H),o=lin(H,H,.3)) for _ in DIL])
f=lambda q,x: x@q['w']+q['b']
def net(P,x,key=None):
    h=f(P['a'],x)
    for n,(q,d) in enumerate(zip(P['L'],DIL)):
        T=h.shape[1]; e=jnp.pad(h,((0,0),(2*d,2*d),(0,0))); y=sum(e[:,j*d:j*d+T]*q['k'][j] for j in range(5)); u,v=jnp.split(f(q['g'],y),2,-1); r=f(q['o'],jnp.tanh(u)*jax.nn.sigmoid(v))
        if key is not None: r=r*jax.random.bernoulli(jax.random.fold_in(key,n),.9,(r.shape[0],1,r.shape[2]))/.9
        h=h+r
    return f(P['o'],h)
print('values',sum(v.size for v in jax.tree.leaves(P))); ids=[i for s in spk for i in tr[s]]+tr['bdl']; T0=time.time(); MIN=float(sys.argv[1]); st=0; K=160
opt=optax.chain(optax.clip_by_global_norm(1.),optax.inject_hyperparams(optax.adamw)(learning_rate=2e-3,weight_decay=.01)); os_=opt.init(P)
@jax.jit
def step(P,o,x,y,k): l,g=jax.value_and_grad(lambda P: jnp.mean((net(P,x,k)-y)**2))(P); u,o=opt.update(g,o,P); return optax.apply_updates(P,u),o,l
run=jax.jit(lambda P,x: net(P,x)); 
def pred(i): x=X[i]; m=len(x); M=700; j=np.minimum(np.arange(M),m-1); return np.asarray(run(P,x[j][None])[0])[:m]
def ev(I):
    e,a,b=[],[],[]
    for i in I: p=pred(i); y=Y[i][:len(p)]; e.append(((p-y)*z[1])**2); a.append(p*z[1]); b.append(y*z[1])
    e,a,b=map(np.concatenate,(e,a,b)); return 'rms %.2f dB, explained %.3f, spread pred/true %.3f'%(e.mean()**.5,1-e.sum()/((b-b.mean(0))**2).sum(),(a.std(0)/b.std(0)).mean())
while time.time()-T0<MIN*60:
    xs,ys=[],[]
    for k in rng.choice(len(ids),16): i=ids[k]; m=len(X[i]); a=rng.integers(0,max(1,m-K)); j=np.minimum(np.arange(a,a+K),m-1); xs.append(X[i][j]); ys.append(Y[i][j])
    os_[1].hyperparams['learning_rate']=jnp.asarray(2e-3*max(.03,.5*(1+np.cos(np.pi*min(1,(time.time()-T0)/MIN/60)))),jnp.float32)
    P,os_,l=step(P,os_,np.stack(xs),np.stack(ys),jax.random.PRNGKey(st)); st+=1
    if st%200==0: print(st,'%.0f s'%(time.time()-T0),'loss %.3f'%float(l),'| bdl held out',ev(va['bdl']),flush=True)
print('END',st,'bdl V',ev(va['bdl']),'| bdl train',ev(tr['bdl'][:20]),'| all V',ev([i for s in spk for i in va[s]]))
pickle.dump({i:pred(i) for i in va['bdl']},open(sys.argv[2],'wb')); pickle.dump(jax.tree.map(np.asarray,P),open(sys.argv[2]+'.net','wb'))
