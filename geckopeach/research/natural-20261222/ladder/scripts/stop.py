"""Is our word-final /p/ a /p/? python3 -I stop.py <work> <out.json> [engine folders]
For each word-final /p t k/ (vowel before, consonant after): formants F1-F3 (Burg, limit 5 kHz) in the vowel centre and in its last 15 ms of voicing; the slope over the last 40 ms;
length of the vowel, of the closure and of the release; the level of the release (loudest 5 ms, over 1 kHz) against the vowel; its share over 4 kHz; the spectrum of the vowel end (mel-cepstra 1-12 minus the centre).
Then a linear classifier /p/ against /t/, trained on three men and tested on the fourth and on the engine (its transition features apart from its release features)."""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings; warnings.filterwarnings('ignore')
from cross import *
from meas import MB, db, level
from scipy.fft import dct
W, out = sys.argv[1:3]; ENG = (sys.argv[3] if len(sys.argv) > 3 else 'eng').split(','); tok = json.load(open(W + '/stop/tok.json')); MEN = ['bdl', 'rms', 'aew', 'jmk']
def feats(x, ph, k):
    """ph[k] is the stop, ph[k-1] the vowel."""
    v, s = ph[k - 1], ph[k]; a, b = max(0, v['t0'] - .1), s['t1'] + .12; seg = x[int(a * FS):int(b * FS)]
    f0 = pitch(seg) if len(seg) > 1200 else None; n = len(f0); t = a + np.arange(n) * .005
    e = np.array([np.mean(seg[max(0, i * HOP - 64):i * HOP + 64] ** 2) for i in range(n)]) + 1e-12; L = 10 * np.log10(e); vi = (t >= v['t0']) & (t < v['t1'] + .02); lv = np.percentile(L[vi], 80)
    # end of the vowel: last frame less than 12 dB under it, searched round the aligned boundary
    c = np.flatnonzero((t >= v['t0'] + .02) & (t < s['t1']) & (L > lv - 12)); 
    if len(c) < 5: return None
    j = np.flatnonzero(np.diff(c) > 2); ve = c[j[0]] if len(j) else c[-1]
    if t[ve] - v['t0'] < .025: return None
    fo = parselmouth.Sound(seg, FS).to_formant_burg(.005, 5, 5000, .02, 50); F = lambda q, tt: fo.get_value_at_time(q, tt - a)
    m = v['t0'] + .5 * (t[ve] - v['t0']); o = {}
    for q in (1, 2, 3):
        o[f'F{q}mid'] = np.nanmedian([F(q, m + z) for z in (-.01, 0, .01)]); o[f'F{q}end'] = np.nanmedian([F(q, t[ve] - z) for z in (.002, .006, .010)]); o[f'dF{q}'] = 100 * np.log(o[f'F{q}end'] / np.nanmedian([F(q, t[ve] - z) for z in (.035, .04, .045)]))
    E = env(seg, np.zeros(n)); M = db(10 ** (E / 10) @ MB.T); C = dct(M, norm='ortho', axis=1)[:, 1:13]; mi = int(round((m - a) / .005)); C = C[max(0, ve - 1):ve + 1].mean(0) - C[max(0, mi - 1):mi + 2].mean(0)
    # closure: from the vowel end to the release = first rise over 1 kHz of 8 dB from the closure floor
    hp = sosfiltfilt(butter(4, 1000, 'high', fs=FS, output='sos'), seg); h = np.array([np.mean(hp[max(0, i * HOP - 40):i * HOP + 40] ** 2) for i in range(n)]) + 1e-12; H = 10 * np.log10(h)
    r = np.arange(ve + 2, min(n, int(round((s['t1'] + .06 - a) / .005)))); 
    if len(r) < 3: return None
    fl = np.minimum.accumulate(H[r]); up = np.flatnonzero((H[r] > fl + 10) & (H[r] > lv - 45)); on = r[up[0]] if len(up) else r[-1]; o['clos'] = 1000 * (t[on] - t[ve]); o['vow'] = 1000 * (t[ve] - v['t0'])
    w = seg[on * HOP - 40:on * HOP + 200]
    if len(w) < 200: return None
    S = np.abs(np.fft.rfft(w * np.hanning(len(w)), 512)) ** 2; f = np.fft.rfftfreq(512, 1 / FS); T = S[f > 500].sum()
    o['rel_lev'] = max(H[on:on + 3]) - lv; o['rel_hi'] = 10 * np.log10(S[f > 4000].sum() / T); o['rel_lo'] = 10 * np.log10(S[(f > 500) & (f < 1500)].sum() / T); o['rel_cog'] = float((S * f)[f > 500].sum() / T); o['floor'] = fl.min() - lv
    return {**{q: float(z) for q, z in o.items()}, 'C': C.round(4).tolist()}
rows = []
for s in MEN + ENG:
    d = f'{W}/stop/{s}'; eng = s in ENG; R = {r['id']: r['phones'] for r in json.load(open(W + '/stop/bdl/ref.json'))} if eng else {r['id']: r['phones'] for r in json.load(open(d + '/ref.json'))}; PL = json.load(open(d + '/planned.json')) if eng else None; n = 0
    for z in tok:
        if z['i'] not in R: continue
        ph = R[z['i']]
        if eng:
            if [p['p'] for p in ph] != [p['p'] for p in PL[z['i']]]: continue
            ph = [{**p, **q} for p, q in zip(ph, PL[z['i']])]
        k = max(j for j, p in enumerate(ph) if p['wi'] == z['wi'])
        if ph[k]['p'] != z['p']: continue
        o = feats(rd(f"{d}/{z['i']}.wav"), ph, k)
        if o: rows.append({'s': s, **z, **o}); n += 1
    print(s, n, flush=True)
json.dump(rows, open(out, 'w'))
