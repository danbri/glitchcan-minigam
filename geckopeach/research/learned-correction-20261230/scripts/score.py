"""Opinion of folders of apply.py.   python3 score.py <scores.json> <u,q,d: UTMOS22, NISQA-TTS, DNSMOS> <name>=<folder with <noise>/<id>.wav> ...      then   python3 score.py <scores.json> table <teacher> <now> [names]
All sounds go through ear/scripts/norm.py with one seed for each noise. In scores.json: name -> id -> measure -> list over the noises. What is there is not made again."""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); R0 = H + '/../../part-of-the-engine-20261230/scripts'; sys.path[:0] = [R0]
import numpy as np
f, what = sys.argv[1:3]; J = json.load(open(f)) if os.path.exists(f) else {}
if what != 'table':
    from judges import Utmos, Nisqa; from norm import norm; import soundfile as sf; M = {k: dict(u=Utmos, q=Nisqa)[k]() for k in what.split(',') if k in 'uq'}
    if 'd' in what.split(','): from harness import mos; DN = [mos.get(k, threads=2) for k in ('dnsmos-p808', 'dnsmos-ovrl')]
    for a in sys.argv[3:]:
        name, d = a.split('=', 1); S = sorted(os.listdir(d)); ids = sorted(x[:-4] for x in os.listdir(f'{d}/{S[0]}') if x.endswith('.wav')); o = J.setdefault(name, {})
        for i in ids:
            r = o.setdefault(i, {}); need = [k for k in M if k not in r]
            if not need and ('d' not in what.split(',') or 'p808' in r): continue
            X = [norm(*sf.read(f'{d}/{s}/{i}.wav'), int(s)) for s in S]; n = min(map(len, X)); X = [x[:n] for x in X]
            for k in need: r[k] = [round(float(v), 4) for v in M[k](np.stack(X))]
            if 'd' in what.split(',') and 'p808' not in r: r['p808'], r['ovrl'] = ([round(float(m.score(x)), 4) for x in X] for m in DN)
        json.dump(J, open(f, 'w')); print(name, {k: round(float(np.mean([np.mean(v[k]) for v in o.values()])), 3) for k in next(iter(o.values()))}, flush=True)
else:
    T, O = sys.argv[3:5]; names = sys.argv[5:] or [n for n in J if n not in (T, O)]; ids = sorted(set(J[T]) & set(J[O])); m = lambda n, k, i: np.mean(J[n][i][k]); rng = np.random.default_rng(0); L = rng.integers(0, len(ids), (4000, len(ids))); K = [k for k in ('u', 'q', 'p808', 'ovrl') if k in J[O][ids[0]]]; se = lambda d: d.std(ddof=1) / len(d) ** .5
    lo = {k: np.array([m(T, k, i) - m(O, k, i) for i in ids]) for k in K}; print('loss (teacher - now):', *('%s %+.3f (%.3f)' % (k, v.mean(), se(v)) for k, v in lo.items())); print('| arm | ' + ' | '.join(dict(u='UTMOS22', q='NISQA-TTS', p808='DNSMOS P.808', ovrl='DNSMOS overall')[k] for k in K) + ' | share UTMOS22 | share NISQA | mean share (16 to 84 %) |')
    for n in names:
        if not set(ids) <= set(J[n]): continue
        d = {k: np.array([m(n, k, i) - m(O, k, i) for i in ids]) for k in K if k in J[n][ids[0]]}; s = [d[k].mean() / lo[k].mean() for k in 'uq']; b = np.mean([d[k][L].mean(1) / lo[k][L].mean(1) for k in 'uq'], 0); print(f'| {n} | ' + ' | '.join('%+.3f (%.3f)' % (v.mean(), se(v)) for v in d.values()) + ' | %.2f | %.2f | **%.2f** (%.2f to %.2f) |' % (*s, np.mean(s), *np.percentile(b, [16, 84])))
