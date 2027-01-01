"""Do the melody and the times arrive in the SOUND?   python3 arrive.py <out of say.mjs> <texts.json> <numbers of say.mjs>     Praat against the points that the engine got; PocketSphinx: starts of the sounds, R less M, against what was asked. Also: control C against T, jumps of the pitch, clicks."""
import json, os, re, sys, types, numpy as np, soundfile as sf, parselmouth
from scipy.signal import firwin, fftconvolve
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../real-rhythm-20261230/scripts'); quiet = lambda x: (lambda e: e < e.max() - 40)(10 * np.log10(np.add.reduceat(np.asarray(x, float) ** 2, np.arange(0, len(x) // 240 * 240, 240)) / 240 + 1e-12)); sys.modules['lay'] = types.SimpleNamespace(read=None, lay=None, good=None, quiet=quiet, FS=48000); import borders
d, texts, numbers = sys.argv[1:]; T = json.load(open(texts)); N = json.load(open(numbers)); rms = lambda v: float(np.sqrt(np.mean(np.square(v))))
HI = firwin(201, 4000, pass_zero=False, fs=16000)
def jumps(x): y = fftconvolve(x, HI, 'same'); e = 10 * np.log10((y[:len(y) // 16 * 16].reshape(-1, 16) ** 2).mean(1) + 1e-9); top = 10 * np.log10((x ** 2).mean() + 1e-12); k = np.arange(12, len(e) - 12); side = np.max([e[k + s] for s in (-10, -8, -6, -4, 4, 6, 8, 10)], 0); return k[(e[k] - side > 12) & (e[k] > top - 30)]
def curve(f, w): x, fs = sf.read(f); p = parselmouth.Sound(x.astype(float), fs).to_pitch_ac(time_step=.005, pitch_floor=100 if w else 60, pitch_ceiling=450 if w else 300, octave_jump_cost=.6); h = p.selected_array['frequency']; return p.xs(), np.where(h > 0, 12 * np.log2(np.maximum(h, 1) / 100), np.nan)
OUT = {}; A = {}
for p, who in (('w', 'womanask2'), ('m', 'manask2')):
    U = {k: json.load(open(f'{d}/{p}{k}.json')) for k in 'TMR'}; E = {k: {} for k in 'TMR'}; L = {k: {} for k in 'TMR'}; K = {k: {} for k in 'TMRC'}
    for i in T:
        a, b = [sf.read(f'{d}/{p}{k}/5/{i}.wav')[0] for k in 'TC']; n = min(len(a), len(b)); K['C'][i] = 20 * np.log10(rms(a[:n] - b[:n]) / rms(a) + 1e-9)
        for k in 'TMR':
            s = U[k][i][0]; P = np.array(s['points']); t, y = curve(f'{d}/{p}{k}48/5/{i}.wav', p == 'w'); o = np.isfinite(y) & (t > P[0, 0]) & (t < P[-1, 0]); g = np.interp(t, P[:, 0], P[:, 1]); e = (y - g)[o]; off = np.median(e); ok = np.abs(e - off) < 5; E[k][i] = [rms(e[ok] - off), off, 100 * (1 - ok.mean()), np.corrcoef(y[o][ok], g[o][ok])[0, 1]]
            v = np.flatnonzero(np.isfinite(y[1:]) & np.isfinite(y[:-1]) & (t[1:] > P[0, 0])); j = np.abs(np.diff(y))[v]; K[k][i] = [len(jumps(sf.read(f'{d}/{p}{k}/{z}/{i}.wav')[0])) for z in (5, 6)] + [int((j > 2).sum())]
            w = N[who][i][0]; W = [[] for _ in w['words']]; [W[v].append(q['p']) for v, q in zip(w['of'], w['phones'])]; x, fs = sf.read(f'{d}/{p}{k}48/5/{i}.wav'); L[k][i] = borders.sphinx(x, W)
    print(p, 'control C less T, loudest error of 20 texts %.0f dB under the sound' % max(K['C'].values()))
    for k in 'TMR': q = np.array(list(E[k].values())); c = np.array(list(K[k].values())); print(p, k, 'pitch in the sound less the points: RMS %.2f semitones (worst text %.2f), shift %+.2f, places over 5 away %.1f %%, r %.3f | clicks in each clip %.2f, pitch steps over 2 semitones in 5 ms: %d in 20 texts' % (q[:, 0].mean(), q[:, 0].max(), q[:, 1].mean(), q[:, 2].mean(), q[:, 3].mean(), c[:, :2].mean(), c[:, 2].sum()))
    a, b, R = [], [], {}
    for i in T:
        if not (L['R'][i] and L['M'][i]): print('no borders', p, i); continue
        x = np.array(L['R'][i])[:, 0] - np.array(L['M'][i])[:, 0]; y = np.array([q['t0'] for q in U['R'][i][0]['phones']]) - [q['t0'] for q in U['M'][i][0]['phones']]; a.append(x); b.append(y); R[i] = [1e3 * rms(x - y), np.corrcoef(x, y)[0, 1]]
    a, b = np.concatenate(a), np.concatenate(b); print(p, 'R less M, starts of the sounds: asked %.0f ms RMS, found %.0f, difference %.0f, r %.3f' % (1e3 * rms(b), 1e3 * rms(a), 1e3 * rms(a - b), np.corrcoef(a, b)[0, 1]))
    OUT[p] = dict(pitch={k: {i: np.round(v, 3).tolist() for i, v in E[k].items()} for k in E}, clicks={k: K[k] for k in 'TMR'}, times={i: np.round(v, 2).tolist() for i, v in R.items()})
    lev = {k: np.concatenate([np.array(U[k][i][0]['levels'])[:, 1] for i in T]) * 10 for k in 'TMR'}; print(p, 'levels of the vowels, M less T RMS %.1f dB, R less M %.1f dB' % (rms(lev['M'] - lev['T']), rms(lev['R'] - lev['M'])))
json.dump(OUT, open(H + '/../data/arrive.json', 'w'))
