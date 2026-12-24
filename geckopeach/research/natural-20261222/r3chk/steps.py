"""Level steps inside vowels: is the count a fault or the low pitch?   python3 steps.py <folder of say.mjs> ...
Share of steps over 6 dB between neighbours 5 ms apart, for each second of vowel, with energy windows of 10 ms (../join2chk/faults.py) and of two periods of the voice at that place. Last lines: the same for recordings (r3spk/data, V sentences)."""
import sys, json, pickle, numpy as np, soundfile as sf
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
def one(x, fs, ph, g):
    h = fs // 200; c = np.r_[0, np.cumsum(x ** 2)]; g = np.asarray(g); o = {'10 ms': [0, []], '2 periods': [0, []], 'low': [0, []]}; sec = 0
    for p, a, b in ph:
        if p not in V or b - a < .045: continue
        t = np.arange(a + .015, b - .015, .005); sec += len(t) * .005; k = np.clip(np.searchsorted(g, t), 1, len(g) - 1); T = np.clip(g[k] - g[k - 1], .003, .02)
        for n, w in (('10 ms', np.full(len(t), .01)), ('2 periods', 2 * T)):
            i = np.clip(((t - w / 2) * fs).astype(int), 0, len(x)); j = np.clip(((t + w / 2) * fs).astype(int), 0, len(x)); e = 10 * np.log10((c[j] - c[i]) / np.maximum(j - i, 1) + 1e-12); d = np.abs(np.diff(e)); o[n][0] += (d > 6).sum(); o[n][1] += [(round(float(t[q]), 2), p, round(float(d[q]), 1), round(float(1 / T[q]))) for q in np.where(d > 6)[0]]
    return o, sec
def show(n, R):
    s = sum(r[1] for r in R); L = [z[3] for r in R for z in r[0]['10 ms'][1]]; print('%-14s vowels %.0f s | steps over 6 dB for each second: window 10 ms %.2f, two periods %.2f | pitch at the 10 ms steps: median %.0f Hz' % (n, s, sum(r[0]['10 ms'][0] for r in R) / s, sum(r[0]['2 periods'][0] for r in R) / s, np.median(L) if L else 0), [z for r in R for z in r[0]['2 periods'][1]][:6])
for d in sys.argv[1:]: J = json.load(open(d + '/info.json')); show('/'.join(d.split('/')[-1:]), [one(*sf.read(f'{d}/{i}.wav'), q['phones'], q['gci']) for i, q in J.items()])
for s in ('bdl', 'rms', 'slt', 'clb'): D = pickle.load(open(f'/home/user/wt-diff-dl/r3spk/data/{s}.pkl', 'rb')); show('recording ' + s, [one(d['x'].astype(float), 16000, [(p, t[0], t[-1]) for p, t, _ in d['al']], d['gci']) for d in D.values() if d['split'] == 'V'])
