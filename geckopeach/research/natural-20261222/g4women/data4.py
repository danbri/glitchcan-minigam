"""What each of the four speakers did in each sentence: times, pitch, level (as ../vary/data.py, for one speaker).   python3 data4.py <scratch folder> bdl|rms|slt|clb     -> <scratch>/<speaker>/{front,breaks,feats,sig}.json, <speaker>/m.pkl
split: train, V, T20 (T20 is stored; no program here reads it before the choice). Sentences after b0450 are not in the source folder."""
import sys, os, json, pickle, subprocess
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../vary'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import data as D, numpy as np, soundfile as sf, parselmouth
from pdata import times, rime, anchors
S, spk = sys.argv[1].rstrip('/'), sys.argv[2]; O = f'{S}/{spk}'; os.makedirs(O, exist_ok=True); B = f'/home/user/wt-diff-dl/r3spk/{spk}/'; FS = 16000
LIM = dict(bdl=(60, 300), rms=(50, 260), slt=(90, 400), clb=(90, 400))[spk]
def pitch(x): p = parselmouth.Sound(x, FS).to_pitch_ac(time_step=.005, pitch_floor=LIM[0], pitch_ceiling=LIM[1]); f = p.selected_array['frequency']; return p.xs(), np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 100), np.nan)
if __name__ == '__main__':
    SP = json.load(open(B + '../split.json')); R = [r for r in json.load(open(B + 'ref/ref.json')) if SP.get(r['id']) in ('train', 'V', 'T20')]; A = json.load(open(B + 'al.json')); assert max(r['id'][4:] for r in R) <= 'b0450'
    json.dump(R, open(O + '/ref.json', 'w')); subprocess.run(['node', H + '/../pros/front.mjs', O + '/ref.json', O + '/front.json'], check=True); F = json.load(open(O + '/front.json')); br = {}
    for i, f in F.items():
        if not f['same'] or i not in A: continue
        al = [a for a in A[i] if not (a[0] == '_' and a[1][3] - a[1][0] < .02)]; wi = [k for k, w in enumerate(f['w']) for _ in w['phones']]; b = [0] * len(f['w'])
        for u, v, w in zip(al, al[1:], al[2:]):
            if v[0] == '_': b[wi[u[2]]] = int(w[1][0] - u[1][3] >= .05)
        br[i] = b
    json.dump(br, open(O + '/breaks.json', 'w')); subprocess.run(['node', H + '/../pros/feats.mjs', O + '/front.json', O + '/breaks.json', O + '/feats.json'], check=True, cwd=O)
    F = json.load(open(O + '/feats.json')); T = {r['id']: r['text'] for r in R}; o = {}
    for n, (i, f) in enumerate(F.items()):
        x, fs = sf.read(f'{B}wav/{i}.wav'); assert fs == FS; x = D.D.prep(x, fs); ph = [p['p'] for p in f['ph']]; wi = [p['w'] for p in f['ph']]; assert ph == [a[0] for a in A[i] if a[2] >= 0], i; t = times(A[i], br[i], wi); tt, g = pitch(x); v = np.isfinite(g)
        m = np.array([np.nanmedian(g[max(0, k - 40):k + 40]) if v[max(0, k - 40):k + 40].any() else np.nan for k in range(len(g))]); g[np.abs(g - m) > 9] = np.nan; v = np.isfinite(g); Y = []; K = []
        for s in f['syl']: z = anchors(*rime(s, f['ph'], t)); Y.append(np.interp(z, tt[v], g[v])); K.append([np.abs(tt[v] - u).min() < .02 for u in z])
        ps = np.zeros(len(br[i]))
        for k in range(len(t) - 1):
            if wi[k] != wi[k + 1] and br[i][wi[k]]: ps[wi[k]] = t[k + 1, 0] - t[k, 1]
        o[i] = dict(split=SP[i], t=t, pause=ps, y=np.array(Y), ok=np.array(K, float), lev=np.array([D.colour(x, a, b)[0] for a, b in t]), t2=D.second(x, T[i], ph), f0=(tt, g))
        if n % 200 == 0: print(spk, n, i, flush=True)
    pickle.dump(o, open(O + '/m.pkl', 'wb')); t2 = np.concatenate([q['t2'][:, 0] for q in o.values()]); y = np.concatenate([q['y'][q['ok'] > 0] for q in o.values() if q['split'] == 'train']); print(spk, len(o), 'sentences', len(t2), 'phones; both aligners', np.isfinite(t2).mean().round(3), 'pitch median %.2f semitones over 100 Hz, SD %.2f' % (np.median(y), y.std()))
