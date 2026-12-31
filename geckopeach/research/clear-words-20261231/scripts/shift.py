"""Check of the hiss measure: the same level with the times of the sounds moved by -40 to 40 ms; right times have the most at 0.   python3 shift.py (in the scratch folder with a/, b/, k24/, k-a.pkl, k-b.pkl)"""
import pickle,json,sys,numpy as np,soundfile as sf
from scipy.signal import resample_poly
H={'S','SH','F','TH'}
def p(x,a,b):
    n=max(b-a,480); a=(a+b-n)//2
    if a<0 or a+n>len(x): return None
    y=x[a:a+n]*np.hanning(n); X=np.abs(np.fft.rfft(y,8192))**2; f=np.fft.rfftfreq(8192,1/48000); return X[(f>=2500)&(f<7000)].sum()/n+1e-12
for t in 'ab':
    P=pickle.load(open(f'k-{t}.pkl','rb'))
    for name in('teacher','now','today'):
        o={}
        for i in P:
            if name=='teacher': x,fs=sf.read(f'k24/{i}.wav'); x=resample_poly(x,2,1); seg=list(zip(P[i]['p'],P[i]['t0'],P[i]['t1']))
            else: x,fs=sf.read(f'{t}/{name}48/{i}.wav'); seg=[s[:3] for s in json.load(open(f'{t}/times/{i}.json'))]
            e=np.sort((x[:len(x)//480*480].reshape(-1,480)**2).mean(1)); x=x/np.sqrt(e[len(e)//2:].mean())
            for q,a,b in seg:
                if q in H:
                    a,b=int(a*48000),int(b*48000); m=min(576,(b-a)//4)
                    for d in(-40,-20,-10,0,10,20,40):
                        v=p(x,a+m+d*48,b-m+d*48)
                        if v: o.setdefault(d,[]).append(10*np.log10(v))
        L=[s for i in P for s in [P[i]['t1'][k]-P[i]['t0'][k] for k in range(len(P[i]['p'])) if P[i]['p'][k] in H]]
        print(t,name.ljust(8),{d:round(float(np.mean(v)),1) for d,v in o.items()},'median',round(float(np.median(o[0])),1),'mean length ms',round(1000*np.mean(L)))
