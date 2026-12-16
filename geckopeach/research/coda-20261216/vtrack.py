import sys, os, json, numpy as np, parselmouth
V=sys.argv[1]; NX=sys.argv[2]; fmax=float(sys.argv[3])
for d in sys.argv[4:]:
    rows=[]
    for r in json.load(open(d+'/ref.json')):
        ph=r['phones']; idx=[i for i,p in enumerate(ph) if p['p']==V and i+1<len(ph) and (NX=='*' or ph[i+1]['p']==NX)]
        if not idx: continue
        snd=parselmouth.Sound(os.path.join(d,r['wav'])); fm=snd.to_formant_burg(0.005,5,fmax,0.025,50)
        for i in idx:
            p=ph[i]; du=p['t1']-p['t0']
            rows.append([[fm.get_value_at_time(j,p['t0']+f*du) for j in (1,2,3)] for f in (0.2,0.5,0.8)]+[[du*1000]*3])
    A=np.array(rows,float)
    if len(A)<2: continue
    print(f'{os.path.basename(d):10s} {V}+{NX} n={len(A)} dur {np.nanmedian(A[:,3,0]):.0f} ms  F1-F3 at 20/50/80%: ' + ' | '.join(' '.join(f'{x:5.0f}' for x in np.nanmedian(A[:,k,:],0)) for k in range(3)))
