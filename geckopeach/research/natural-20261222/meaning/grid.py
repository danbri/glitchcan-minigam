"""The choice of section 4, on the sentences of bdl that each file did not see.   python3 grid.py <folder of the old files k*.json> <folder of the new files n*.json>"""
import sys, itertools; A = sys.argv[1:]; sys.argv = sys.argv[:1]
import hear as HE; from hear import *; from folds import fold, subprocess; H = os.path.dirname(os.path.abspath(__file__)); SEEDS = (0, 1)
def parts(d, l):
    o = []
    for s in SEEDS:
        r = {}
        for k in range(6):
            p = f'{d}/parts-{l}{k}-{s}.json'
            if not os.path.exists(p): json.dump([i for i in Q['bdl'].train if fold(i) == k], open(d + '/ids.json', 'w')); subprocess.run(['node', H + '/parts.mjs', f'{d}/{l}{k}.json', f'{S}/bdl/front.json', d + '/ids.json', p, str(s)], check=True)
            r.update(json.load(open(p)))
        o.append(r)
    return o
def join(v, B, g, sh, me):
    y, r = np.array(v['y']), np.array(v['r']); c = np.array(v['c']) if B else np.full_like(y, y.mean()); m = r.mean(1, keepdims=True); z = c + g * (y - c) + me * m + sh * (r - m)
    for k, u in enumerate(v['m']): z[k] = u if u else z[k]  # commas and questions have their own melody
    return 3 * z
def speed4(t, y, ok, f):
    from pdata import rime, anchors; o = []
    for k, s in enumerate(f['syl']):
        a = anchors(*rime(s, f['ph'], np.array(t))); g = ok[k] > .5
        if g.all() and a[3] - a[0] > .04: o.append(np.abs(np.diff(y[k])).sum() / (a[3] - a[0]))
    return np.mean(o) if o else np.nan
ref = [cmp_('bdl', 'rms', 'p')]; COL = ('step', 'gap', 'slope', 'end', 'move', 'SD'); SP = {i: None for i in IDS}
def line(n, P, **kw):
    HE.N[:] = [('x', len(SEEDS))]; sp = []
    for j, r in enumerate(P):
        for i in IDS: v = r['bdl-' + i]; f = Q['bdl'].F['bdl-' + i]; ok = Q['bdl'].M['bdl-' + i]['ok']; y = join(v, **kw); R[f'x#{j}', i] = words(f, v['t'], y, ok, L0['bdl']); sp.append(speed4(v['t'], y, ok, f))
    a, b = (cmp_('x', k, 'p') for k in ('bdl', 'rms')); m = (a + b) / 2; T = np.array([[[(p := np.sort(R[f'x#{j}', i]['p'][content(R['bdl', i])])[::-1])[0] - p[1:].mean(), p[0] - p[1], *[R[f'x#{j}', i][q] for q in ('fall', 'end', 'move', 'sd')]] for j in range(len(P))] for i in IDS]); t = np.nanmean(T, (0, 1)); sd = np.nanmean(np.nanstd(T, 0), 0)
    ok = 2 <= t[0] <= 2.9 and 2.2 <= t[5] <= 2.65 and -1.9 <= t[2] <= -1.3 and -4.8 <= t[3] <= -3.8; print('%-26s %s main %.1f (%.1f %.1f) two highest %.1f corr %.3f | %s | SD of step %.2f, of end %.2f | speed %.1f' % (n, 'IN ' if ok else '   ', 100 * m[:, 0].mean(), 100 * a[:, 0].mean(), 100 * b[:, 0].mean(), 100 * m[:, 2].mean(), np.nanmean(m[:, 1]), ' '.join('%s %.2f' % q for q in zip(COL, t)), sd[0], sd[3], np.nanmean(sp)), flush=True); return m, np.nanmean(T, 1)
if __name__ == '__main__':
    M = {k: np.nanmean([speed4(Q[k].M[f'{k}-{i}']['t'], Q[k].M[f'{k}-{i}']['y'], Q[k].M[f'{k}-{i}']['ok'], Q[k].F[f'{k}-{i}']) for i in IDS]) for k in ('bdl', 'rms')}; print('speed of the men (four values of a syllable)', {k: round(float(v), 1) for k, v in M.items()}, '; main word of one man with the other %.1f' % (100 * ref[0][:, 0].mean()))
    old, new = parts(A[0], 'k'), parts(A[1], 'n'); v = new[0]['bdl-a0001']; q = join(v, True, 1.3, .6, .6); print('check of the parts: largest difference to the file', np.abs(q.ravel() - 3 * np.array(v['z']) / 3).max().round(4))
    b = line('today', old, B=False, g=1.3, sh=.6, me=.6); line('N', new, B=False, g=1.3, sh=.6, me=.6); line('N B', new, B=True, g=1.3, sh=.6, me=.6); print()
    for g, sh, me in itertools.product((1, 1.15, 1.3, 1.45, 1.6), (.6, 1), (0, .3, .6)): line(f'N B gain {g} shape {sh} mean {me}', new, B=True, g=g, sh=sh, me=me)
