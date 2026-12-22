"""The rule of ../README.md.  python3 decide.py <scores.jsonl> <voice> <setting,...> [--loud]    differences from <voice>-live, paired bootstrap over sentences"""
import json, os, sys
import numpy as np
GP = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); sys.path.insert(0, GP)
from harness.text import normalise, edits  # noqa: E402
J = ['parakeet-tdt', 'whisper-small', 'moonshine-base', 'hubert-large']
def load(f, loud=0, items=None):
    T = {r['id']: r['text'] for r in json.load(open(items or os.path.dirname(os.path.abspath(__file__)) + '/../sentences.json'))}; D = {}
    for l in open(f):
        r = json.loads(l)
        if r['l'] == loud and r['i'] in T: D.setdefault((r['d'], r['j']), {})[r['i']] = r['v']
    return T, D
def compare(T, D, a, b, judges, B=4000):
    """a minus b: {cell: (level b, level a, d, se, n)}"""
    ids = [i for i in T if all(i in D.get((x, j), {}) for x in (a, b) for j in judges)]
    if not ids: return {}
    W = np.array([len(normalise(T[i])) for i in ids], float); ix = np.random.default_rng(0).integers(0, len(ids), (B, len(ids))); o = {}
    E = {(x, j, c): np.array([edits(normalise(T[i]), normalise(D[x, j][i][c])) for i in ids], float) for x in (a, b) for j in judges if j != 'utmos22' for c in (0, 1)}
    def put(n, A, C, w=W, k=100):
        d = A - C; bs = k * d[ix].sum(1) / w[ix].sum(1); o[n] = (k * C.sum() / w.sum(), k * A.sum() / w.sum(), k * d.sum() / w.sum(), float(bs.std()), len(ids))
    js = [j for j in judges if j != 'utmos22']
    for nm, cs in (('all', (0, 1)), ('clean', (0,)), ('telephone', (1,))):
        if js: put(nm, *[np.mean([E[x, j, c] for j in js for c in cs], 0) for x in (a, b)])
    for j in js:
        for c in (0, 1): put(f"{j} {('clean', 'telephone')[c]}", E[a, j, c], E[b, j, c])
    if 'utmos22' in judges: put('UTMOS22', *[np.array([D[x, 'utmos22'][i] for i in ids]) for x in (a, b)], np.ones(len(ids)), 1)
    return o
if __name__ == '__main__':
    loud = '--loud' in sys.argv; f, v, st = [x for x in sys.argv[1:] if x != '--loud'][:3]; T, D = load(f, int(loud))
    for s in st.split(','):
        js = [j for j in J + ['utmos22'] if (f'{v}-{s}', j) in D and (f'{v}-live', j) in D]; o = compare(T, D, f'{v}-{s}', f'{v}-live', js)
        print(f'\n{v}: {s} minus live' + (', equal loudness of the vowels' if loud else '') + '\n| | live | ' + s + ' | change |\n|---|---|---|---|')
        for k, (b, a, d, se, n) in o.items(): print(f'| {k} | {b:.3f} | {a:.3f} | {d:+.3f} +- {se:.3f} |' if k == 'UTMOS22' else f'| {k} | {b:.1f} | {a:.1f} | {d:+.2f} +- {se:.2f} |')
        print('sentences', n, 'of', len(T), 'INCOMPLETE: no verdict' if n < len(T) else '' if loud or len(js) < 5 else ('PASS' if o['all'][2] < 1 else 'FAIL') + ' (rule: all < +1.0)')
