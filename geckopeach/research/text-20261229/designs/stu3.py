# same small network, same sentences: text+times+pitch -> 40 band picture; reader = a man (bdl, rms) or Kokoro
import pickle,sys,time,json,numpy as np,jax,jax.numpy as jnp,optax
sys.path[:0]=['/home/user/wt-ci-sound/geckopeach/research/natural-20261222/signal']
WIN=400
def bank(n=512,B=40):
    f=np.fft.rfftfreq(n,1/16000); m=lambda h:2595*np.log10(1+h/700); e=700*(10**(np.linspace(m(60),m(7900),B+2)/2595)-1); return np.stack([np.clip(np.minimum((f-a)/(b-a),(c-f)/(c-b)),0,None) for a,b,c in zip(e,e[1:],e[2:])])
BK=bank(); _w=np.hanning(WIN+1)[:-1]
def pic(x,n):
    y=np.pad(np.asarray(x,float),(WIN//2,WIN+160*n)); j=np.arange(n)[:,None]*160+np.arange(WIN); return 10*np.log10(np.abs(np.fft.rfft(y[j]*_w,512))**2/(WIN*.375)@BK.T+1e-7)
def lev(x): e=np.sqrt(np.convolve(x**2,np.ones(400)/400,'same')); return x*.08/np.sqrt(np.mean(x[e>e.max()*.05]**2))
PH=['_']+'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX P B T D K G CH JH DX F V TH DH S Z SH ZH HH M N NG L R W Y'.split(); PI={p:i for i,p in enumerate(PH)}
def feats(ph,t0,t1,st,n,f0t,f0):
    # ph with silences filled; frames at k*10ms
    segs=[];last=0.
    for p,a,b,s in zip(ph,t0,t1,st):
        if a-last>.012: segs.append(('_',last,a,0))
        segs.append((p,a if a-last>.012 or not segs[:-0 or None] else last,b,s)); last=b
    segs.append(('_',last,n/100+.02,0)); t=np.arange(n)/100; E=np.array([s[2] for s in segs]); k=np.minimum(np.searchsorted(E,t,'right'),len(segs)-1); id_=np.array([PI[s[0]] for s in segs]); S=np.array([s[1] for s in segs]); W=np.array([s[3] for s in segs],float)
    pad=np.r_[0,0,id_,0,0]; idx=np.stack([pad[k+j] for j in range(5)],1); d=E-S; pos=(t-S[k])/np.maximum(d[k],.01)
    v=f0>0; lf=np.interp(t,f0t[v],np.log2(f0[v])); vo=np.interp(t,f0t,v.astype(float)); lf-=np.median(np.log2(f0[v]))
    F=np.stack([pos,pos**2,np.minimum(t-S[k],.3)*5,np.minimum(E[k]-t,.3)*5,np.log(np.maximum(d[k],.01)/.08),lf*3,np.gradient(lf)*30,vo,W[k]],1); return idx,F.astype(np.float32),(id_[k]>0)
def human(s,ids):
    D=pickle.load(open(f'/home/user/wt-diff-dl/r3spk/data/{s}.pkl','rb')); O={}
    for i in ids:
        d=D[s+i[3:]]; n=int(d['dur']*100)-1; a=[q for q in d['al'] if q[0]!='_']; g=d['gci']; p=np.diff(g); vo=(d['vo'][1:]>0)&(d['vo'][:-1]>0)
        a=[q for q in a if q[0] in PI]; O[i]=(*feats([q[0] for q in a],[q[1][0] for q in a],[q[1][3] for q in a],[0]*len(a),n,(g[1:]+g[:-1])/2,np.where(vo,1/np.maximum(p,.002),0.)),pic(lev(d['x'].astype(float)),n))
    return O
def kok(ids,f='k.pkl'):
    D=pickle.load(open(f,'rb')); O={}
    for i in ids:
        if i not in D: continue
        d=D[i]; n=int(len(d['x'])/160)-1; hz=np.array(d['hz']); O[i]=(*feats(d['p'],d['t0'],d['t1'],[0]*len(d['p']),n,(np.arange(len(hz))+.5)*.0125-.004,hz),pic(lev(d['x'].astype(float)),n))
    return O
C=int(sys.argv[3]) if len(sys.argv)>3 else 160; DIL=(1,2,4,8,1,2); GV=float(sys.argv[4]) if len(sys.argv)>4 else 0.
def init(seed):
    r=np.random.default_rng(seed); g=lambda *s:jnp.asarray(r.normal(size=s)/np.sqrt(np.prod(s[:-1])),jnp.float32)
    return dict(e=jnp.asarray(r.normal(size=(len(PH),24))*.3,jnp.float32),a=g(24*5+9,C),b=[dict(d=g(5,1,C)*1.,p=g(C,2*C),q=g(2*C,C)*.3,s=jnp.ones(C),m=jnp.zeros(C)) for _ in DIL],o=g(C,40)*.3,ob=jnp.zeros(40))
def net(P,idx,F,key=None):
    h=jnp.concatenate([P['e'][idx].reshape(*idx.shape[:2],-1),F],-1)@P['a']
    for j,(b,d) in enumerate(zip(P['b'],DIL)):
        T_=h.shape[1]; hp=jnp.pad(h,((0,0),(2*d,2*d),(0,0))); u=sum(hp[:,q*d:q*d+T_]*b['d'][q,0] for q in range(5)); u=(u-u.mean(-1,keepdims=True))/(u.std(-1,keepdims=True)+1e-3)*b['s']+b['m']; u=jax.nn.gelu(u@b['p'])
        if key is not None: key,k=jax.random.split(key); u=u*jax.random.bernoulli(k,.9,u.shape)/.9
        h=h+u@b['q']
    return h@P['o']+P['ob']
def run(name,O,tr,V,steps=2500,seed=0):
    tr=[i for i in tr if i in O]; V=[i for i in V if i in O]
    A=np.concatenate([O[i][3][O[i][2]] for i in tr]); top=np.percentile(A.max(1),95); fl=top-55; Z={i:np.maximum(O[i][3],fl) for i in tr+V}; m=np.concatenate([Z[i][O[i][2]] for i in tr]); mu,sd=m.mean(0),m.std(0)
    T=128; r=np.random.default_rng(seed); L=np.array([len(Z[i]) for i in tr],float); P=init(seed); n_=sum(np.size(v) for v in jax.tree.leaves(P)); opt=optax.adamw(optax.warmup_cosine_decay_schedule(0,2e-3,min(100,steps//3),steps,2e-5),weight_decay=.02); st=opt.init(P)
    def lv(M):
        def box(v): c=jnp.pad(jnp.cumsum(v,1),((0,0),(1,0),(0,0))); v=c[:,11:]-c[:,:-11]; c=jnp.pad(jnp.cumsum(v,2),((0,0),(0,0),(1,0))); return (c[:,:,5:]-c[:,:,:-5])/55
        return [jnp.log(jnp.maximum(box(g**2)-box(g)**2,0)+1e-3) for g in (M[:,1:]-M[:,:-1],M[:,:,1:]-M[:,:,:-1])]
    def loss(P,i,F,y,ok,k):
        p=net(P,i,F,k); e=jnp.abs(p-y).mean(-1); l=(e*ok).sum()/ok.sum()
        if GV: q=ok[:,:,None]; l=l+GV*.5*sum(jnp.abs(a-b).mean() for a,b in zip(lv(p*q),lv(y*q)))
        return l
    @jax.jit
    def step(P,st,i,F,y,ok,k): l,g=jax.value_and_grad(loss)(P,i,F,y,ok,k); u,st=opt.update(g,st,P); return optax.apply_updates(P,u),st,l
    t=time.time(); key=jax.random.PRNGKey(seed)
    for s in range(steps):
        B=[]
        for i in r.choice(len(tr),16,p=L/L.sum()):
            q=O[tr[i]]; n=len(q[0]); a=r.integers(0,max(1,n-T+1)); w=slice(a,a+T); pd=lambda v:np.pad(v[w],[(0,T-len(v[w]))]+[(0,0)]*(v.ndim-1)); B.append((pd(q[0]),pd(q[1]),pd((Z[tr[i]]-mu)/sd),pd(q[2].astype(np.float32))+0.))
        key,k=jax.random.split(key); P,st,l=step(P,st,*[np.stack(v).astype(np.int32 if j==0 else np.float32) for j,v in enumerate(zip(*B))],k)
    f=jax.jit(lambda i,F:net(P,i,F))
    def ev(ids):
        e=[];Q=[];Y=[];dy=[];dq=[]
        for i in ids:
            q=O[i]; n=len(q[0]); T2=-(-n//100)*100; p=np.asarray(f(np.pad(q[0],((0,T2-n),(0,0)))[None],np.pad(q[1],((0,T2-n),(0,0)))[None]))[0][:n]*sd+mu; p=np.maximum(p,fl); y=Z[i]; ok=q[2]; Q.append(p[ok]);Y.append(y[ok]); 
            hp=lambda v:(v[2:]-v[:-2])[ok[1:-1]]; dy.append(hp(y)); dq.append(hp(p))
        Q=np.concatenate(Q);Y=np.concatenate(Y);dy=np.concatenate(dy);dq=np.concatenate(dq)
        return dict(l1=round(float(np.abs(Q-Y).mean()),2),rms=round(float(np.sqrt(((Q-Y)**2).mean())),2),sd=round(float(np.sqrt(((Y-Y.mean(0))**2).mean())),2),unexpl=round(float(((Q-Y)**2).mean()/((Y-Y.mean(0))**2).mean()),3),spread=round(float(Q.std(0).mean()/Y.std(0).mean()),3),move=round(float(dq.std()/dy.std()),3))
    print(json.dumps(dict(gv=GV,reader=name,params=int(n_),sent=len(tr),minutes=round(L.sum()/6000,1),steps=steps,s=round(time.time()-t),held=ev(V),train=ev(tr[:40]))),flush=True); return P
def ksteps(ids,f='k.pkl'):
    D=pickle.load(open(f,'rb')); O={}
    for i in ids:
        if i not in D: continue
        d=D[i]; n=int(len(d['x'])/160)-1; hz=np.array(d['hz']); e=np.r_[0,np.cumsum([q[1] for q in d['sym']])]*.025-.05; m=len(d['p']); a=np.full(m,9e9); b=np.zeros(m)
        for (k,_),u,v in zip(d['sym'],e,e[1:]):
            if k>=0: a[k]=min(a[k],u); b[k]=max(b[k],v)
        a=np.maximum(a,0); b=np.maximum(b,a+.01); O[i]=(*feats(d['p'],a,b,[0]*m,n,(np.arange(len(hz))+.5)*.0125-.004,hz),pic(lev(d['x'].astype(float)),n))
    M=kok(ids,f)
    return {i:(*v[:2],M[i][2],v[3]) for i,v in O.items()}
if __name__=='__main__':
    ids=list(json.load(open('texts.json'))); V,tr=ids[:20],ids[20:]; steps=int(sys.argv[2])
    for w in sys.argv[1].split(','):
        N=int(sys.argv[5]) if len(sys.argv)>5 else 999
        if N>230: import os; ids2=list(json.load(open('texts2.json'))); tr=ids[20:]+[i for i in ids2 if i in pickle.load(open('k2.pkl','rb'))][:N-230]
        else: tr=ids[20:20+N]
        A_=V+tr
        if w in('kokoro','ksteps'): g={'kokoro':kok,'ksteps':ksteps}[w]; O=g(ids); O.update(g(tr,'k2.pkl') if N>230 else {})
        else: O=human(w,A_)
        run(w,O,tr,V,steps)
