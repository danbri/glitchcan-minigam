# (copy of research/prosody2-20261216/cmp4.py, NSENT=150 by default; adds the paired-bootstrap SE of the mean over the
#  judge-condition cells, same draws for every cell, so 'mean flat within noise' can be read as mean <= 2 SE)
# Four-judge rule: B - A per judge x voice x cond, paired bootstrap SE over sentences; UTMOS22.
#   python3 -I cmp4.py A B [SET=all|heldout] [VOICES=man,woman]
import sys, os, json, numpy as np
R = os.environ.get('REPO', os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')))
sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise, edits
J = ['whisper-small', 'parakeet-tdt', 'moonshine-base', 'hubert-large']
A, B = sys.argv[1], sys.argv[2]
sel = list(range(20, 50)) if os.environ.get('SET') == 'heldout' else list(range(int(os.environ.get('NSENT', 150))))
voices = os.environ.get('VOICES', 'man,woman').split(',')
def ev(d, j, v, c):
    p = os.path.join(d, f'hyp-{j}.json')
    if not os.path.exists(p): return None
    M = json.load(open(os.path.join(d, 'manifest.json'))); H = json.load(open(p))
    if v not in H: return None
    S = [M['sentences'][i] for i in sel]; h = [H[v][c][i] for i in sel]
    e = np.array([edits(normalise(r), normalise(x)) for r, x in zip(S, h)], float)
    n = np.array([len(normalise(r)) for r in S], float); return e, n
rng = np.random.default_rng(0); N = len(sel); idx = rng.integers(0, N, (2000, N))
out = {}
for v in voices:
    diffs = []; ok = True; rows = []; boots = []
    for j in J:
        for c in ['clean', 'tel']:
            a, b = ev(A, j, v, c), ev(B, j, v, c)
            if a is None or b is None: rows.append(f'{j[:8]:8s} {c:5s} missing'); continue
            (e, n), (e2, _) = a, b
            wa, wb = 100 * e.sum() / n.sum(), 100 * e2.sum() / n.sum()
            se = (100 * (e2[idx].sum(1) - e[idx].sum(1)) / n[idx].sum(1)).std()
            boots.append(100 * (e2[idx].sum(1) - e[idx].sum(1)) / n[idx].sum(1)); diffs.append(wb - wa); bad = (wb - wa) > 2 * se; ok &= not bad
            rows.append(f'{j[:8]:8s} {c:5s} {wa:5.1f} -> {wb:5.1f}  {wb-wa:+5.1f} ± {se:.1f}' + ('  WORSE>2SE' if bad else ''))
            out[f'{v}|{j}|{c}'] = [round(wa, 2), round(wb, 2), round(wb - wa, 2), round(se, 2)]
    ma = mb = None
    try:
        ma = np.array(json.load(open(os.path.join(A, 'mos.json')))[v])[sel]; mb = np.array(json.load(open(os.path.join(B, 'mos.json')))[v])[sel]
        dm = mb - ma; mse = dm[idx].mean(1).std()
        mos = f'UTMOS22 {ma.mean():.3f} -> {mb.mean():.3f} ({dm.mean():+.3f} ± {mse:.3f})' + ('  DROP>2SE' if dm.mean() < -2 * mse else '')
        out[f'{v}|utmos22'] = [round(ma.mean(), 3), round(mb.mean(), 3), round(dm.mean(), 3), round(mse, 3)]
    except Exception as ex: mos = f'UTMOS22 missing'
    mse = np.mean(boots, 0).std() if boots else float('nan')
    out[f'{v}|mean'] = [round(float(np.mean(diffs)), 2) if diffs else None, round(float(mse), 2), len(diffs)]
    print(f'== {v}  mean {np.mean(diffs) if diffs else float("nan"):+.2f} ± {mse:.2f} ({len(diffs)} cells)  cells {"pass" if ok else "FAIL"}  {mos}')
    for r in rows: print('  ' + r)
if os.environ.get('JSON'): json.dump(out, open(os.environ['JSON'], 'w'), indent=1)
