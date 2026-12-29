"""Vowel starts and single T by the sound before, ours less hers. 
  python3 starts.py <folder of af_heart> <folders of our forms ...>
Level 1-6 kHz in t0-10..t0+35 ms against vowels, dB; T- mean by sound before"""
import sys; A=sys.argv[1:]
import single as S,glob,os,json,difflib,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfiltfilt
so=butter(4,(1000,6000),'band',fs=24000,output='sos')
def cl(p): return 'H' if p=='HH' else 'ptk' if p in('P','T','K','CH') else 'hiss' if p in('S','F','SH','TH') else 'none' if p is None else 'bdg..' if p in ('B','D','G','JH','Z','V','DH','ZH') else 'voice'
def load(f,late):
    x,fs=sf.read(f);x=resample_poly(x,24000,fs) if fs!=24000 else x;fs=24000;P=json.load(open(f[:-3]+'json'));y=sosfiltfilt(so,x)**2;k=S.kw(x);c=lambda z,a,b:z[max(0,int((a+late)*fs)):max(int((a+late)*fs)+100,int((b+late)*fs))]
    r=np.concatenate([x[int((q['t0']+late)*fs):int((q['t1']+late)*fs)]**2 for q in P if q['p'] in S.V]).mean();rk=np.concatenate([k[int((q['t0']+late)*fs):int((q['t1']+late)*fs)]**2 for q in P if q['p'] in S.V]).mean();O=[]
    for i,q in enumerate(P):
        pr=P[i-1]['p'] if i and q['t0']-P[i-1]['t1']<.03 else None;nx=P[i+1] if i+1<len(P) and P[i+1]['t0']-q['t1']<.03 else None
        if q['p'] in S.V: v=('start '+cl(pr),S.dB(c(y,q['t0']-.01,q['t0']+.035).mean()/r))
        elif q['p'] in 'PTKD' and not(nx and nx['p'] in S.ON): v=(q['p']+'- after '+('vowel' if pr in S.ON else 'nose' if pr in('N','M','NG') else 'hiss' if pr in ('S','F','SH','TH') else 'stop' if pr else 'none')+(' end' if nx is None else ''),S.dB((c(k,q['t0'],q['t1']+.01)**2).mean()/rk))
        else: v=(None,0)
        O.append((q['p'],*v))
    return O
G={}
for d in A[1:]:
    for f in sorted(glob.glob(d+'/*.wav')):
        u=load(f,.011);v=load(A[0]+'/'+os.path.basename(f),0.)
        for m in difflib.SequenceMatcher(None,[q[0] for q in v],[q[0] for q in u],autojunk=False).get_matching_blocks():
            for z in range(m.size):
                p,q=u[m.b+z],v[m.a+z]
                if p[1]: G.setdefault(p[1],{}).setdefault(d,[]).append(p[2]-q[2])
for k in sorted(G):
    print('%-20s n %3d '%(k,len(next(iter(G[k].values())))),' | '.join('%5.1f (95%% %5.1f)'%(np.mean(v),np.percentile(v,95)) for v in G[k].values()))
