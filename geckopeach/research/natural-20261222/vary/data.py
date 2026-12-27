"""What the man did in each training sentence: times, pitch, level and colour of each phone.   python3 data.py <scratch folder>   -> <scratch>/{front,breaks,feats}.json, man.pkl
Input: /home/user/wt-diff-dl/r3spk/bdl (sentences to b0450; its README). T20 is left out here. A second aligner (PocketSphinx, as in measure2/direct.py) gives the lengths again.
man.pkl: {id: split, t (n,2) s, pause, y (syllables,4) semitones over 100 Hz, ok, lev (phones) dB, col (phones,5) dB of five mel bands, voi (phones) share with voice, t2 (n,2) times of the second aligner or nan}"""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, json, pickle, subprocess, difflib, numpy as np, soundfile as sf, parselmouth
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../pros', H + '/../../controller-20261223/measure2']
from pdata import times, rime, anchors
import direct as D
S = sys.argv[1].rstrip('/'); B = '/home/user/wt-diff-dl/r3spk/bdl/'; FS = 16000
SP = json.load(open(B + '../split.json')); R = [r for r in json.load(open(B + 'ref/ref.json')) if SP.get(r['id']) in ('train', 'V')]; A = json.load(open(B + 'al.json'))
MEL = lambda f: 2595 * np.log10(1 + f / 700); ED = 700 * (10 ** (np.linspace(MEL(70), MEL(7000), 6) / 2595) - 1)
def pitch(x):
    s = parselmouth.Sound(x, FS); p = s.to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=300); f = p.selected_array['frequency']; return p.xs(), np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 100), np.nan)
def colour(x, a, b):
    """level (dB, mean power) and five band levels in the middle half of the phone; 25 ms at least"""
    m = (a + b) / 2; w = max((b - a) / 4, .0125); q = x[max(0, int((m - w) * FS)):int((m + w) * FS)]
    if len(q) < 200: return np.nan, np.full(5, np.nan)
    P = np.abs(np.fft.rfft(q * np.hanning(len(q)), 2048)) ** 2 / (np.hanning(len(q)) ** 2).sum(); f = np.fft.rfftfreq(2048, 1 / FS); return float(D.db(np.mean(q ** 2))), np.array([D.db(P[(f >= l) & (f < h)].sum()) for l, h in zip(ED[:-1], ED[1:])])
def second(x, text, ph):
    """times of the same phones by PocketSphinx; nan where its phone is another one"""
    o = np.full((len(ph), 2), np.nan); q = D.align(np.pad(x, (1600, 1600)), text)
    if not q: return o
    q = [(p, a - .1, b - .1) for p, a, b in q if p != 'SIL' and not p.startswith('+')]
    for tag, i, j, k, l in difflib.SequenceMatcher(None, ph, [z[0] for z in q], autojunk=False).get_opcodes():
        if tag == 'equal':
            for u in range(j - i): o[i + u] = q[k + u][1:]
    return o
if __name__ == '__main__':
    if not os.path.exists(S + '/feats.json'):
        json.dump(R, open(S + '/ref.json', 'w')); subprocess.run(['node', H + '/../pros/front.mjs', S + '/ref.json', S + '/front.json'], check=True); F = json.load(open(S + '/front.json')); br = {}
        for i, f in F.items():
            if not f['same']: continue
            al = [a for a in A[i] if not (a[0] == '_' and a[1][3] - a[1][0] < .02)]; wi = [k for k, w in enumerate(f['w']) for _ in w['phones']]; b = [0] * len(f['w'])
            for u, v, w in zip(al, al[1:], al[2:]):
                if v[0] == '_': b[wi[u[2]]] = int(w[1][0] - u[1][3] >= .05)
            br[i] = b
        json.dump(br, open(S + '/breaks.json', 'w')); subprocess.run(['node', H + '/../pros/feats.mjs', S + '/front.json', S + '/breaks.json', S + '/feats.json'], check=True, cwd=S)
    F = json.load(open(S + '/feats.json')); br = json.load(open(S + '/breaks.json')); T = {r['id']: r['text'] for r in R}; o = {}
    for n, (i, f) in enumerate(F.items()):
        x, fs = sf.read(f'{B}wav/{i}.wav'); assert fs == FS; x = D.prep(x, fs); ph = [p['p'] for p in f['ph']]; wi = [p['w'] for p in f['ph']]; assert ph == [a[0] for a in A[i] if a[2] >= 0], i; t = times(A[i], br[i], wi); tt, g = pitch(x); v = np.isfinite(g)
        m = np.array([np.nanmedian(g[max(0, k - 40):k + 40]) for k in range(len(g))]); g[np.abs(g - m) > 9] = np.nan; v = np.isfinite(g); Y = []; O = []
        for s in f['syl']: z = anchors(*rime(s, f['ph'], t)); Y.append(np.interp(z, tt[v], g[v])); O.append([np.abs(tt[v] - u).min() < .02 for u in z])
        L = [colour(x, a, b) for a, b in t]; ps = np.zeros(len(br[i]))
        for k in range(len(t) - 1):
            if wi[k] != wi[k + 1] and br[i][wi[k]]: ps[wi[k]] = t[k + 1, 0] - t[k, 1]
        o[i] = dict(split=SP[i], t=t, pause=ps, y=np.array(Y), ok=np.array(O, float), lev=np.array([l[0] for l in L]), col=np.array([l[1] for l in L]), voi=np.array([np.mean(v[(tt >= a) & (tt < b)]) if ((tt >= a) & (tt < b)).any() else 0. for a, b in t]), t2=second(x, T[i], ph), f0=(tt, g))
        if n % 100 == 0: print(n, i, flush=True)
    pickle.dump(o, open(S + '/man.pkl', 'wb')); t2 = np.concatenate([q['t2'][:, 0] for q in o.values()]); print(len(o), 'sentences', len(t2), 'phones; both aligners', np.isfinite(t2).mean().round(3))
