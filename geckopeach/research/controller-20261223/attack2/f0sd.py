import glob,sys,numpy as np,parselmouth
for d in sys.argv[1:]:
    s=[];h=[]
    for f in sorted(glob.glob(d+'/*.wav')):
        x=parselmouth.Sound(f); p=x.to_pitch(.01,60,300).selected_array['frequency']; p=p[p>0]; p=p[(p>.6*np.median(p))&(p<1.6*np.median(p))]; s.append(12*np.std(np.log2(p)))
    print(d[-22:],'pitch SD, semitones: %.2f +- %.2f'%(np.mean(s),np.std(s,ddof=1)/len(s)**.5))
