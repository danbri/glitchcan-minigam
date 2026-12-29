"""hear-90 (unchanged) hears a changed or predicted picture. Same measure as measure.py/attack.py."""
import json, os, pickle, sys
from concurrent.futures import ThreadPoolExecutor
H0='/home/user/wt-ci-sound/geckopeach/ci/sound'; R=H0+'/../../research/natural-20261222'; sys.path[:0]=[R+'/plansound',R+'/speakers']
import lack as L
from mnet import *
from mdata import mdata
sys.path.insert(0,H0); from hear import hearing,norm,picture
import numpy as np
from scipy.ndimage import uniform_filter1d
S='/tmp/claude-0/s/771556418488/scratchpad/'
z_=np.load(S+'hear.npz'); o={}; [o.setdefault(k.split('/')[0],{}).__setitem__(k.split('/')[1],jnp.asarray(z_[k])) for k in z_.files if '/' in k]; per=json.loads(str(z_['about']))['persons']
D,_,va,_=mdata(['bdl']); T=480; Z=norm(); c=tube(SECT['bdl']); ids=[i for i in va['bdl'] if len(D[i]['idx'])<=T]; pool=ThreadPoolExecutor(2); PR=pickle.load(open(S+'t/pred.pkl','rb'))
S1=fold(o,[float(s=='bdl') for s in per]); f_=jax.jit(lambda i,l,p,m,g,rel: engine3(c,net(hearing(S1['net'],m),i,l,p)[0],S1['g'],g,[jax.random.PRNGKey(99)],False,rel)[0][0])
def lev(x): return np.convolve(x**2,L.H20,'same')
def loud(y,x): e=lev(x); return y*np.sqrt(np.clip(e/(lev(y)+e.max()*1e-7),0,1e4))
allP=np.concatenate([picture(D[i],Z).astype(np.float32) for i in ids]); allQ=np.concatenate([PR[i] for i in ids]); g0=allP.std(0)/allQ.std(0); mq=allQ.mean(0)
def one(i):
    d=D[i]; n=len(d['idx']); j=np.minimum(np.arange(T),n-1); g=d['gci']; g=g[g>.001]; N=1300; g=np.append(g,g[-1]+.008*np.arange(1,N-len(g)+1)).astype(np.float32); rel=relpad([[a,r,1e3,v,h,stopof(d,a)] for a,r,v,h in d['rel']])
    P=picture(d,Z).astype(np.float32); Q=PR[i]; rg=np.random.default_rng(int(i[-4:])); e=(Q-P)
    x=L.sosfiltfilt(L.lp,d['x'].astype(float)); N_=len(x); fx=L.feat(x); G=d['gci']; v=d['vo']>0; wn=np.sin(np.pi*(np.arange(320)+.5)/320); r2=np.random.default_rng(0); xr,xi=L.split(x,G,v); _,w0=L.voiced(x,x,G,v,'x','x'); u=np.zeros(N_)
    for a in range(0,N_-320,160): q=np.fft.rfft(x[a:a+320]*wn); u[a:a+320]+=np.fft.irfft(np.abs(q)*np.exp(2j*np.pi*r2.random(161)))*wn
    fl=np.array(L.dist(L.feat((xr+np.roll(xi,int(np.median(np.diff(G))*L.FS)))*w0+u*(1-w0)),fx)); O={}
    V={'true':P,'blur 3 frames':uniform_filter1d(P,3,0),'blur 5':uniform_filter1d(P,5,0),'blur 9':uniform_filter1d(P,9,0),'16 bands':np.repeat(P[:,:40].reshape(n,20,2).mean(2),2,1),'noise 0.25':P+.25*rg.normal(size=P.shape),'half error':P+.5*e,'predicted':Q,'predicted, spread x':(Q-mq)*g0+mq}
    for k,m in V.items():
        y=np.asarray(f_(d['idx'][j][None],d['flt'][j][None],d['pr'][j][None],jnp.asarray(m[j][None],jnp.float32),g,rel))[:int(d['dur']*16000)]; p=S+f't/dr-{i}.wav'; L.sf.write(p,np.clip(y,-1,1),16000)
        if k in('true','predicted') and i in ids[:4]: L.sf.write(S+f't/{k}-{i}.wav',np.clip(y,-1,1),16000)
        y,_=L.load(p,x); os.remove(p); O[k]=(L.dist(L.feat(y),fx)[0]-fl[0],L.dist(L.feat(loud(y,x)),fx)[0]-fl[0],float(np.sqrt((((m-P)*Z[1])**2).mean())))
    return O
A=list(pool.map(one,ids))
for k in A[0]: a=np.array([q[k] for q in A]); print('%-22s level %.2f +-%.2f  colour %.2f  picture error %.1f dB'%(k,a[:,0].mean(),a[:,0].std(ddof=1)/len(a)**.5,a[:,1].mean(),a[:,2].mean()),flush=True)
