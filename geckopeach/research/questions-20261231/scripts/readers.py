"""How readers of LibriTTS end their questions, from the four points of each syllable (tables of the melody work).   python3 readers.py <table prefix> ...
up: last point less the lowest of the last eight points (two syllables); inside: last less first point of the last syllable; high: last point less the middle of the sentence; from: syllables from the last strong syllable to the lowest point before the end (0 = in the strong syllable, -1 before it)"""
import os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../reader-melody-20261231/scripts']; from tables import Table; from kinds import kind
T = Table(*sys.argv[1:], scale=False); F = T.first; R = []
for j, q in enumerate(T.S):
    if T.g[j] == '-': continue
    y = np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan); n = len(y); v = y[np.isfinite(y)]; l = y[-2:].reshape(-1); e = y[-1][np.isfinite(y[-1])]
    if n < 2 or np.isfinite(l).sum() < 4 or len(e) < 2: continue
    a = T.accent[F[j]:F[j + 1]]; s = np.flatnonzero(a); w = np.array(q['of']); last = q['words'][-1]; k = kind(q['words'], q['ends']); tail = n - 1 - (s[-1] if len(s) else 0)
    # the lowest point of the last six syllables before the highest point of the last syllable
    z = y[max(0, n - 6):].reshape(-1); f = np.where(np.isfinite(z), z, 99); top = len(z) - 4 + int(np.nanargmax(np.where(np.isfinite(z[-4:]), z[-4:], -99))); low = int(np.argmin(f[:top + 1]))
    R.append(dict(j=j, k=k, g=T.g[j], r=q['reader'], n=n, tail=tail, up=e[-1] - np.nanmin(l), ins=e[-1] - e[0], high=e[-1] - np.median(v), all=z[top] - z[low] if top >= low else 0, low=(max(0, n - 6) * 4 + low) / 4 - (s[-1] if len(s) else 0), mean=np.nanmean(y[-1]) - np.nanmean(y), strong=np.nanmean(y[s[-1]]) - np.nanmean(y) if len(s) and np.isfinite(y[s[-1]]).any() else np.nan, long=q['long'][-1], text=' '.join(a + b for a, b in zip(q['words'], q['ends'])), y=y, yn=n >= 3))
A = lambda L, k: np.array([r[k] for r in L], float); f = lambda b: '%3.0f (%.0f)' % (100 * b.mean(), 100 * (b.mean() * (1 - b.mean()) / len(b)) ** .5) if len(b) else '-'; Q = lambda v: '%4.1f (%.1f to %.1f)' % tuple(np.nanpercentile(v, [50, 25, 75])) if len(v) > 3 else '-'
def line(name, L):
    if len(L) < 5: return
    u = A(L, 'up'); h = u >= 2; U = [r for r, b in zip(L, h) if b]; print(f'{name:34s}{len(L):5d} {len({r["r"] for r in L}):4d} | up {f(h)} | up by 4 {f(u >= 4)} | those: size {Q(A(U, "up"))} end over middle {Q(A(U, "high"))} | not up: end {Q(A([r for r, b in zip(L, h) if not b], "high"))} | SD of up {u.std():.1f}')
for g in 'FM':
    G = [r for r in R if r['g'] == g]; print('\n' + dict(F='WOMEN', M='MEN')[g], '\nkind, sentences, readers')
    for k in ('plain', 'short', 'say', 'tag', 'choice', 'polite', 'wh', '.'): line(k, [r for r in G if r['k'] == k])
    P = [r for r in G if r['k'] == 'plain']; print('plain: by syllables'); [line(f'  {a} to {b}', [r for r in P if a <= r['n'] <= b]) for a, b in ((2, 5), (6, 9), (10, 14), (15, 24), (25, 99))]
    print('plain: syllables after the last strong one'); [line(f'  {a}', [r for r in P if min(r['tail'], 3) == a]) for a in range(4)]
    print('plain: last word is a small word or not'); [line(f'  {b}', [r for r in P if (T.S[r['j']]['func'][-1] > 0) == b]) for b in (True, False)]
    U = [r for r in P if r['up'] >= 2]; print('plain, those that go up:'); [print('  after the last strong syllable:', a, len(V), '| lowest point, syllables from the start of the strong one', Q(A(V, 'low')), '| from the lowest to the top', Q(A(V, 'all')), '| strong syllable less the mean', Q(A(V, 'strong')), '| last less the mean', Q(A(V, 'mean')), '| inside the last', Q(A(V, 'ins'))) for a in range(3) for V in [[r for r in U if r['tail'] == a]] if len(V) > 4]
    B = {}
    for r in P: B.setdefault(r['r'], []).append(r['up'] >= 2)
    m = np.array([np.mean(v) for v in B.values() if len(v) >= 5]); print('readers with 5 or more plain questions:', len(m), 'share that goes up, 10, 50, 90 %:', np.round(np.percentile(m, [10, 50, 90]), 2) if len(m) else '-')
if os.environ.get('SHAPE'):
    for g in 'FM':
        for t in (0, 1):
            V = [r for r in R if r['g'] == g and r['k'] == 'plain' and r['up'] >= 2 and r['tail'] == t and r['n'] >= 4]; print(g, 'after the strong one', t, len(V)); Y = np.array([r['y'][-4:] for r in V]) - np.array([np.nanmedian(r['y']) for r in V])[:, None, None]; print(np.round(np.nanmedian(Y, 0), 1).tolist())
