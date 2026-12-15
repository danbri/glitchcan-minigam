"""h-V-d vowel classifier trained on the real Hillenbrand et al. (1995) recordings, applied to
synthetic tokens: a second judge beside PocketSphinx (tools/asr-score.py), one that hears vowel
colour, movement and length the way real speakers make them. 86% on held-out real speakers.
  git clone --depth 1 https://github.com/santiagobarreda/hillenbrand_et_al_1995 <h>   # data (c) Hillenbrand
  unzip <h>/h95-alldata.zip -d <x>; unzip <x>/men.zip -d <x>/men; unzip <x>/women.zip -d <x>/women
  pip install --break-system-packages scikit-learn scipy
  python3 -I geckopeach/tools/vowel-classifier.py <x> <outdir> [<outdir>...] [--cv]
<outdir> is a tools/intelligibility.mjs output (manifest.json); only the "vowels" list is scored.
Method and results: the geckopeach skill, "Vowels and voice quality"."""
import sys, glob, os, json, pickle, numpy as np
from scipy.signal import resample_poly
from scipy.fft import dct
import wave
from math import gcd
W={'ae':'had','ah':'hod','aw':'hawed','eh':'head','er':'heard','ei':'hayed','ih':'hid','iy':'heed','oa':'hoed','oo':'hood','uh':'hud','uw':"who'd"}
FS=16000; N=400; H=160
def melfb(nf=24, fmax=5500):
    m=lambda f:2595*np.log10(1+f/700); im=lambda x:700*(10**(x/2595)-1)
    pts=im(np.linspace(m(100),m(fmax),nf+2)); f=np.fft.rfftfreq(512,1/FS)
    fb=np.zeros((nf,len(f)))
    for i in range(nf):
        a,b,c=pts[i:i+3]; fb[i]=np.clip(np.minimum((f-a)/(b-a),(c-f)/(c-b)),0,None)
    return fb
FB=melfb()
def load(p):
    with wave.open(p) as w: fs=w.getframerate(); ch=w.getnchannels(); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(float)[::ch]
    g=gcd(FS,fs); return resample_poly(x,FS//g,fs//g)
def feats(p):
    x=load(p); x=np.append(x[0],x[1:]-0.97*x[:-1]); w=np.hamming(N)
    fr=np.array([x[i:i+N]*w for i in range(0,len(x)-N,H)])
    S=np.abs(np.fft.rfft(fr,512,axis=1))**2
    e=10*np.log10(S.sum(1)+1e-9)
    low=10*np.log10(S[:,:int(1000/FS*512)].sum(1)+1e-9)
    v=np.where((e>e.max()-15)&(low>e-6))[0]
    if len(v)<3: v=np.where(e>e.max()-15)[0]
    a,b=v[0],v[-1]+1
    L=np.log(S@FB.T+1e-3)
    out=[]
    for s0,s1 in [(0.15,0.35),(0.4,0.6),(0.65,0.85)]:
        i0=a+int((b-a)*s0); i1=max(i0+1,a+int((b-a)*s1))
        out.append(dct(L[i0:i1].mean(0),norm='ortho')[1:13])
    dur=(b-a)*H/FS
    return np.concatenate(out+[[np.log(dur)*3]])
REAL=sys.argv[1]
cache=os.path.join(REAL,'real-feats.pkl')
if os.path.exists(cache): X,y,spk=pickle.load(open(cache,'rb'))
else:
    X=[];y=[];spk=[]
    for d in ['men','women']:
        for f in sorted(glob.glob(os.path.join(REAL,d,'*.wav'))):
            b=os.path.basename(f)
            try: X.append(feats(f)); y.append(W[b[3:5]]); spk.append(b[:3])
            except Exception as ex: pass
    X=np.array(X); y=np.array(y); spk=np.array(spk); pickle.dump((X,y,spk),open(cache,'wb'))
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA
from sklearn.model_selection import GroupKFold, cross_val_score
clf=LDA(solver='lsqr',shrinkage='auto')
if '--cv' in sys.argv:
    print('real speakers, 5-fold by speaker: %.0f%%'%(100*cross_val_score(clf,X,y,groups=spk,cv=GroupKFold(5)).mean()))
clf.fit(X,y)
for d in [a for a in sys.argv[2:] if not a.startswith('-')]:
    M=json.load(open(d+'/manifest.json'))
    res={}
    for m in M:
        if m['list']!='vowels': continue
        p=clf.predict([feats(m['file'])])[0]
        r=res.setdefault(m['engine'],[0,0,[]]); r[1]+=1
        if p==m['word']: r[0]+=1
        else: r[2].append('%s>%s'%(m['word'],p))
    for e,(c,n,conf) in sorted(res.items()): print(d.split('/')[-1], e, '%d/%d'%(c,n), ' '.join(sorted(set(conf))) if '-v' in os.environ.get('V','') else '')
