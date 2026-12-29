"""Extreme pitch and speed, text to speech, before and after the repair: clicks, loudness in 5 bands, the changes of the period. Files go to $PULSE/check.
  python3 extreme.py make;  python3 ../../text-20261229/scripts/tnet.py predict ../../text-20261229/nets/tmove-14h.npz $PULSE/check $PULSE/check/x-plain.pkl,... (all x-*.pkl);  python3 extreme.py run"""
import sys,os,json,pickle,subprocess
C=os.environ['PULSE']+'/check/'; R=os.path.dirname(os.path.abspath(__file__))+'/../../'; os.makedirs(C,exist_ok=True); sys.path[:0]=[R+'pulse-20261229/scripts']
K=dict(plain=(0,1.),low=(-8,1.),high=(9,1.),slow=(0,.6),fast=(0,1.7),lowslow=(-8,.6),highfast=(9,1.7)); ID=['k1','k3','t1','t5','t7']
if sys.argv[1]=='make':
    sys.path[:0]=[R+'text-20261229/scripts']; import own
    T={i:t for i,t in json.load(open(R+'text-20261229/scripts/listen.json')).items() if i in ID}; L,U=own.LEN,own.UP
    for n,(st,sp) in K.items():
        own.LEN,own.UP=L*sp,U-st; Q=own.make(T,R+'training-20261228/net/rhythm-g144-1-leg6.json'); pickle.dump(dict(D=Q,shift=own.SH),open(C+f'x-{n}.pkl','wb'),protocol=4); print(n,round(sum(d['dur'] for d in Q.values()),1),flush=True)
    sys.exit()
import numpy as np, scipy.signal as ss
from say import *
RULE=json.load(open(R+'pulse-20261229/data/rule.json')); V=Voice(); S={b:ss.butter(4,b,'band',fs=16000,output='sos') for b in ((70,350),(350,1000),(1000,2500),(2500,4500),(4500,7500))}; os.makedirs(C+'ext',exist_ok=True)
def clicks(y):
    """largest 2 ms peak of the band over 2.5 kHz against the median of the 60 ms round it, dB; number over 20 dB; crest"""
    h=ss.sosfiltfilt(ss.butter(4,2500,'high',fs=16000,output='sos'),y); e=np.convolve(h**2,np.ones(32)/32,'same')+1e-11; m=ss.medfilt(e[::16],61)+np.max(e)*1e-5; d=10*np.log10(e[::16]/m); return d.max(),int((d>18).sum())
for n in K:
    D=pickle.load(open(C+f'x-{n}.pkl','rb'))['D']; P=pickle.load(open(C+f'pred-x-{n}.pkl','rb')); O={}
    for v,r in (('before',None),('after',RULE)):
        Y={i:V.say(D[i],P[i],r and dict(r,pitch=2**(K[n][0]/12))) for i in D}; O[v]=Y; [sf.write(C+f'ext/{n}-{v}-{i}.wav',np.asarray(y,float),16000,subtype='FLOAT') for i,y in Y.items()]
    b=[[10*np.log10(np.mean([np.mean(ss.sosfilt(s,y)**2) for y in O[v].values()])) for s in S.values()] for v in O]; c={v:[clicks(y) for y in Y.values()] for v,Y in O.items()}
    f0=np.median(np.concatenate([1/np.diff(d['gci'])[d['vo'][1:]>0] for d in D.values()])); late=[]
    for d in D.values():
        k0=d['gci']>.001; g=d['gci'][k0]; vo=d['vo'][k0]; g2,_=changes(g,vo,dict(RULE,pitch=2**(K[n][0]/12)),np.full(len(g),-2.8),1); late.append((np.abs(g2-g).max()*1e3,(np.diff(g2)/np.diff(g)).min(),(np.diff(g2)/np.diff(g)).max()))
    print('%-9s %4.0f Hz  bands after-before dB %s  peak %.2f -> %.2f  clicks max dB %.1f -> %.1f, n %d -> %d  rule at -11 dB: late %.1f ms, period x %.2f..%.2f  finite %s'%(n,f0,np.round(np.subtract(b[1],b[0]),1),max(abs(y).max() for y in O['before'].values()),max(abs(y).max() for y in O['after'].values()),max(x[0] for x in c['before']),max(x[0] for x in c['after']),sum(x[1] for x in c['before']),sum(x[1] for x in c['after']),max(l[0] for l in late),min(l[1] for l in late),max(l[2] for l in late),all(np.isfinite(y).all() for y in O['after'].values())),flush=True)
