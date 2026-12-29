"""Levels of single sounds in real speech against ours, in the same texts. The reader has no labels: his sound and ours are laid on each other (DTW on 40 mel bands under 7.5 kHz), and the borders of our sounds are taken over to him.
  python3 real.py <out.json> <our folder> <name>=<folder of the reader> ...   (same ids; the folder of our form has all of them)
Prints the middle level of each sound in each voice against its own vowels, dB, 3-7, 7.5-9.5, 9.5-11, 12-20 kHz and loudness, and for our voice in the texts of all readers. A sound counts only if the borders keep 25 ms or more.
Test of the method: af_heart as a "reader" has known borders; `known=` as name prints the error of the borders."""
import glob, json, os, sys, numpy as np, soundfile as sf, librosa
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from sounds import V, OPEN, load, sound, kinds, spec, db, W, L, K, SHOW
def mel(x):
    y = librosa.resample(x.astype(np.float32), orig_sr=48000, target_sr=16000); m = np.log(librosa.feature.melspectrogram(y=y, sr=16000, n_fft=400, hop_length=80, n_mels=40, fmax=7500) + 1e-6); m = np.maximum(m, m.max() - 11); m = (m - m.mean(1, keepdims=True)) / m.std(1, keepdims=True); d = np.diff(m, axis=1, prepend=m[:, :1]); return np.r_[m, 2 * d]
def borders(ours, x, y):
    a, b = mel(x), mel(y); _, w = librosa.sequence.dtw(a, b, metric='euclidean', step_sizes_sigma=np.array([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1]]), weights_mul=np.array([1., 1.5, 1.5, 2.2, 2.2])); w = w[::-1]; f = lambda t: float(np.interp(t, w[:, 0] * .005, w[:, 1] * .005)); return [dict(p=q['p'], t0=f(q['t0']), t1=f(q['t1'])) for q in ours]
if __name__ == '__main__':
    out, mine, *R = sys.argv[1:]; J = {}; O = load(mine, .011); C = 'low b7 b9 top loud'.split(); G = {}
    def add(name, o):
        for n, q in enumerate(o['P']):
            if q['t1'] - q['t0'] < .025: continue
            r = sound(o, n)
            for k in kinds(o['P'], n) if r else []: G.setdefault(name, {}).setdefault(k, []).append([r[c] for c in C])
    used = set()
    for a in R:
        name, d = a.split('='); S = {}; err = []
        for f in sorted(glob.glob(d + '/*.wav')):
            i = os.path.basename(f)[:-4]
            if i not in O: continue
            y, _ = sf.read(f); P = borders(O[i]['P'], O[i]['x'], y); S[i] = dict(x=y, S=spec(y), P=P); used.add((name, i))
            if name == 'known':
                import difflib; Q = json.load(open(f[:-3] + 'json'))
                for b in difflib.SequenceMatcher(None, [q['p'] for q in P], [q['p'] for q in Q], autojunk=False).get_matching_blocks(): err += [(P[b.a + z]['t0'] - Q[b.b + z]['t0']) * 1000 for z in range(b.size)]
        ref = np.concatenate([o['S'][int(q['t0'] * 500):int(q['t1'] * 500)] for o in S.values() for q in o['P'] if q['p'] in V]).mean(0)
        for o in S.values(): o['r'], o['rk'], o['loudest'] = db(ref[W].sum()), db((ref * K)[L].sum()), 0; add(name, o)
        if err: print('error of the borders, ms: middle %.0f, middle size %.0f, 90 %% %.0f' % (np.median(err), np.median(np.abs(err)), np.quantile(np.abs(err), .9)))
    for i, o in O.items(): add('ours', o)
    N = ['ours', *[a.split('=')[0] for a in R]]
    for c, t in enumerate(C):
        print(t.ljust(9) + ''.join('%8s' % n[-7:] for n in N) + '   lowest and highest reader, middle')
        for k in SHOW:
            v = [np.median([r[c] for r in G[n].get(k, [])]) if len(G[n].get(k, [])) > 4 else np.nan for n in N]
            if np.isfinite(v[0]): print('%-3s %4d ' % (k, len(G['ours'][k])) + ''.join('%8.1f' % z for z in v) + ('   %.1f %.1f  %.1f' % (np.nanmin(v[1:]), np.nanmax(v[1:]), np.nanmedian(v[1:])) if np.isfinite(v[1:]).any() else '')); J.setdefault(t, {})[k] = {n: round(float(z), 1) for n, z in zip(N, v) if np.isfinite(z)}
    json.dump(J, open(out, 'w'), indent=0)
