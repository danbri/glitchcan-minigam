"""Level of S, Z and SH against the vowels (dB, middle value), 1 to 7.5 kHz for all voices, so that real readers recorded at 16 kHz can be compared.
  python3 hiss.py <folder with one folder of wav and json for each voice (say.mjs, heart.py)> <voices ...>      slt and clb are added"""
import json,glob,sys,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfiltfilt
V=set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split());D='/home/user/wt-diff-dl/r3spk/';A={}
hp=butter(6,[1000,7500],'bp',fs=16000,output='sos')
def add(n,f,ph,late):
    x,fs=sf.read(f);x=resample_poly(x,16000,fs) if fs!=16000 else x;h=sosfiltfilt(hp,x);c=lambda y,a,b:y[int((a+late)*16000):int((b+late)*16000)]
    ph=[(q['p'],q['t0'],q['t1']) if isinstance(q,dict) else tuple(q[:3]) for q in ph];v=np.concatenate([c(x,a,b) for p,a,b in ph if p in V]);r=10*np.log10((v**2).mean())
    for p,a,b in ph:
        if p in('S','SH','Z') and b-a>.03: A.setdefault((n,p),[]).append(10*np.log10((c(h,a,b)**2).mean()+1e-12)-r)
for s in('slt','clb'):
    for r in json.load(open(D+s+'/ref/ref.json'))[::8]: add(s,D+s+'/wav/'+r['wav'],r['phones'],0.)
for n in sys.argv[2:]:
    for f in glob.glob(f'{sys.argv[1]}/{n}/*.wav'): add(n,f,json.load(open(f[:-3]+'json')),0. if n=='heart' else .011)
for n in dict.fromkeys(k[0] for k in A): print('%-8s'%n,' '.join('%s %.1f (%d)'%(p,np.median(A[n,p]),len(A[n,p])) for p in('S','Z','SH')),' SH over S %.1f'%(np.median(A[n,'SH'])-np.median(A[n,'S'])))
