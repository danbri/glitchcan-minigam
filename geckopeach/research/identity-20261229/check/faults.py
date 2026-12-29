"""Faults of the sweep: clicks, whistles, loudness, loudness between voiced parts, cepstral peak (hoarse), share of voiced frames."""
import sys,glob,os,json,re,subprocess,numpy as np,soundfile as sf,parselmouth as pm
from parselmouth.praat import call
from concurrent.futures import ProcessPoolExecutor
def clicks(x,W=192):
    top=np.abs(x).max(); d=np.zeros(len(x)); d[2:]=np.abs(x[2:]-2*x[1:-1]+x[:-2]); last=-W; n=0
    for i in np.flatnonzero(d>.03*top):
        if W<=i<len(x)-W and i>last+W and d[i]>5*max(d[i-W:i-4].max(),d[i+5:i+W].max()): n+=1; last=i
    return n
def one(f):
    x,fs=sf.read(f); x=x.astype(float); o={'f':f}; o['bad']=int((~np.isfinite(x)).sum()); o['peak']=abs(x).max(); o['clicks']=clicks(x)
    e=subprocess.run(['ffmpeg','-nostats','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr.split('Summary:')[1]; o['lufs']=float(re.search(r'I:\s+(-?[\d.]+) LUFS',e)[1])
    # short loudness, 50 ms, spread over the loud part
    n=2400; r=10*np.log10(np.array([np.mean(x[i:i+n]**2) for i in range(0,len(x)-n,1200)])+1e-12); r=r[r>r.max()-25]; o['spread']=r.std(); o['jump']=abs(np.diff(r)).max()
    # whistles: frames of 43 ms; a line >= 22 dB over the median of +-600 Hz, that is no harmonic (over 1.2 kHz), stays for 4 or more frames within 1.5 %
    s=pm.Sound(x,fs); hi=500.; P=s.to_pitch_ac(.01,55.,15,False,.03,.45,.01,.35,.14,hi); f0=P.selected_array['frequency']; tp=P.xs()
    N=4096;h=1024; fr=np.fft.rfftfreq(N,1/fs); w=np.hanning(N); run=[];wh=0; topE=None; S=[]
    for i in range(0,len(x)-N,h): S.append(20*np.log10(np.abs(np.fft.rfft(x[i:i+N]*w))+1e-9))
    S=np.array(S); K=int(600/(fs/N)); lo,up=int(1200/(fs/N)),int(16000/(fs/N)); loud=S.max(); prev=None;c=0
    for j,q in enumerate(S):
        t=(j*h+N/2)/fs; z=f0[np.argmin(abs(tp-t))]; b=[]
        for k in lo+np.argpartition(-q[lo:up],8)[:8]:
            if q[k]<loud-60 or q[k]<q[k-1] or q[k]<q[k+1]: continue
            if q[k]-np.median(q[max(0,k-K):k+K])<22: continue
            if z>0 and abs(fr[k]/z-round(fr[k]/z))*z<25: continue
            b.append(fr[k])
        if prev is not None and b and prev and min(abs(a-c2)/a for a in b for c2 in prev)<.015: c+=1
        else: c=0
        if c==3: wh+=1
        prev=b
    o['whistle']=wh
    g=call(s,'To PowerCepstrogram',60,.002,5000,50); o['cpps']=call(g,'Get CPPS',True,.02,.0005,60,400,.05,'parabolic',.001,.05,'Straight','Least squares')
    v=f0[f0>0]; o['voiced']=(f0>0).mean(); o['f0']=float(np.median(v)) if len(v) else 0; o['f095']=float(np.percentile(v,95)) if len(v) else 0
    H=s.to_harmonicity_ac(.01,60.,.1,1.); hv=H.values[H.values>-100]; o['hnr']=float(np.median(hv))
    return o
if __name__=='__main__':
    F=sorted(sum([glob.glob(a+'/*.wav') for a in sys.argv[2:]],[]))
    with ProcessPoolExecutor(3) as ex: R=list(ex.map(one,F,chunksize=4))
    json.dump(R,open(sys.argv[1],'w'),default=float)
    G={}
    for r in R: G.setdefault(os.path.basename(os.path.dirname(r['f'])),[]).append(r)
    print('%-26s'%'','bad clicks whist peak  lufs  spread jump  cpps  hnr  f0  f95 voiced')
    for g,L in G.items(): m=lambda k:np.mean([r[k] for r in L]); s=lambda k:sum(r[k] for r in L); print('%-26s %3d %3d %4d  %.2f %6.1f %5.1f %5.1f %5.1f %5.1f %4.0f %4.0f %.2f'%(g,s('bad'),s('clicks'),s('whistle'),max(r['peak'] for r in L),m('lufs'),m('spread'),m('jump'),m('cpps'),m('hnr'),m('f0'),m('f095'),m('voiced')))
