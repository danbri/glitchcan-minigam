"""Levels of each sound in 14 bands, for readers and for our voices. Borders of the readers: DTW against our sound (../../high-sounds-20261229/scripts/check/real.py).
  python3 measure.py readers <folder of readers> <our folder, woman> <our folder, man> <halves.json> <out folder> [mic2]
  python3 measure.py ours <our folder> <out.json>
A file: { sounds: [[kind of sound, text, 14 levels, loudness]] dB against the own vowels, long: thirds of an octave, noise } """
import glob, json, os, sys, numpy as np, soundfile as sf
from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../high-sounds-20261229/scripts/check')
import real; from sounds import V, spec, kinds, db, F, K, L, W
EDGE = [80, 250, 500, 1000, 1500, 2000, 3000, 4000, 5500, 7500, 9500, 11000, 12500, 14000, 16000]; B = [(F >= a) & (F < b) for a, b in zip(EDGE, EDGE[1:])]
THIRD = [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000]
def mel(x): # as in real.py, but a band that is empty in the whole text gives 0 and not NaN
    import librosa; y = librosa.resample(x.astype(np.float32), orig_sr=48000, target_sr=16000); m = np.log(librosa.feature.melspectrogram(y=y, sr=16000, n_fft=400, hop_length=80, n_mels=40, fmax=7500) + 1e-6); m = np.maximum(m, m.max() - 11); m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-3); return np.r_[m, 2 * np.diff(m, axis=1, prepend=m[:, :1])]
real.mel = mel; borders = real.borders
def thirds(x):
    n = 2400; w = np.hanning(n); m = len(x) // 1200 - 1; p = (np.abs(np.fft.rfft(np.stack([x[i * 1200:i * 1200 + n] * w for i in range(m)]), axis=1)) ** 2); return p
def person(O, noise=True):
    """O: id -> x, P (sounds with times)"""
    S = {i: spec(o['x']) for i, o in O.items()}; al = np.concatenate(list(S.values())); e = al[:, 3:80].sum(1); q = al[e <= np.quantile(e, .04)].mean(0) if noise else np.zeros(len(F)); clean = lambda m: np.maximum(m - q, .1 * m)
    ref = clean(np.concatenate([S[i][int(q_['t0'] * 500):int(q_['t1'] * 500)] for i, o in O.items() for q_ in o['P'] if q_['p'] in V]).mean(0)); r, rk = db(ref[W].sum()), db((ref * K)[L].sum()); R = []
    for i, o in O.items():
        for n, s in enumerate(o['P']):
            a, b = int(s['t0'] * 500), int(s['t1'] * 500) + (5 if s['p'] in 'PTKBDG' else 0)
            if s['t1'] - s['t0'] < .025 or b - a < 3 or len(S[i][a:b]) < 3: continue
            m = clean(S[i][a:b].mean(0)); v = [round(float(db(m[c].sum()) - r), 1) for c in B]; l = round(float(db((m * K)[L].sum()) - rk), 1); R += [[k, i, v, l] for k in kinds(o['P'], n)]
    T = [thirds(o['x'][int(o['P'][0]['t0'] * 48000):int(o['P'][-1]['t1'] * 48000)]) for o in O.values()]; T = np.concatenate(T); h = np.fft.rfftfreq(2400, 1 / 48000); e = T[:, 5:400].sum(1); z = T[e <= np.quantile(e, .04)].mean(0) if noise else 0; m = T.mean(0); m = np.maximum(m - z, .1 * m); t = [m[(h >= f / 2 ** (1 / 6)) & (h < f * 2 ** (1 / 6))].sum() for f in THIRD]; t = db(np.array(t)) - db(m[4:560].sum())
    return dict(sounds=R, long=[round(float(v), 1) for v in t], noise=[round(float(db(q[c].sum()) - r), 1) for c in B] if noise else None)
def ours(d, late=.011): return {os.path.basename(f)[:-4]: dict(x=sf.read(f)[0], P=[dict(q, t0=q['t0'] + late, t1=q['t1'] + late) for q in json.load(open(f[:-3] + 'json'))]) for f in sorted(glob.glob(d + '/*.wav'))}
def reader(a):
    s, d, mine, out, mic = a; O = {}
    for f in sorted(glob.glob(f'{d}/{s}/*.flac')):
        i = os.path.basename(f)[:-5]
        if '.' in i:
            i, m = i.split('.')
            if m != mic: continue
        g = f'{mine}/{i}.wav'
        if not os.path.exists(g): continue
        x, _ = sf.read(f); y, _ = sf.read(g); P = [dict(q, t0=q['t0'] + .011, t1=q['t1'] + .011) for q in json.load(open(g[:-3] + 'json'))]; 
        try: O[i] = dict(x=x, P=borders(P, y, x))
        except Exception: print('left out, no path:', i) # one sound is more than 3 times as long as the other
   
    r = person(O); r['texts'] = sorted(O); json.dump(r, open(f'{out}/{s}.json', 'w')); print(s, len(O), flush=True)
if __name__ == '__main__':
    if sys.argv[1] == 'ours': json.dump(person(ours(sys.argv[2]), False), open(sys.argv[3], 'w'))
    else:
        d, w, m, h, out = sys.argv[2:7]; mic = (sys.argv[7:] + ['mic2'])[0]; os.makedirs(out, exist_ok=True); J = json.load(open(h))
        with Pool(3) as p: p.map(reader, [(s, d, w if v['sex'] == 'F' else m, out, mic) for s, v in J.items() if not os.path.exists(f'{out}/{s}.json')], chunksize=1)
