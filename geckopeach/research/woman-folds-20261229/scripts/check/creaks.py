"""How much louder is a pulse of a creak than the voice just before it, dB (largest 20 ms peak against the 40 ms before)? Columns: creak, air in the same place, af_heart in her last voiced sound.
  python3 creaks.py <folder with heart/ air/ creak/>       Texts that end in S, Z, T also count the hiss after the creak: look at the middle value."""
import soundfile as sf,glob,os,json,numpy as np,sys
D=sys.argv[1]+'/'; R=[];env=lambda x,fs:np.array([abs(x[k:k+int(.02*fs)]).max() for k in range(0,len(x)-int(.02*fs),int(.005*fs))])
def rise(e,a,b): # largest rise of the 20 ms peak over the largest of the 40 ms before it
    r=[20*np.log10(e[k]/(max(e[max(0,k-12):k-4])+1e-9)) for k in range(a,b) if k>12]; return max(r) if r else np.nan
for f in sorted(glob.glob(D+'air/*.wav')):
    i=os.path.basename(f)[:-4];a,fs=sf.read(f);c,_=sf.read(D+'creak/'+i+'.wav');n=min(len(a),len(c));d=np.flatnonzero(abs(a[:n]-c[:n])>1e-4)
    if len(d):
        k0,k1=int(d[0]/fs/.005)-2,int(d[-1]/fs/.005); P=json.load(open(D+'creak/'+i+'.json'));h,fh=sf.read(D+'heart/'+i+'.wav') if os.path.exists(D+'heart/'+i+'.wav') else (None,0)
        o=[i,rise(env(c,fs),k0,k1),rise(env(a,fs),k0,k1)]
        if h is not None:
            Q=json.load(open(D+'heart/'+i+'.json'));V=[q for q in Q if q['p'] in 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW M N NG L R W Y'.split()];e=V[-1]['t1'];o.append(rise(env(h,fh),int((max(e-.2,V[-1]['t0']+.03))/.005),int((e-.01)/.005)))
        R.append(o)
for r in sorted(R,key=lambda r:-r[1])[:14]: print(r[0],*['%5.1f'%v for v in r[1:]])
A=np.array([r[1:] for r in R],float);print(len(R),'middle',np.nanmedian(A,0).round(1),'90%',np.nanpercentile(A,90,0).round(1))
