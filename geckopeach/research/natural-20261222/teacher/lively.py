"""How lively, how clean and how wide is a set of sentences? One program for all speakers.
  python3 lively.py measure <name> ...     W/src/<name>/{*.wav, texts.json} -> W/m/<name>.json    (names bdl, rms, slt, clb: 100 training sentences of ARCTIC, 6 words or more, by chance, seed 0; no T20, no V)
  python3 lively.py table [name ...]       the tables, Markdown
Pitch spread and speed, regular part, jitter, spread of phone lengths and of vowel levels: ../../controller-20261223/measure2/direct.py, not changed (16 kHz, PocketSphinx phones, the same phone means for all). The rest is here:
rate    phones a second, silence taken away            pause   silences of 0.1 s or more inside a sentence, for each 10 s of speech
s-pitch, s-rate, s-level   change from sentence to sentence: SD of the median pitch (semitones), of ln rate, of the level (dB)
noreg   part of the vowel time with no regular voice, or with a pitch under 0.6 x the median: creak, whisper, %        tilt   SD of the balance 0-1 kHz against 1-4 kHz between vowels, mean of each vowel removed, dB (pressed and soft voice)
S 8-11  level of S and Z in 8 to 11 kHz against 4 to 8 kHz, dB        edge   highest frequency where the spectrum of S and Z is less than 35 dB under its top, kHz
noise   quietest 2 % of the frames against the speech, dB (100 to 7500 Hz)      fall   how fast the sound can stop: the fastest 5 % of the level changes in 40 ms, dB, 500 to 4000 Hz (small = room)
throat  length against bdl, from F2, F3, F4 of 9 vowels (Praat, Burg, limit 5 kHz for men, 5.5 kHz for women)"""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, json, glob, numpy as np, soundfile as sf, parselmouth
from scipy.signal import resample_poly, butter, sosfiltfilt
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../controller-20261223/measure2'); import direct as D
W = '/home/user/wt-diff-dl/teacher/'; R3 = '/home/user/wt-diff-dl/r3spk/'; ARC = ('bdl', 'rms', 'slt', 'clb'); db = lambda v: 10 * np.log10(np.maximum(v, 1e-16)); FV = 'IY IH EH AE AA AH AO UW ER'.split(); BP = butter(4, [500, 4000], 'bandpass', fs=16000, output='sos'); LP1 = butter(4, [100, 1000], 'bandpass', fs=16000, output='sos'); LP2 = butter(4, [1000, 4000], 'bandpass', fs=16000, output='sos'); ALL = butter(4, [100, 7500], 'bandpass', fs=16000, output='sos')
def load(name):
    if name in ARC:
        sp = json.load(open(R3 + 'split.json')); R = [r for r in json.load(open(R3 + name + '/wav/ref.json')) if sp.get(r['id']) == 'train' and len(r['text'].split()) >= 6]; return [(r['id'], R3 + f'{name}/wav/{r["id"]}.wav', r['text']) for r in (R[k] for k in np.random.default_rng(0).permutation(len(R))[:100])]
    d = W + 'src/' + name; T = json.load(open(d + '/texts.json')); return [(k, f'{d}/{k}.wav', T[k]) for k in sorted(T)][:130]
def one(p, text):
    x, fs = sf.read(p); x = x.mean(1) if x.ndim > 1 else x; o = D.clip(x, fs, text); g = np.gcd(fs, 16000); y = resample_poly(x, 16000 // g, fs // g) if fs != 16000 else x; o['dur'] = len(x) / fs; o['x'] = {}
    fr = lambda z, w=400, h=80: np.convolve(z ** 2, np.ones(w) / w, 'same')[::h]
    e = fr(sosfiltfilt(ALL, y)); o['lev'] = float(db(e[e > .01 * np.percentile(e, 95)].mean())); o['quiet'] = np.sort(e)[:max(1, len(e) // 25)].tolist(); b = db(fr(sosfiltfilt(BP, y), 160, 80)); f = b[8:] - b[:-8]; ok = b[:-8] > np.percentile(b, 95) - 25; o['fall'] = f[ok].tolist()
    if not o['ph']: return o
    P = parselmouth.Sound(y, 16000); pt = P.to_pitch_ac(time_step=.005, pitch_floor=50, pitch_ceiling=500); tt, ff = pt.xs(), pt.selected_array['frequency']; md = o['f0'] or 100; fm = P.to_formant_burg(time_step=.005, max_number_of_formants=5, maximum_formant=5000 if md < 145 else 5500, window_length=.025); l1, l2 = db(fr(sosfiltfilt(LP1, y))), db(fr(sosfiltfilt(LP2, y))); nr = nv = 0; F = []; T = []; S = np.zeros(513); ns = 0; w = np.hanning(1024)
    for q, a, b_, _ in o['ph']:
        if q in D.VOW:
            m = (tt > a) & (tt < b_); nv += m.sum(); nr += ((ff[m] == 0) | (ff[m] < .6 * md)).sum(); c = int((a + b_) / 2 * 200)
            if c < len(l1): T.append([q, float(l1[c] - l2[c])])
            if q in FV and b_ - a > .05: v = [fm.get_value_at_time(k, (a + b_) / 2) for k in (1, 2, 3, 4)]; F.append([q] + v) if all(np.isfinite(v)) else 0
        if q in ('S', 'Z') and b_ - a > .05:
            c = int((a + b_) / 2 * fs); z = x[max(0, c - 512):max(0, c - 512) + 1024]
            if len(z) == 1024: S += np.abs(np.fft.rfft(z * w)) ** 2; ns += 1
    o.update(nr=int(nr), nv=int(nv), F=F, T=T, S=(S / max(1, ns)).tolist(), ns=ns, fs=fs); sp = [b - a for _, a, b, _ in o['ph']]; o['rate'] = len(sp) / sum(sp); o['pau'] = [round(v[1] - u[2], 2) for u, v in zip(o['ph'], o['ph'][1:]) if v[1] - u[2] >= .1]; o['sp'] = sum(sp); return o
def summ(name, base=None):
    J = json.load(open(W + f'm/{name}.json')); R = list(J.values()); v = D.mse(R); o = {k: v[k] for k in ('spread', 'slope', 'len', 'level', 'jitter', 'reg1', 'reg2', 'reg3')}; A = [r for r in R if r['ph']]; g = np.random.default_rng(0)
    def bs(f, Q=A): Q = list(Q); return (f(Q), float(np.std([f([Q[i] for i in g.integers(len(Q), size=len(Q))]) for _ in range(100)])))
    st = lambda r: 12 * np.log2(r['f0']); o['n'] = len(R); o['aligned'] = len(A); o['f0'] = float(np.median([r['f0'] for r in R if r['f0']])); o['dur'] = float(np.mean([r['dur'] for r in R])); o['rate'] = bs(lambda Q: float(sum(len(r['ph']) for r in Q) / sum(r['sp'] for r in Q))); o['pause'] = bs(lambda Q: 10 * sum(len(r['pau']) for r in Q) / sum(r['sp'] for r in Q)); q = [p for r in A for p in r['pau']]; o['pause_s'] = float(np.median(q)) if q else np.nan
    o['s-pitch'] = bs(lambda Q: float(np.std([st(r) for r in Q if r['f0']]))); o['s-rate'] = bs(lambda Q: float(np.std([np.log(r['rate']) for r in Q]))); o['s-level'] = bs(lambda Q: float(np.std([r['lev'] for r in Q]))); o['noreg'] = bs(lambda Q: 100 * sum(r['nr'] for r in Q) / max(1, sum(r['nv'] for r in Q)))
    def tilt(Q): T = [t for r in Q for t in r['T']]; m = {p: np.mean([b for a, b in T if a == p]) for p in {a for a, _ in T}}; return float(np.std([b - m[a] for a, b in T]))
    o['tilt'] = bs(tilt); S = sum(np.array(r['S']) * r['ns'] for r in A); fs = A[0]['fs']; f = np.arange(513) * fs / 1024; bd = lambda a, b: db(S[(f >= a) & (f < b)].mean()); o['S8'] = float(bd(8000, 11000) - bd(4000, 8000)) if fs >= 22050 else np.nan; o['S11'] = float(bd(11000, 15000) - bd(4000, 8000)) if fs >= 32000 else np.nan; s = db(np.convolve(S, np.ones(9) / 9, 'same')); o['edge'] = float(f[np.where(s > s.max() - 35)[0].max()] / 1000); o['fs'] = fs
    lv = db(np.mean([10 ** (r['lev'] / 10) for r in R])); o['noise'] = float(db(np.median(np.sort(np.concatenate([np.array(r['quiet']) / 10 ** (r['lev'] / 10) for r in R]))[:sum(len(r['quiet']) for r in R) // 2]))); o['fall'] = float(-np.percentile(np.concatenate([r['fall'] for r in R]), 5))
    F = {p: np.median([v[1:] for r in A for v in r['F'] if v[0] == p], 0) for p in FV if sum(v[0] == p for r in A for v in r['F']) >= 5}; o['F'] = {p: v.round().tolist() for p, v in F.items()}
    if base: o['throat'] = float(np.exp(np.median([np.log(base[p][k] / F[p][k]) for p in F if p in base for k in (1, 2, 3)]))); o['throat34'] = float(np.exp(np.median([np.log(base[p][k] / F[p][k]) for p in F if p in base for k in (2, 3)])))
    return o
if __name__ == '__main__':
    os.makedirs(W + 'm', exist_ok=True); c, N = sys.argv[1], sys.argv[2:]
    if c == 'measure':
        for n in N:
            if os.path.exists(W + f'm/{n}.json'): continue
            J = {k: one(p, t) for k, p, t in load(n)}; [r.pop('x', 0) for r in J.values()]; json.dump(J, open(W + f'm/{n}.json', 'w')); print(n, len(J), 'aligned', sum(r['ph'] is not None for r in J.values()), flush=True)
    else:
        N = N or ['bdl', 'rms', 'slt', 'clb'] + sorted(os.path.basename(p)[:-5] for p in glob.glob(W + 'm/*.json') if os.path.basename(p)[:-5] not in ARC); B = summ('bdl')['F']; O = {n: summ(n, B) for n in N}; json.dump(O, open(H + '/lively.json', 'w'), indent=0)
        def row(t, K): print('\n| ' + ' | '.join(['speaker'] + [k for k, _ in K]) + ' |\n|' + '---|' * (len(K) + 1)); [print('| ' + ' | '.join([n] + [(f % O[n][k] if not isinstance(O[n][k], tuple) else f % O[n][k][0] + ' +- ' + f % O[n][k][1]) for k, f in K]) + ' |') for n in N]
        row('', [('n', '%d'), ('aligned', '%d'), ('dur', '%.1f'), ('f0', '%.0f'), ('spread', '%.2f'), ('slope', '%.1f'), ('len', '%.3f'), ('level', '%.2f'), ('rate', '%.1f'), ('pause', '%.2f'), ('pause_s', '%.2f'), ('s-pitch', '%.2f'), ('s-rate', '%.3f'), ('s-level', '%.1f')])
        row('', [('noreg', '%.1f'), ('tilt', '%.2f'), ('jitter', '%.2f'), ('reg1', '%.1f'), ('reg2', '%.1f'), ('reg3', '%.1f'), ('fs', '%d'), ('S8', '%.1f'), ('S11', '%.1f'), ('edge', '%.1f'), ('noise', '%.0f'), ('fall', '%.1f'), ('throat', '%.3f'), ('throat34', '%.3f')])
