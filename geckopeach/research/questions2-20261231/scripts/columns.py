"""Our melody for the questions of tables of real readers.   from columns import load
load(prefixes, page folder, work folder, persons='womanask,manask', ask=None) -> T (Table), J (rows of T.S: all questions), Y: { readers, p, r, ask, ownrise: [four values for each syllable] for each of J }, all on the scale of the readers of the same sex"""
import json, os, subprocess, sys, numpy as np; from tables import Table; from kinds import kind
H = os.path.dirname(os.path.abspath(__file__))
def full(T, a, b): # places without a pitch: between the neighbours
    o = T.o[a:b].reshape(-1) > 0; return np.interp(np.arange(4 * (b - a)), np.flatnonzero(o), T.y[a:b].reshape(-1)[o]).reshape(-1, 4) if o.any() else np.zeros((b - a, 4))
def load(prefixes, page, work, persons='womanask,manask', ask=None, pick=lambda k: k != '.'):
    T = Table(*prefixes); F = T.first; J = [j for j, q in enumerate(T.S) if T.g[j] != '-' and pick(kind(q['words'], q['ends'])) and F[j + 1] - F[j] >= 1]; n0 = T.n[0]; L = []
    for j in J:
        q = T.S[j]; a, b = F[j], F[j + 1]; L.append(dict(words=q['words'], ends=q['ends'], func=q['func'], of=q['of'], accent=[int(v) for v in T.accent[a:b]], pauses=[int(i < len(q['gaps']) and q['gaps'][i] >= .1) for i in range(len(q['words']))], index=q['index'], before=q['before'], x=(T.x[a:b, :n0] / 40.).tolist(), own=full(T, a, b).tolist()))
    f = f'{work}/col-{os.getpid()}'; json.dump(L, open(f + '.json', 'w')); r = subprocess.run(['node', H + '/columns.mjs', page, f + '.json', f + '-o.json', persons, *([json.dumps(ask)] if ask else [])], capture_output=True, text=True); assert r.returncode == 0, r.stderr[-2000:]; print(r.stdout.strip(), file=sys.stderr); R = json.load(open(f + '-o.json')); os.remove(f + '.json'); os.remove(f + '-o.json')
    g = T.g[J]; Y = {k: [np.array(r['w' if s == 'F' else 'm'][k]) for r, s in zip(R, g)] for k in ('r', 'p', 'ask', 'own')}; Y['ownrise'] = Y.pop('own'); Y['readers'] = [np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan) for j in J]; Y['full'] = [np.array(q['own']) for q in L]
    for k, (m, d) in dict(r=(dict(F=.15, M=.19), dict(F=2.98, M=3.20)), p=(dict(F=.13, M=.30), dict(F=2.72, M=2.89))).items(): # middle and spread of our melody over all sentences of dev.clean: the scale of Table.same
        for i, s in enumerate(g): Y[k][i] = (Y[k][i] - m[s]) * T.width[s] / d[s]; Y['ask'][i] = (Y['ask'][i] - m[s]) * T.width[s] / d[s] if k == 'p' else Y['ask'][i]
    return T, J, Y, np.array([r['w' if s == 'F' else 'm']['rise'] for r, s in zip(R, g)], bool)
