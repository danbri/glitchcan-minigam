"""Faults of the sound of say.mjs folders (README.md rule 5 and 6).   python3 faults.py <root with <voice>/s0..s3> <voices> [--draw <voice>]
Clipping, gaps in voiced phones, level steps (5 ms) in vowels, short high peaks away from stop releases, release size, pitch steps and pitch at the ends."""
import sys, json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
R = sys.argv[1]; VS = sys.argv[2].split(','); VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); SON = VOW | set('M N NG L R W Y'.split()); STOP = set('P T K B D G CH JH DX'.split()); VOICED = SON | set('V DH Z ZH B D G JH DX'.split())
db = lambda e: 10 * np.log10(np.maximum(e, 1e-12))
def frames(x, n, h): c = np.r_[0, np.cumsum(x ** 2)]; i = np.arange(0, len(x) - n, h); return (c[i + n] - c[i]) / n
def one(p, q):
    x, fs = sf.read(p); o = dict(clip=int((np.abs(x) >= .99).sum()), peak=np.abs(x).max(), sec=len(x) / fs, gap=[], step=[], click=[], pstep=[], vow=0, rms=db(np.mean(x ** 2)))
    h = fs // 200; e5 = db(frames(x, 2 * h, h)); t5 = (np.arange(len(e5)) * h + h) / fs   # 10 ms window, 5 ms hop
    hi = sosfiltfilt(butter(4, 6000, 'high', fs=fs, output='sos'), x); n = fs // 1000; a = db(frames(hi, n, n)); ta = (np.arange(len(a)) * n + n / 2) / fs; med = np.array([np.median(np.r_[a[max(0, i - 8):max(0, i - 2)], a[i + 3:i + 9]]) for i in range(len(a))])
    ph = q['phones']; lab = [p_ for p_, *_ in ph]; at = lambda t: next((k for k, z in enumerate(ph) if z[1] <= t < z[2]), -1); ref = np.percentile(e5, 95)
    for k, (z, t0, t1) in enumerate(ph):
        if z in SON:
            m = (t5 > t0 + .01) & (t5 < t1 - .01); s = e5[m] < ref - 45; run = 0
            for v, t in zip(s, t5[m]):
                run = run + 1 if v else 0
                if run == 5: o['gap'].append((round(float(t), 3), z))
        if z in VOW:
            m = np.where((t5 > t0 + .015) & (t5 < t1 - .015))[0]; o['vow'] += max(0, t1 - t0 - .03)
            if len(m) > 2: d = np.diff(e5[m]); o['step'] += [(round(float(t5[m[i]]), 3), z, round(float(d[i]), 1)) for i in np.where(np.abs(d) > 6)[0]]
    near = [(z[1] - .01, z[2] + .02) for z in ph if z[0] in STOP]
    for i in np.where((a - med > 15) & (a > db(1e-7) ) & (a > ref - 45))[0]:
        t = ta[i]
        if not any(u <= t <= v for u, v in near) and (not o['click'] or t - o['click'][-1][0] > .004): o['click'].append((round(float(t), 3), lab[at(t)] if at(t) >= 0 else '-', round(float(a[i] - med[i]), 1)))
    g = np.array(q['gci']); f = 1 / np.diff(g); c = (g[1:] + g[:-1]) / 2; v = np.array([(k := at(t)) >= 0 and lab[k] in VOICED for t in c]); st = 12 * np.log2(f / 100); d = np.abs(np.diff(st)); vv = np.array([(k := at(t)) >= 0 and lab[k] in VOW for t in c]); m = vv[1:] & vv[:-1] & (np.diff(c) < .03)
    o['pstep'] = [(round(float(c[i]), 3), round(float(d[i]), 1)) for i in np.where(m & (d > 3))[0]]; o['fmin'], o['fmax'] = f[v].min(), f[v].max(); o['move'] = float(np.std(st[v])); return o
if __name__ == '__main__':
    for n in VS:
        O = {(s, i): one(f'{R}/{n}/s{s}/{i}.wav', q) for s in range(4) for i, q in json.load(open(f'{R}/{n}/s{s}/info.json')).items()}; V = O.values(); S = sum(o['sec'] for o in V); vw = sum(o['vow'] for o in V)
        print('%s: %d files %.0f s | samples at 0.99: %d, peak %.2f | gaps %d | level steps over 6 dB in vowels %.2f /s of vowel (over 10 dB: %d) | short high peaks %.3f /s (n %d) | pitch %.0f to %.0f Hz, steps over 3 semitones %d | rms %.1f dB, SD %.2f between texts' % (n, len(O), S, sum(o['clip'] for o in V), max(o['peak'] for o in V), sum(len(o['gap']) for o in V), sum(len(o['step']) for o in V) / vw, sum(abs(z[2]) > 10 for o in V for z in o['step']), sum(len(o['click']) for o in V) / S, sum(len(o['click']) for o in V), min(o['fmin'] for o in V), max(o['fmax'] for o in V), sum(len(o['pstep']) for o in V), np.mean([o['rms'] for o in V]), np.std([o['rms'] for o in V])))
        for w in ('gap', 'step', 'click', 'pstep'):
            z = sorted(((*k, *r) for k, o in O.items() for r in o[w]), key=lambda r: -abs(r[-1]) if not isinstance(r[-1], str) else 0)[:10]; print('   ', w, z)
        json.dump({f'{k[1]}/s{k[0]}': {a: b for a, b in o.items()} for k, o in O.items()}, open(f'{R}/faults-{n}.json', 'w'), default=float)
