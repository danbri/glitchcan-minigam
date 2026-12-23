"""The independent check of the limits: 40 new sentences (a0001 to a0593, not in set A) of bdl, rms, clb, slt, in two sets of 20, and the same with half pitch movement (PSOLA).  python3 fresh.py <out dir>"""
import io, json, os, sys, numpy as np, pyarrow.parquet as pq, soundfile as sf, direct as D, limits as L, damage as X
W = sys.argv[1]; A = {x['id'] for x in json.load(open(D.H + '/../../natural-20261222/ear/sentences.json'))}; J = json.load(open(D.H + '/limits.json'))['measures']; pick = None
print('%-14s' % '' + ' '.join('%7s' % n for n in D.NAMES))
for s in ('bdl', 'rms', 'clb', 'slt'):
    R = {r['file'][:-4].split('-')[-1].split('_')[-1]: r for g in [pq.ParquetFile(f'/home/user/wt-diff-dl/r3spk/dl/{s}.parquet')] for k in range(g.num_row_groups) for r in g.read_row_group(k).to_pylist() if r['file'][:-4].split('-')[-1].split('_')[-1] < 'b'}
    if pick is None: c = sorted(i for i in R if i not in A); pick = [c[k] for k in np.random.default_rng(20261223).permutation(len(c))]
    I = [i for i in pick if i in R][:40]; T = {i: R[i]['text'] for i in I}
    for k in (0, 1):
        V = {}
        for w in ('rec', 'half'):
            d = f'{W}/{s}{k}-{w}'; os.makedirs(d, exist_ok=True)
            for i in I[20 * k:20 * k + 20]:
                if not os.path.exists(f'{d}/{i}.wav'): x, fs = sf.read(io.BytesIO(R[i]['audio']['bytes'])); y = x if w == 'rec' else X.tier(x, lambda f, m: m * (f / m) ** .5); sf.write(f'{d}/{i}.wav', y / max(1, np.abs(y).max() / .95), fs)
            q = D.folder(d, T); j = L.judge(J, D.measure(list(q.values())), D.pitch(list(q.values()))); V[w] = q; print('  %-12s' % (s + str(k) + ' ' + w) + ' '.join('%6.1f%s' % (v[1], ' ' if v[4] == 'ok' else '*') for v in j.values()), flush=True)
        print('     half / recording: ' + ', '.join('%s %.2f' % (n, np.exp(np.mean([np.log(V['half'][i][n] / V['rec'][i][n]) for i in V['rec'] if V['rec'][i][n]]))) for n in ('spread', 'slope')))
