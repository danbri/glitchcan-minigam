"""Closure instants of the glottis for one speaker with the speaker's pitch range (diff/scripts/epochs.py, else unchanged), in the file that ctrl/align.py reads.
  python3 epo.py <dir with ref.json and wav> <al.npz> <fmin> <fmax> [--old <al.npz of earlier sentences>]     --old: those sentences keep their instants"""
import sys, os, json, time, functools; os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts'); import epochs as E
def fast(x, fs=16000, hop=.01, fmin=60, fmax=300, thr=.2, top=.5, _slow=E.yin):
    """epochs.yin() with the difference function from running sums and a correlation; check: --test"""
    w, t0, t1 = int(.03 * fs), int(fs / fmax), int(fs / fmin); n = int(len(x) / fs / hop); xp = np.pad(x, (w, w + t1 + 1)); out = np.zeros(n); e = np.array([np.sqrt(np.mean(xp[w + int(i * hop * fs) - w // 2:][:w] ** 2) + 1e-12) for i in range(n)]); L = np.arange(t1 + 1)
    for i in range(n):
        if e[i] < e.max() * 10 ** (-40 / 20): continue
        s = xp[w + int(i * hop * fs) - w // 2:][:w + t1]; q = np.cumsum(np.r_[0, s * s]); d = np.maximum(0, q[w] + q[L + w] - q[L] - 2 * np.correlate(s, s[:w], 'valid')); d[0] = 0; m = np.r_[1, d[1:] * np.arange(1, t1 + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)]; lim = max(thr, m[t0:t1].min() + .1)
        k = next((k for k in range(t0, t1) if m[k] < lim and m[k] <= m[k + 1]), None)
        if k and m[k] > top: k = None
        if k: a, b, c = m[k - 1:k + 2]; out[i] = fs / (k + .5 * (a - c) / (a - 2 * b + c + 1e-12))
    v = out > 0; med = np.median(out[v]); out[(out > 1.75 * med) | (out < .5 * med)] = 0; v = out > 0; i = 0
    while i < n:
        j = i
        while j < n and v[j] == v[i]: j += 1
        if v[i] and j - i < 4: out[i:j] = 0
        i = j
    return out
if __name__ == '__main__':
    d, out, lo, hi = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]); old = np.load(sys.argv[6]) if len(sys.argv) > 6 else {}; E.yin = functools.partial(fast, fmin=lo, fmax=hi); G = {}; bad = {}; P = {}; n = 0; t = time.time()
    for r in json.load(open(d + '/ref.json')):
        i = r['id']
        if i + '|g' in old: G[i + '|g'], G[i + '|v'] = old[i + '|g'], old[i + '|v']; continue
        x, fs = sf.read(f'{d}/{i}.wav'); x = x / np.abs(x).max() * .5
        try: G[i + '|g'], G[i + '|v'], _, s = E.epochs(x)
        except Exception as e: bad[i] = str(e)[:80]; continue
        n += 1; P[i] = int(s)
    m = 1 if sum(P.values()) >= 0 else -1; o = [i for i in P if P[i] != m]
    for i in o: x, fs = sf.read(f'{d}/{i}.wav'); G[i + '|g'], G[i + '|v'], _, _ = E.epochs(x / np.abs(x).max() * .5, m)  # one polarity for one microphone
    np.savez(out, **G); json.dump(dict(polarity=m, done_again=o, errors=bad), open(os.path.dirname(os.path.abspath(out)) + '/polarity.json', 'w')); print(n, 'sentences', round(time.time() - t), 's; polarity', m, 'other polarity (done again with', m, '):', o, 'errors:', bad)
