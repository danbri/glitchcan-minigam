"""What each switch of src/physics.js does to the sound, in numbers.
  python3 measure.py <folder of join/say.mjs> [...]          one line for each folder
  python3 measure.py --man <parquet with column audio> [n]   the same measures for recordings
Vowel times come from info.json; for recordings the voiced parts of Praat stand in, so compare level SD and rhythm only between renders."""
import json, sys, io
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
db = lambda e: 10 * np.log10(np.maximum(e, 1e-12))
def bands(x, fs, edges):
    n = 1024; w = np.hanning(n); k = range(0, max(1, len(x) - n), n // 2); P = np.mean([np.abs(np.fft.rfft(w * x[i:i + n])) ** 2 for i in k], 0) if len(x) > n else np.abs(np.fft.rfft(x, n)) ** 2
    f = np.fft.rfftfreq(n, 1 / fs); return [db(P[(f >= a) & (f < b)].sum()) for a, b in edges]
B = [(60, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000)]
def one(x, fs, info=None):
    o = {}; s = parselmouth.Sound(x.astype(float), fs); p = s.to_pitch_ac(time_step=.005, pitch_floor=50, pitch_ceiling=300); f = p.selected_array['frequency']; t = p.xs(); v = f > 0
    st = 12 * np.log2(f[v] / 100); o['pitch SD st'] = st.std(); o['median Hz'] = np.median(f[v]); o['last Hz'] = np.median(f[v][-12:])
    pp = call(s, 'To PointProcess (periodic, cc)', 50, 300)
    o['jitter %'] = 100 * call(pp, 'Get jitter (local)', 0, 0, .0001, .03, 1.5); o['shimmer %'] = 100 * call([s, pp], 'Get shimmer (local)', 0, 0, .0001, .03, 1.5, 2)
    o['HNR dB'] = call(s.to_harmonicity_cc(), 'Get mean', 0, 0)
    vv = np.interp(np.arange(len(x)) / fs, t, v.astype(float)) > .5; o['rms dB'] = db(np.mean(x[vv] ** 2)); b = bands(x[vv], fs, B); o['bands re 500-1000'] = [round(q - b[1], 1) for q in b]; o['peak'] = abs(x).max(); o['dur'] = len(x) / fs
    if info:
        ph = info['phones']; vow = [(a, c) for q, a, c in ph if q in V]; L = np.array([db(np.mean(x[int(a * fs):int(c * fs)] ** 2)) for a, c in vow]); o['vowel level SD dB'] = L.std(); o['level fall dB'] = L[:max(1, len(L) // 3)].mean() - L[-max(1, len(L) // 3):].mean()
        H = np.array([(lambda q: q[3] - q[0])(bands(x[int(a * fs):int(c * fs)], fs, B)) for a, c in vow]); o['tilt per dB'] = np.polyfit(L, H, 1)[0]
        g = np.array(info['gci']); mg = (g[1:] + g[:-1]) / 2; lf = -12 * np.log2(np.diff(g)); G = [np.convolve(lf[(mg > a) & (mg < c)], np.ones(3) / 3, 'valid') for a, c in vow]; G = [q for q in G if len(q) > 1]; o['pitch movement in vowels st/s'] = sum(abs(np.diff(q)).sum() for q in G) / sum(c - a for a, c in vow); mm = np.array([np.median(q) for q in G]); o['pitch SD between vowels st'] = (mm - np.polyval(np.polyfit(np.arange(len(mm)) + 0., mm, 1), np.arange(len(mm)) + 0.)).std(); d = np.log([c - a for a, c in vow]); o['vowel length SD ln'] = d.std(); o['speech s'] = sum(c - a for _, a, c in ph); y = s.to_formant_burg(maximum_formant=5000)
        F = np.array([[y.get_value_at_time(k, (a + c) / 2) for k in (1, 2)] for a, c in vow]); F = F[np.isfinite(F).all(1)]; o['F1 F2 SD Hz'] = [round(q) for q in F.std(0)]
        o['quiet'] = x[:int((ph[0][1] - .03) * fs)]; o['pauses'] = [ph[i + 1][1] - ph[i][2] for i in range(len(ph) - 1) if ph[i + 1][1] - ph[i][2] > .03]
        if len(o['quiet']) > .1 * fs: q = o['quiet']; m = [db(np.mean(q[i:i + 480] ** 2)) - o['rms dB'] for i in range(0, len(q) - 480, 240)]; o['breath peak re voice dB'] = max(m); o['breath s'] = sum(k > max(m) - 10 for k in m) * .005
        o.pop('quiet'); o['pauses'] = np.mean(o['pauses']) if o['pauses'] else np.nan
    return o
def table(name, R):
    keys = [k for k in R[0]] if len(R) else []; keys = list(dict.fromkeys(k for r in R for k in r)); print(name + ': ' + '; '.join(k + ' ' + (str([round(float(q), 1) for q in np.mean([r[k] for r in R if k in r], 0)]) if isinstance(R[0].get(k), list) else f'{np.nanmax([r[k] for r in R]) if k == "peak" else np.nanmean([r[k] for r in R if k in r]):.2f}') for k in keys), flush=True)
if sys.argv[1] == '--man':
    import pyarrow.parquet as pq
    T = pq.read_table(sys.argv[2]); c = [a for a in T.column_names if 'audio' in a][0]; R = []
    for i in range(int(sys.argv[3]) if len(sys.argv) > 3 else 40): x, fs = sf.read(io.BytesIO(T[c][i].as_py()['bytes'])); R.append(one(x, fs))
    table('recordings', R)
else:
    for d in sys.argv[1:]: I = json.load(open(d + '/info.json')); table(d.rstrip('/').split('/')[-1], [one(*sf.read(f'{d}/{k}.wav'), I[k]) for k in I])
