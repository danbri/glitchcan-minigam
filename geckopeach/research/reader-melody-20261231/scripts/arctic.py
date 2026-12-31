"""Recordings of CMU ARCTIC -> the numbers of collect.py. Times of the sounds: PocketSphinx with our own sounds (real-rhythm-20261230/scripts/borders.py).   python3 arctic.py <texts.json> <folder with <reader>/<id>.wav> <out.pkl>"""
import json, os, pickle, subprocess, sys, numpy as np, soundfile as sf, librosa
H = os.path.dirname(os.path.abspath(__file__)); from collect2 import pitch, level
sys.path.insert(0, H + '/../../real-rhythm-20261230/scripts'); import types; quiet = lambda x: (lambda e: e < e.max() - 40)(10 * np.log10(np.add.reduceat(np.asarray(x, float) ** 2, np.arange(0, len(x) // 240 * 240, 240)) / 240 + 1e-12)); sys.modules['lay'] = types.SimpleNamespace(read=None, lay=None, good=None, quiet=quiet, FS=48000); import borders
J = json.load(open(sys.argv[1])); P = json.loads(subprocess.run(['node', H + '/../../real-rhythm-20261230/repair/say.mjs'], input=json.dumps(J), capture_output=True, text=True, check=True).stdout); o = []; bad = []
for r in sorted(os.listdir(sys.argv[2])):
    for i, t in J.items():
        f = f'{sys.argv[2]}/{r}/{i}.wav'
        if not os.path.exists(f): continue
        x, sr = sf.read(f); W = [w for p in P[i] for w in p['words']]; b = borders.sphinx(librosa.resample(x, orig_sr=sr, target_sr=48000, res_type='soxr_hq'), [[p for p, _ in w['phones']] for w in W])
        if not b: bad.append((r, i)); continue
        y = pitch(x, sr); k = 0; w_, p_ = [], []
        for w in W:
            n = len(w['phones']); c = [(round(float(u) + .01, 3), round(float(v) + .01, 3)) for u, v in b[k:k + n]]; k += n; w_.append((c[0][0], c[-1][1], w['text'].lower())); p_ += [(u, v, q + ('' if s is None else str(s))) for (u, v), (q, s) in zip(c, w['phones'])]
        o.append(dict(id=f'arctic_{i}_0_0', reader=r, text=t, words=w_, phones=p_, t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr))
pickle.dump(o, open(sys.argv[3], 'wb')); print(len(o), 'recordings; no borders:', bad)
