import sys, os, numpy as np, soundfile as sf, scipy.signal as ss
bands=[(0,500),(500,1000),(1000,2000),(2000,3000),(3000,4000),(4000,8000)]
for d in sys.argv[1:]:
    for v in ['man','woman']:
        P=0
        for i in range(50):
            x,fs=sf.read(f'{d}/{v}-{i:02d}.flac'); f,p=ss.welch(x,fs,nperseg=512); P=P+p/np.sum(p)
        print(os.path.basename(d),v,' '.join(f'{10*np.log10(P[(f>=a)&(f<b)].sum()/P.sum()):6.1f}' for a,b in bands))
