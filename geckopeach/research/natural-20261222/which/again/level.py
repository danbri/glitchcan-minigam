import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from lib import *
import re, parselmouth; from parselmouth.praat import call
SY=lambda t: sum(max(1,len(re.findall(r'[aeiouy]+',re.sub(r'e\b','',w)))) for w in re.findall(r"[a-z']+",t.lower()))
print('clip  LUFS  maxM  rms  peak | floor dB (10th pct of 20ms in speech, re loud) | 95%-rolloff kHz, >5k dB | syll/s | f0 med p10 p90 st | jitter% shimmer% hnr cpp | hf step | bytes')
for k in P:
    x=mp3(k); f,j=C[k]; e=subprocess.run(['ffmpeg','-nostats','-i',G+'which/clips/'+f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    I=float(re.search(r'Summary:.*?I:\s+(-?[\d.]+)',e,re.S)[1]); M=max(float(v) for v in re.findall(r'M:\s*(-?[\d.]+)',e))
    a=np.where(np.abs(x)>1e-4)[0]; y=x[a[0]:a[-1]]; fr=np.array([10*np.log10(np.mean(y[i:i+960]**2)+1e-14) for i in range(0,len(y)-960,480)]); lo=np.percentile(fr,90)
    Y=np.abs(np.fft.rfft(y))**2; q=np.fft.rfftfreq(len(y),1/48000); cs=np.cumsum(Y)/Y.sum(); ro=q[np.searchsorted(cs,.95)]/1000; hf=10*np.log10(Y[(q>5000)&(q<7300)].sum()/Y.sum()); ab=10*np.log10(Y[q>7600].sum()/Y.sum()); lw=10*np.log10(Y[(q<60)].sum()/Y.sum())
    s=parselmouth.Sound(y,48000); p=s.to_pitch_ac(.005,60,pitch_ceiling=320); v=p.selected_array['frequency']; v=v[v>0]; md_=np.median(v); st=12*np.log2(np.percentile(v,[10,90])/md_)
    pp=call([s,p],'To PointProcess (cc)'); ji=100*call(pp,'Get jitter (local)',0,0,.0001,.02,1.3); sh=100*call([s,pp],'Get shimmer (local)',0,0,.0001,.02,1.3,1.6); h=s.to_harmonicity_cc(.01,75,.1,1.).values; h=h[h>-100].mean()
    cp=call(call(s,'To PowerCepstrogram',60,.002,5000,50),'Get CPPS',True,.02,.0005,60,330,.05,'parabolic',.001,0,'Straight','Robust')
    print('%-4s %6.1f %6.1f %6.1f %5.1f | %5.1f min %5.1f | %4.1f %6.1f over7.6k %5.0f under60 %4.0f | %4.1f | %5.1f %5.1f %5.1f | %4.1f %5.1f %5.1f %5.1f | %d'%(k,I,M,10*np.log10(np.mean(y**2)),20*np.log10(np.abs(x).max()),np.percentile(fr,10)-lo,np.percentile(fr,1)-lo,ro,hf,ab,lw,SY(P[k]['text'])/j['speech'],md_,*st,ji,sh,h,cp,os.path.getsize(G+'which/clips/'+f)),flush=True)
