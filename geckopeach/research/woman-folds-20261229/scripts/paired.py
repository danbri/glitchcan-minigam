"""Level of each stop and hiss less that of af_heart in the same place of the same text, dB, middle value: 0.6 to 7.5 kHz (three bands), and the loudest 8 ms.
  python3 paired.py <folder of af_heart (heart.py)> <folders of our forms (say.mjs) ...>       "+": a vowel, L, R, W or Y comes after it; "-": not"""
import sys,glob,json,os,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import sounds as S, soundfile as sf
from scipy.signal import resample_poly,sosfiltfilt
def lev(d,late):
    A={}; ref=[]
    F=sorted(glob.glob(d+'/*.wav')); X={}
    for f in F:
        x,fs=sf.read(f); x=resample_poly(x,16000,fs) if fs!=16000 else x; P=json.load(open(f[:-3]+'json')); X[os.path.basename(f)[:-4]]=(x,P); ref+= [x[int((q['t0']+late)*16000):int((q['t1']+late)*16000)]**2 for q in P if q['p'] in S.V]
    r=10*np.log10(np.concatenate(ref).mean())
    for i,(x,P) in X.items():
        y={k:sosfiltfilt(s,x)**2 for k,s in S.S.items()}; w=np.convolve(y['all'],np.ones(128)/128,'same')
        A[i]=[(q['p'],[10*np.log10(y[k][s].mean()+1e-12)-r for k in S.S]+[10*np.log10(w[s].max()+1e-12)-r],(P[n+1]['p'] if n+1<len(P) and P[n+1]['t0']-q['t1']<.03 else '_')) for n,q in enumerate(P) for s in [slice(int((q['t0']+late)*16000),max(int((q['t0']+late)*16000)+80,int((q['t1']+late+.01)*16000)))]]
    return A
h=lev(sys.argv[1],0.); 
for d in sys.argv[2:]:
    a=lev(d,.011); G={}; bad=0
    for i in a:
        if i not in h: continue
        u,v=a[i],h[i]
        if [q[0] for q in u]!=[q[0] for q in v]: 
            import difflib; m=difflib.SequenceMatcher(None,[q[0] for q in v],[q[0] for q in u],autojunk=False).get_matching_blocks(); pr=[(u[b.b+z],v[b.a+z]) for b in m for z in range(b.size)]; bad+=1
        else: pr=list(zip(u,v))
        for p,q in pr:
            on = p[2] in S.V or p[2] in ('L','R','W','Y'); k=p[0]
            if k in S.K: G.setdefault(k,[]).append(np.array(p[1])-q[1]); 
            if k in ('P','T','K','B','D','G'): G.setdefault(k+('+' if on else '-'),[]).append(np.array(p[1])-q[1])
    print(d.split('/')[-1],'texts with other sounds',bad); print('   ours less hers: mean (0.6-1.5 1.5-3.5 3.5-7.5) top'); print('  '+'\n  '.join('%-3s n %3d %5.1f (%5.1f %5.1f %5.1f) top %5.1f'%(k,len(G[k]),*np.median(np.array(G[k]),0)) for k in [p+z for p in 'PTKBDG' for z in ('','+','-')]+S.K[6:] if k in G)); m=[np.median(np.array(G[p])[:,0]) for p in 'PTKBDG' if p in G]; print('  stops: mean %.1f, worst %.1f'%(np.mean(m),max(m,key=abs)))
