import json,numpy as np,os,sys
b=json.load(open('runs/base/mos.json'))
rng=np.random.default_rng(0); idx=rng.integers(0,50,(2000,50))
for r in sys.argv[1:]:
    if not os.path.exists(f'runs/{r}/mos.json'): continue
    m=json.load(open(f'runs/{r}/mos.json'))
    out=[]
    for v in m:
        d=np.array(m[v])-np.array(b[v]); out.append(f'{v} {d.mean():+.4f}±{d[idx].mean(1).std():.4f} ({d.mean()/d[idx].mean(1).std():+.1f} SE)')
    print(r, ' | '.join(out))
