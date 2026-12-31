"""Loudness of sounds of say.mjs, dB: mean of the voice, loudest place.   python3 level.py <folder> <person,person> <texts.json>"""
import sys,json,glob,os,numpy as np,soundfile as sf
from scipy.signal import butter,sosfiltfilt
def level(x,sr): # dB of the loudest 0.1 s windows; and the mean over voice
    x=sosfiltfilt(butter(2,[60,min(7000,sr*.45)],'bandpass',fs=sr,output='sos'),x); w=np.ones(int(.05*sr))/int(.05*sr); e=10*np.log10(np.convolve(x**2,w,'same')[::int(.01*sr)]+1e-12); on=e>e.max()-25; return 10*np.log10(np.mean(10**(e[on]/10))),e.max()
if __name__=='__main__':
    d,forms,texts=sys.argv[1:4]; T=json.load(open(texts)); R={}
    for f in forms.split(','):
        for i in T: R[f,i]=np.mean([level(*sf.read(g)) for g in sorted(glob.glob(f'{d}/{f}/*/{i}.wav'))],0)
    for i,t in T.items(): print(f'{t[:34]:36s}',*['%6.1f %6.1f |'%tuple(R[f,i]) for f in forms.split(',')])
