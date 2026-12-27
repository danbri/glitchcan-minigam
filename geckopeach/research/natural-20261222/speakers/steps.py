"""Where the large steps between neighbouring voice periods are.  python3 steps.py <spk> ...     edge = the first and last 3 periods of a voiced run; true period = lag of the best correlation (pros/jitter.py periods), where it is certain (r > .85)"""
import sys, os, pickle; os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../pros', H + '/../diff/scripts']; from jitter import periods
for s in sys.argv[1:]:
    D = pickle.load(open(f'/home/user/wt-diff-dl/r3spk/data/{s}.pkl', 'rb')); E = []; er = {'gci0': [], 'gci': []}; I = sorted(D); I = [I[k] for k in np.random.default_rng(0).choice(len(I), 150, False)]; ncov = nv = 0
    for i in I:
        d = D[i]; v = d['vo']; n = len(v); lo = np.zeros(n, int); k = 0
        while k < n:
            j = k
            while j < n and v[j] == v[k]: j += 1
            if v[k]: lo[k:j] = np.minimum(np.arange(j - k), np.arange(j - k)[::-1])
            else: lo[k:j] = -1
            k = j
        for z, g in enumerate((d['gci0'], d['gci'])):
            q = np.abs(np.diff(np.log(np.diff(g)))); ok = (v[:-2] > 0) & (v[1:-1] > 0) & (v[2:] > 0); E += [(z, min(lo[m], lo[m + 2]) < 3, q[m] > .1) for m in np.where(ok)[0]]
            x = d['x'].astype(float); P = {}
            for r in periods(x, g, v): P.update({t: T for t, T, _ in r})
            if z == 1: ncov += len(P); nv += int(((v[1:] > 0) & (v[:-1] > 0)).sum())
            er['gci' if z else 'gci0'] += [abs(np.log((g[m + 1] - g[m]) / P[g[m]])) for m in range(n - 1) if g[m] in P]
    E = np.array(E); f = lambda z, e: 100 * E[(E[:, 0] == z) & (E[:, 1] == e), 2].mean(); print(s, 'steps over 10 %%: inside a run %.1f -> %.1f %%, at its edges %.1f -> %.1f %% (edges are %.0f %% of the steps)' % (f(0, 0), f(1, 0), f(0, 1), f(1, 1), 100 * E[:, 1].mean()), '| picking error (distance of two instants against the measured period, certain periods, %.0f %% of all): median %.2f -> %.2f %%, p95 %.2f -> %.2f %%, over 3 %%: %.1f -> %.1f %%' % (100 * ncov / nv, *[100 * np.percentile(er[k], q) for q in (50, 95) for k in ('gci0', 'gci')], *[100 * np.mean(np.array(er[k]) > .03) for k in ('gci0', 'gci')]), flush=True)
