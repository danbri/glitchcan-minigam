"""The movement numbers of one engine setting on the 30 fit prompts, against the men:
  python3 -I score.py <repo> <workdir> [--values values.json] [--voice man] [--rate 1] [--wav <dir with ready renders>] [--planned] [--all] [--out numbers.json]
<repo>: any checkout with geckopeach/ (its engine is rendered). --values: see render.mjs. --wav: skip the render; the dir has <id>.wav (48 or 16 kHz) of the prompts of fit30.json (and planned.json for --planned).
--planned: the planner's phone times, no alignment (faster; NOT the same numbers as targets.json: use it only to compare engine settings with each other).
Prints the limits (limits.json) and the distance to the nearest man; --all: every number that is outside the men. The last line is the loss: sum over the limits of (distance to the nearest man / SD between men)^2.
Deterministic: seed 1, no random step. Import: score(repo, workdir, ...) -> dict."""
import os
for _k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(_k, '1')
import json, shutil, subprocess, sys, time, warnings
import numpy as np
warnings.filterwarnings('ignore'); sys.dont_write_bytecode = True; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); sys.path.insert(0, H + '/../../men-20261222/scripts')
import measure as M
MEN = ['bdl', 'rms', 'aew', 'jmk']; _C = {}


def men():
    if not _C: _C.update({m: M.pack(M.load(f'{H}/tokens/{m}.json.gz')) for m in MEN}, T=json.load(open(H + '/../targets.json')))
    return _C


def score(repo, work, values=None, voice='man', rate=1, wav=None, planned=False, seed=1, jobs=2):
    import prep
    C = men(); fit = json.load(open(H + '/fit30.json')); d = work
    if not wav:
        os.makedirs(d, exist_ok=True); ps = []; pl = {}
        for j in range(jobs):
            json.dump(fit[j::jobs], open(f'{d}/items{j}.json', 'w'))
            ps.append(subprocess.Popen(['node', H + '/render.mjs', repo, f'{d}/items{j}.json', f'{d}/p{j}', '--voice', voice, '--rate', str(rate), '--seed', str(seed)] + (['--values', values] if values else []), stdout=subprocess.DEVNULL))
        if any(p.wait() for p in ps): raise RuntimeError('render failed')
        for j in range(jobs):
            pl.update(json.load(open(f'{d}/p{j}/planned.json')))
            for r in fit[j::jobs]: shutil.move(f"{d}/p{j}/{r['id']}.wav", f"{d}/{r['id']}.wav")
            shutil.rmtree(f'{d}/p{j}')
        json.dump(pl, open(d + '/planned.json', 'w'))
    elif os.path.abspath(wav) != os.path.abspath(d): shutil.copytree(wav, d, dirs_exist_ok=True)
    json.dump(fit, open(d + '/items30.json', 'w')); out = sys.stdout; sys.stdout = open(os.devnull, 'w')
    try:
        prep.engine(d, d + '/items30.json')
        if planned:
            P = prep.phones([r['text'] for r in fit], d + '/t.json'); pl = json.load(open(d + '/planned.json')); R = []
            for r, ph in zip(fit, P):
                w = [w for p in ph for w in p['words']]; S = [s for s in pl[r['id']] if s['p'] not in ('sil', 'SIL', '_')]; q = [dict(p=p, s=st, f=x['func'], j=j, nj=len(x['phones'])) for x in w for j, (p, st) in enumerate(zip(x['phones'], x['stress']))]
                assert len(S) == len(q), r['id']; [x.update(t0=s['t0'], t1=s['t1']) for x, s in zip(q, S)]; R.append(dict(id=r['id'], phones=q))
            json.dump(R, open(d + '/ref.json', 'w'))
        else: prep.align(d)
    finally: sys.stdout = out
    t = M.pack(M.tokens(d)); return M.numbers(t, [[C[b] for b in MEN if b != a] for a in MEN], C['T']['G'])


def compare(N, names=None):
    """[(name, value, lowest man, highest man, distance to the nearest man, distance / SD between men)] on the fit prompts."""
    o = []
    for k, r in men()['T']['numbers'].items():
        if names is not None and k not in names or r['fit']['lo'] is None: continue
        v, lo, hi, sd = N.get(k, np.nan), r['fit']['lo'], r['fit']['hi'], r['sd'] or np.nan; g = v - hi if v > hi else v - lo if v < lo else 0. if v == v else np.nan; o.append((k, v, lo, hi, g, g / sd))
    return o


if __name__ == '__main__':
    a = sys.argv[1:]; opt = {}; pos = []; i = 0
    while i < len(a):
        if a[i] in ('--planned', '--all'): opt[a[i][2:]] = True
        elif a[i].startswith('--'): opt[a[i][2:]] = a[i + 1]; i += 1
        else: pos.append(a[i])
        i += 1
    t0 = time.time(); N = score(pos[0], pos[1], opt.get('values'), opt.get('voice', 'man'), float(opt.get('rate', 1)), opt.get('wav'), opt.get('planned', False)); L = json.load(open(H + '/limits.json'))['limits'] if os.path.exists(H + '/limits.json') else []
    if 'out' in opt: json.dump(N, open(opt['out'], 'w'), indent=0)
    show = lambda r: print(f'{r[0]:26} {r[1]:9.4g}   men {r[2]:.4g} to {r[3]:.4g}   distance {r[4]:+.3g} ({r[5]:+.1f} SD)')
    if opt.get('all'): [show(r) for r in sorted(compare(N), key=lambda r: -abs(r[5]) if r[5] == r[5] else 0) if r[4]]
    q = compare(N, L); print('--- limits'); [show(r) for r in q]; print(f'loss {np.nansum([r[5] ** 2 for r in q]):.2f}   {time.time() - t0:.0f} s')
