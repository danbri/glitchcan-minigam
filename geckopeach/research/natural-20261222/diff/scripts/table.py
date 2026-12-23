"""Main table from dist.json, near.json, scores.json. Share of the gap = (B - x) / (B - rec), sentences in common; SE: paired bootstrap over sentences, 4000 draws."""
import json, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)) + '/../'; N, S = json.load(open(H + 'near.json')), json.load(open(H + 'scores.json')); rng = np.random.default_rng(0)
ids = sorted(k.split('|')[1] for k in N if k.startswith('b|')); J = ('moonshine-base', 'parakeet-tdt', 'hubert-large', 'whisper-small.en')
def boot(f, I):
    d = [f([I[j] for j in rng.integers(0, len(I), len(I))]) for _ in range(4000)]; return f(I), np.std(d)
print('| condition | n | near6 share | near9 share | UTMOS22 | word errors, 4 judges x 2 (%) | ' + ' | '.join(j.split('-')[0] for j in J) + ' |')
for c in (sys.argv[1] if len(sys.argv) > 1 else 'rec,world,d,c,b,td-b,a,td-a,a-live,plan,B,A').split(','):
    I = [i for i in ids if f'{c}|{i}' in N]; o = f'| {c} | {len(I)} |'
    for l in (0, 1):
        sh = lambda K: 100 * (1 - (np.mean([N[f'{c}|{i}'][l] for i in K]) - np.mean([N[f'rec|{i}'][l] for i in K])) / (np.mean([N[f'B|{i}'][l] for i in K]) - np.mean([N[f'rec|{i}'][l] for i in K])))
        o += ' %.0f +- %.0f |' % ((100 if c == 'rec' else 0, 0) if c in ('rec', 'B') else boot(sh, I))
    o += ' %.2f +- %.2f |' % boot(lambda K: np.mean([S[f'utmos22|clean|{c}|{i}'] for i in K]), I)
    w = lambda K, js=J: 100 * sum(S[f'{j}|{a}|{c}|{i}']['e'] for i in K for j in js for a in ('clean', 'phone')) / sum(S[f'{j}|{a}|{c}|{i}']['n'] for i in K for j in js for a in ('clean', 'phone'))
    try: o += ' %.1f +- %.1f |' % boot(w, I) + ' |'.join(' %.1f' % w(I, (j,)) for j in J) + ' |'
    except KeyError as e: o += ' not complete |'
    print(o)
def d(f, a, b): return boot(lambda K: f(a, K) - f(b, K), ids)
n = lambda l: (lambda c, K: np.mean([N[f'{c}|{i}'][l] for i in K])); u = lambda c, K: np.mean([S[f'utmos22|clean|{c}|{i}'] for i in K])
for a, b in (('a', 'b'), ('b', 'c'), ('c', 'd'), ('td-a', 'td-b')): print(f'{a} - {b}: near6 %.3f +- %.3f, near9 %.3f +- %.3f, UTMOS %.2f +- %.2f' % (*d(n(0), a, b), *d(n(1), a, b), *d(u, a, b)))
