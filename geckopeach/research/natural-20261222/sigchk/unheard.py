"""Faults that the judges do not hear (README.md, list in section 1).   python3 unheard.py <root with <net>-s0..s3> <net> ... [--json out]
Peak after the page gain 1.12, level over 8 kHz, sound in pauses, clicks and steps (../join2chk/faults.py), fixed tones."""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../join2chk'); import faults as F
A = sys.argv[1:]; out = A[A.index('--json') + 1] if '--json' in A else None; A = A[:A.index('--json')] if out else A; R = A[0]; B = ((200, 1000), (1000, 2500), (2500, 4000), (4000, 8000), (8000, 11000), (11000, 16000), (16000, 23000)); db = lambda e: 10 * np.log10(np.maximum(e, 1e-14)); J = {}
print('%-6s %5s | %-41s | %-23s | %-17s | %6s %6s %5s | %s' % ('net', 'peak', 'vowels, bands re 0.2-4 kHz, dB: .2-1 1-2.5 2.5-4 4-8 8-11 11-16 16-23', 'all speech 8-11 11-16 16-23', 'pauses, start', 'clicks', 'steps', 'gaps', 'fixed tone: dB over neighbours, Hz'))
for n in A[1:]:
    pv, pa, pau, sta, LT, ck, st, vw, sec, gap, pk, bad = [], [], [], [], [], 0, 0, 0., 0., 0, 0., 0
    for s in range(4):
        d = f'{R}/{n}-s{s}'; I = json.load(open(d + '/info.json'))
        for i, q in I.items():
            x, fs = sf.read(f'{d}/{i}.wav'); bad += not np.isfinite(x).all(); pk = max(pk, 1.12 * np.abs(x).max()); o = F.one(f'{d}/{i}.wav', q); ck += len(o['click']); st += len(o['step']); vw += o['vow']; sec += o['sec']; gap += len(o['gap'])
            m = 1024; h = 480; w = np.hanning(m) / np.sqrt((np.hanning(m) ** 2).sum() * fs / 2); k = np.arange(0, len(x) - m, h); P = np.abs(np.fft.rfft(x[k[:, None] + np.arange(m)] * w)) ** 2 * fs / m; f = np.fft.rfftfreq(m, 1 / fs); t = (k + m / 2) / fs; E = np.stack([P[:, (f >= a) & (f < b)].sum(1) for a, b in B], 1); ph = q['phones']
            isv = np.array([any(p in F.VOW and a + .01 < u < b - .01 for p, a, b in ph) for u in t]); sp = np.array([any(a <= u < b for p, a, b in ph) for u in t]); r = E[isv, :3].sum(1).mean(); pv.append(E[isv].mean(0) / r); pa.append(E[sp].mean(0) / r); tot = P.sum(1)
            e0 = ph[0][1]; z = t < e0 - .02
            if z.any(): sta.append(db(tot[z].mean() / r))
            for a, b in zip(ph[:-1], ph[1:]):
                z = (t > a[2] + .06) & (t < b[1] - .03)
                if z.any(): pau.append(db(tot[z].mean() / r))
            M = 12000; y = np.pad(x, (0, M)); kk = np.arange(0, len(x), M // 2); W = np.hanning(M); LT.append(sum(np.abs(np.fft.rfft(y[j:j + M] * W, )) ** 2 for j in kk if j + M <= len(y)) / r)
    L = db(np.mean(LT, 0)); fr = np.arange(len(L)) * 4.; med = np.array([np.median(np.r_[L[max(0, i - 40):max(0, i - 3)], L[i + 4:i + 41]]) for i in range(len(L))]); D = L - med; ii = [i for i in np.argsort(-D) if 1000 < fr[i] < 23000][:3]; pv, pa = db(np.mean(pv, 0)), db(np.mean(pa, 0))
    J[n] = dict(peak=pk, bad=bad, vowels=pv.tolist(), speech=pa.tolist(), pause=float(np.mean(pau)), pause_max=float(np.max(pau)), n_pause=len(pau), start=float(np.mean(sta)) if sta else None, clicks=ck / sec, n_click=ck, steps=st / vw, gaps=gap, tone=[(float(D[i]), float(fr[i])) for i in ii], ltas=L[::25].round(2).tolist(), sec=sec)
    print('%-6s %5.2f | ' % (n, pk) + ' '.join('%5.1f' % v for v in pv) + '  | ' + ' '.join('%5.1f' % v for v in pa[4:]) + '  | %5.1f (n %d) %5.1f | %.3f %.2f %d | ' % (np.mean(pau), len(pau), np.mean(sta) if sta else 0, ck / sec, st / vw, gap) + ' '.join('%.1f@%d' % (D[i], fr[i]) for i in ii) + (' NOT FINITE' if bad else ''), flush=True)
if out: json.dump(J, open(out, 'w'), indent=0)
