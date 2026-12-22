"""Joint knob search by a two-level design (docs/geckopeach-release3-20261221.md): every run moves all knobs, so every run
informs every effect.  python3 design.py make <design.json> <spec.json>      design.json: {center: {knob: v}, step: {knob: s}, n}
python3 design.py fit <design.json> <set> [voice] [measures w|b]              main effects per step, millinats per character,
SE by bootstrap over sentences of a fit with one intercept per sentence, plus the centre run if present ("c")."""
import glob, json, os, sys
import numpy as np
import scipy.linalg as sl
def had(n):
    if n == 24: h = np.kron(sl.hadamard(2), paley(11))
    elif n == 12: h = paley(11)
    else: h = sl.hadamard(n)
    return h * h[:, :1]
def paley(q):
    qr = {x * x % q for x in range(1, q)}
    J = np.array([[0 if i == j else 1 if (i - j) % q in qr else -1 for j in range(q)] for i in range(q)])
    S = np.block([[np.zeros((1, 1)), np.ones((1, q))], [-np.ones((q, 1)), J]])
    return (S + np.eye(q + 1)).astype(int)
def design(d):
    H = had(d.get('n', 24)); assert (H.T @ H == len(H) * np.eye(len(H))).all()
    k = list(d['step']); return k, H[:, 1:len(k) + 1]
if __name__ == '__main__':
    d = json.load(open(sys.argv[2])); tag = d.get('tag', 'd'); K, X = design(d)
    if sys.argv[1] == 'make':
        o = {tag + 'c': d['center']}
        for r, x in enumerate(X): o['%s%02d' % (tag, r)] = {**d['center'], **{k: round(d['center'][k] + d['step'][k] * int(s), 5) for k, s in zip(K, x)}}
        json.dump(o, open(sys.argv[3], 'w'), indent=1); print(len(o), 'runs'); sys.exit()
    import sets
    WORK = os.environ.get('R3_WORK', '/tmp/claude-0/s/771556418488/scratchpad/release3/w')
    sys.path.insert(0, os.path.join(sets.GP, 'tools'))
    from ctcloss import ctc_text
    st = sys.argv[3]; voice = sys.argv[4] if len(sys.argv) > 4 else 'man'; ms = sys.argv[5] if len(sys.argv) > 5 else 'w'
    M = ['w2v2-base|clean', 'w2v2-base|tel'] + (['hubert-large|clean', 'hubert-large|tel'] if ms == 'b' else [])
    S = sets.SETS[st]; CH = np.array([len(ctc_text(s)) for s in S], float); Y = {}
    for f in glob.glob(os.path.join(WORK, 'rows-*.jsonl')):
        for l in open(f):
            r = json.loads(l)
            if r['s'] == st and r['v'] == voice and r['n'].startswith(tag) and all(m in r['m'] for m in M): Y.setdefault((r['n'], r['i']), []).append(np.mean([r['m'][m][0] for m in M]) * CH[r['i']])
    runs = [r for r in range(len(X)) if all((('%s%02d' % (tag, r)), i) in Y for i in range(len(S)))]
    y = np.array([[np.mean(Y['%s%02d' % (tag, r), i]) for i in range(len(S))] for r in runs]); A = np.c_[np.ones(len(runs)), X[runs]]
    B = np.linalg.lstsq(A, y, rcond=None)[0]  # (1 + k) x sentences
    ix = np.random.default_rng(0).integers(0, len(S), (4000, len(S)))
    est = 1000 * B.sum(1) / CH.sum(); se = (1000 * B[:, ix].sum(2) / CH[ix].sum(1)).std(1)
    print(len(runs), 'runs; mean level %.1f' % est[0], '' if not (tag + 'c', 0) in Y else '; centre %.1f' % (1000 * sum(np.mean(Y[tag + 'c', i]) for i in range(len(S))) / CH.sum()))
    res = (y - A @ B).sum(1) / CH.sum() * 1000; dof = max(1, len(runs) - A.shape[1]); print('residual SD of a run %.1f (%d dof) -> SE of an effect %.1f' % (np.sqrt((res ** 2).sum() / dof), dof, np.sqrt((res ** 2).sum() / dof / len(runs))))
    for k, e, s in sorted(zip(K, est[1:], se[1:]), key=lambda t: -abs(t[1] / t[2])): print('| %-28s | %g -+ %g | %+6.1f +- %.1f | %+.1f |' % (k, d['center'][k], d['step'][k], e, s, e / s))
