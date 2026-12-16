# Formant bandwidths and spectral dynamics on vowels: dyn.py FMAX dir...
import json, sys, os, numpy as np, parselmouth
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
fmax=float(sys.argv[1])
def mel_frames(x, fs):
    import scipy.signal as ss
    f,t,S=ss.stft(x,fs,nperseg=400,noverlap=240); P=np.abs(S)**2
    # 24 mel bands to 7.6 kHz
    mel=lambda h:2595*np.log10(1+h/700); imel=lambda m:700*(10**(m/2595)-1)
    e=imel(np.linspace(mel(80),mel(7600),26)); M=np.zeros((24,len(f)))
    for i in range(24):
        l,c,r=e[i],e[i+1],e[i+2]; M[i]=np.clip(np.minimum((f-l)/(c-l),(r-f)/(r-c)),0,None)
    return t, 10*np.log10(M@P+1e-10)
for d in sys.argv[2:]:
    B=[];BV=[];FV=[];D=[];DB=[]
    for r in json.load(open(os.path.join(d,'ann.json'))):
        snd=parselmouth.Sound(os.path.join(d,r['wav']))
        if snd.sampling_frequency>16000: snd=snd.resample(16000)
        fm=snd.to_formant_burg(0.005,5,fmax,0.025,50)
        x=snd.values[0]; t,L=mel_frames(x,16000)
        for p in r['phones']:
            if p['p'] not in VOW: continue
            a,b=p['t0'],p['t1']
            if b-a<0.05: continue
            ts=np.linspace(a+0.2*(b-a),b-0.2*(b-a),7)
            bw=np.array([[fm.get_bandwidth_at_time(j,tt) for j in (1,2,3)] for tt in ts])
            ff=np.array([[fm.get_value_at_time(j,tt) for j in (1,2,3)] for tt in ts])
            if p['stress']==1: B.append(np.nanmedian(bw,0)); BV.append(np.nanstd(np.log(bw),0))
            # formant motion: mean |dF|/dt over whole vowel in Hz/ms (10..90%)
            ts2=np.linspace(a+0.1*(b-a),b-0.1*(b-a),9); f2=np.array([fm.get_value_at_time(2,tt) for tt in ts2])
            FV.append(np.nanmean(np.abs(np.diff(f2)))/((ts2[1]-ts2[0])*1000))
            m=(t>=a)&(t<b)
            if m.sum()>3:
                dl=np.abs(np.diff(L[:,m],axis=1)).mean(1); D.append(dl)
    B=np.array(B);BV=np.array(BV);D=np.array(D)
    print('%-12s B1-3 %s  logBW sd %s  F2 speed %.2f Hz/ms  dMel(lo,mid,hi) %s n=%d'%(d[-12:],np.round(np.nanmedian(B,0)),np.round(np.nanmedian(BV,0),2),np.nanmedian(FV),np.round([D[:,:8].mean(),D[:,8:16].mean(),D[:,16:].mean()],2),len(B)))
