"""Tables of rows.mjs: readers moved to one middle pitch and, for each sex, one width. Used by measures.py, train.py and others."""
import json, os, numpy as np
UNIT = 3. # semitones, as in the networks of the page
OURS = [w + k for w in ('w-', 'm-') for k in 'rph'] # columns `ours`: r only readers, p present persons, h only the older network
def pack(prefix):
    """<prefix>.f32 and .json -> <prefix>.npz (inputs as whole numbers / 40), the .f32 is deleted"""
    M = json.load(open(prefix + '.json')); a, b = M['n']; f = np.fromfile(prefix + '.f32', np.float32).reshape(M['rows'], -1); X = f[:, :a + b]; q = np.clip(np.round(X * 40), -127, 127).astype(np.int8)
    np.savez_compressed(prefix + '.npz', x=q, y=f[:, a + b:a + b + 4].astype(np.float16), o=f[:, a + b + 4:a + b + 8].astype(bool), accent=f[:, a + b + 8].astype(bool), i=f[:, a + b + 9].astype(np.int32), ours=f[:, a + b + 10:].astype(np.float16)); os.remove(prefix + '.f32'); print(prefix, X.shape, 'largest input', np.abs(X).max(), 'error', np.abs(q / 40 - np.clip(X, -3.175, 3.175)).max())
class Table:
    def __init__(s, *prefix, scale=True):
        L = []; s.S = []
        for p in prefix:
            Z = np.load(p + '.npz'); M = json.load(open(p + '.json')); s.n = M['n']; L.append((Z['x'], Z['y'].astype(np.float32), Z['o'], Z['accent'], Z['i'] + len(s.S), Z['ours'].astype(np.float32))); s.S += M['sentences']
        s.x, s.y, s.o, s.accent, s.i, s.ours = [np.concatenate(v) if len({w.shape[1:] for w in v}) == 1 else None for v in zip(*L)]; s.o = s.o.astype(np.float32); s.first = np.r_[np.flatnonzero(np.r_[True, np.diff(s.i) > 0]), len(s.i)]; s.reader = np.array([q['reader'] for q in s.S]); r = s.reader[s.i]; s.who = {}
        for n in np.unique(r):
            k = r == n; w = s.o[k] > 0; v = s.y[k][w]
            if w.sum() < 60: s.o[k] = 0; continue
            m = np.median(v); v = v[np.abs(v - m) < 11] - m; s.who[n] = [m, np.std(v)]
        s.sex = {n: 'M' if m < 12 * np.log2(1.55) else 'F' for n, (m, _) in s.who.items()}; s.width = {g: float(np.median([w for n, (_, w) in s.who.items() if s.sex[n] == g])) for g in 'FM'}
        for n, (m, w) in s.who.items(): k = r == n; s.y[k] = (s.y[k] - m) * (s.width[s.sex[n]] / w if scale else 1)
        s.o[np.abs(s.y) > 12] = 0; s.y = np.where(s.o > 0, s.y, 0); s.g = np.array([s.sex.get(n, '-') for n in s.reader])
    def same(s, y):
        """another melody for these rows (semitones): for each sex the middle and the width of the readers, and measured only where the reader's pitch is known"""
        y = y.copy(); g = s.g[s.i]
        for q in 'FM': k = g == q; w = s.o[k] > 0; v = y[k][w]; y[k] = (y[k] - np.median(v)) * s.width[q] / np.std(v)
        return y
    def today(s, k):
        g = s.g[s.i] == 'F'; j = 4 * OURS.index('w-' + k); return np.where(g[:, None], s.ours[:, j:j + 4], s.ours[:, j + 12:j + 16])
if __name__ == '__main__':
    import sys
    for p in sys.argv[1:]: pack(p)
