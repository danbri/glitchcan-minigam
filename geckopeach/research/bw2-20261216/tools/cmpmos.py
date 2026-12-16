# cmpmos.py A B [B2 ...] : UTMOS22 and DNSMOS SIG/OVRL, B - A paired over sentences (bootstrap SE, 2000 draws); SET=heldout -> 20..49
import sys, os, json, numpy as np
A = sys.argv[1]
sel = list(range(20, 50)) if os.environ.get('SET') == 'heldout' else list(range(50))
rng = np.random.default_rng(0); idx = rng.integers(0, len(sel), (2000, len(sel)))
def d(a, b): x = np.array(b)[sel] - np.array(a)[sel]; return f'{np.array(b)[sel].mean():.3f} {x.mean():+.3f}±{x[idx].mean(1).std():.3f}'
ma = json.load(open(os.path.join(A, 'mos.json')))
da = json.load(open(os.path.join(A, 'dnsmos.json'))) if os.path.exists(os.path.join(A, 'dnsmos.json')) else None
for B in sys.argv[2:]:
    mb = json.load(open(os.path.join(B, 'mos.json'))); out = [os.path.basename(B.rstrip('/'))]
    for v in mb:
        if v not in ma: continue
        s = f'{v}: UTMOS {np.array(ma[v])[sel].mean():.3f}->{d(ma[v], mb[v])}'
        if da and os.path.exists(os.path.join(B, 'dnsmos.json')):
            db = json.load(open(os.path.join(B, 'dnsmos.json')))
            for k in ['dnsmos-sig', 'dnsmos-ovrl']: s += f' {k[7:]} ' + d([r[k] for r in da[v]], [r[k] for r in db[v]])
        out.append(s)
    print('  '.join(out))
