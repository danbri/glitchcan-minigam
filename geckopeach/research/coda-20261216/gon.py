import sys, os, json, numpy as np
sys.path.insert(0, '/home/user/glitchcan-minigam/.claude/worktrees/agent-ac8f814e0409a55bc/geckopeach/tools')
import obstruents as O
from scipy.signal import butter, sosfilt
FS=16000; BANDS=[(60,500),(500,1000),(1000,2000),(2000,3000),(3000,4000),(4000,7800)]
BP=[butter(4,[a,b],'bandpass',fs=FS,output='sos') for a,b in BANDS]; HP=butter(4,1000,'highpass',fs=FS,output='sos')
def pw(y,a,b):
    s=y[max(0,int(a*FS)):int(b*FS)]; return float(np.mean(s**2))+1e-14
ph_=sys.argv[1]
for d in sys.argv[2:]:
    rows=[]
    for r in json.load(open(d+'/ref.json')):
        ph=r['phones']; x=O.load(os.path.join(d,r['wav'])); xb=[sosfilt(s,x) for s in BP]; xh=sosfilt(HP,x)
        for i,p in enumerate(ph):
            if p['p']!=ph_ or i+1>=len(ph): continue
            nx=ph[i+1]
            if nx.get('word')!=p.get('word'): continue
            v=next((ph[j] for j in (i+1,i+2) if j<len(ph) and ph[j]['p'] in O.VOWELS),None)
            if v is None: continue
            vd=v['t1']-v['t0']; a0,a1=v['t0']+0.2*vd,v['t1']-0.2*vd
            t=np.arange(p['t0']+0.3*(p['t1']-p['t0']), p['t1']+0.03, 0.001)
            e=np.array([10*np.log10(pw(xh,u,u+0.002)) for u in t])
            if len(e)<12: continue
            rise=np.array([e[q]-e[q-10:q].min() for q in range(10,len(e))]); q=int(np.argmax(rise)); rel=t[10+q]
            rows.append(([10*np.log10(pw(y,rel,rel+0.01)/pw(y,a0,a1)) for y in xb], nx['p']))
    for grp in ['L','R','back','front']:
        G=[b for b,n in rows if (n==grp if grp in 'LR' else (n in O.VOWELS and (n in ('IY','IH','EY','EH','AE'))==(grp=='front')))]
        if len(G)>=2: print(f'{os.path.basename(d):10s} {ph_} +{grp:5s} n={len(G):2d} ' + ' '.join(f'{x:6.1f}' for x in np.median(G,0)), '  (bands 0-.5 .5-1 1-2 2-3 3-4 4-8 kHz re vowel)')
