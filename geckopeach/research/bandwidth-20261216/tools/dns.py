import sys, json, numpy as np
sys.path.insert(0,'/home/user/glitchcan-minigam/.claude/worktrees/agent-ac3af1483815f764d')
from geckopeach.harness import audio, mos
W=sys.argv[1]; out={}
for name in ['dnsmos-sig','dnsmos-ovrl']:
    m=mos.get(name,threads=2)
    for c in sys.argv[2:]:
        for v in ['man','woman']:
            s=[m.score(audio.load16k(f'{W}/{c}/s{i:02d}-{v}.wav')) for i in range(30)]
            out[f'{name}|{c}|{v}']=s
for name in ['dnsmos-sig','dnsmos-ovrl']:
    for v in ['man','woman']:
        a=np.array(out[f'{name}|{sys.argv[2]}|{v}']); b=np.array(out[f'{name}|{sys.argv[3]}|{v}'])
        d=b-a; rng=np.random.default_rng(1); se=d[rng.integers(0,30,(2000,30))].mean(1).std()
        print(name,v,'before %.2f after %.2f d %+.2f +- %.2f'%(a.mean(),b.mean(),d.mean(),se))
json.dump(out,open(W+'/dnsmos-%s-%s.json'%(sys.argv[2],sys.argv[3]),'w'))
