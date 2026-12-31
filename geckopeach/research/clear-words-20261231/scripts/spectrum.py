"""Mean spectrum of the texts, 24 bands, dB against the teacher, after norm.py; in brackets the spread over the sentences of the difference to `now`.   python3 spectrum.py <folder of say.mjs> teacher now [names]"""
import sys,glob,os,numpy as np,soundfile as sf; sys.path.insert(0,'/home/user/wt-clear/geckopeach/research/natural-20261222/ear/scripts'); from norm import norm
mel=lambda f:2595*np.log10(1+f/700); C=np.linspace(mel(60),mel(7600),24); hz=700*(10**(C/2595)-1)
def B(x): P=np.abs(np.fft.rfft(x))**2; m=mel(np.fft.rfftfreq(len(x),1/16000)); return 10*np.log10(np.array([P[np.abs(m-c)<(C[1]-C[0])/2].sum()/len(x)**1+1e-9 for c in C]))
R={}
for n in sys.argv[2:]: R[n]=np.array([B(norm(*sf.read(f),1,floor=False)) for f in sorted(glob.glob(f'{sys.argv[1]}/{n}/5/*.wav'))])
print('%6s'%'Hz',*['%11s'%n for n in sys.argv[2:]])
for k in range(24): print('%6d'%hz[k],*['%5.1f (%3.1f)'%((R[n]-R['teacher'])[:,k].mean(),(R[n]-R['now'])[:,k].std()) for n in sys.argv[2:]])
