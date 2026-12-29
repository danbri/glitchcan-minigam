"""One line for each voice: likeness with its range, size, colour, hisses.
  python3 table.py <out.json> <folder with one folder of wav and json for each voice (say.mjs), and heart (heart.py)> <voices ...>
Likeness (../../natural-20261222/speakers/likeness.py): the nearest of the ten ARCTIC readers in ResNet34, TitaNet, ERes2Net; in brackets the 5 and 95 % points of the highest value in 200 random choices of the texts of the voice. The upper point is that of the reader with the highest one."""
import json, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../natural-20261222/speakers', H + '/../../identity-20261229/scripts']
from likeness import voice, X, W, cen
import hisses, measure, glob
MEN, WOMEN = 'aew ahw bdl jmk rms'.split(), 'clb eey ljm lnh slt'.split()
if __name__ == '__main__':
    out, d, *N = sys.argv[1:]; O = json.load(open(out)) if os.path.exists(out) else {}; R = {s: voice(W + 'real/' + s) for s in MEN + WOMEN}; HE = voice(d + '/heart')
    A = json.load(open(H + '/../../woman-picture-20261229/data/measures.json')); ref = {k: [(a + b) / 2 for a, b in zip(A['slt']['formants'][k], A['clb']['formants'][k])] for k in A['slt']['formants'] if k in A['clb']['formants']}; col = np.mean([A[s]['colour'] for s in ('slt', 'clb')], 0)
    print('%-12s %-42s %-17s %-17s | F1 F2 F3 F4 error %%       ratio                     mean3 | colour | S SH CH JH ZH Z' % ('', 'nearest reader (90 % range)', 'af_heart', 'women less men'))
    for n in N:
        V = voice(d + '/' + n); r = np.random.default_rng(1); m = len(V['titanet']); L = {}; o = {}
        for k in X:
            C = np.array([cen(R[s][k]) for s in MEN + WOMEN]); q = C @ cen(V[k]); B = np.array([C @ cen(V[k][r.integers(0, m, m)]) for _ in range(200)]); L[k] = dict(all={s: round(float(v), 3) for s, v in zip(MEN + WOMEN, q)}, nearest=(MEN + WOMEN)[int(q.argmax())], value=round(float(q.max()), 3), low=round(float(np.percentile(B[:, q.argmax()], 5)), 3), high=round(float(np.percentile(B, 95, 0).max()), 3), af_heart=round(float(cen(V[k]) @ cen(HE[k])), 3), women_less_men=round(float(q[5:].mean() - q[:5].mean()), 3))
        M = measure.voice(n, [(f, json.load(open(f[:-3] + 'json'))) for f in sorted(glob.glob(f'{d}/{n}/*.wav'))], True, 0. if n == 'heart' else .011); e, q, c = measure.off(M['formants'], ref); cc = np.array(M['colour']) - col; cc -= cc.mean()
        a = dict(vowels=[]); [hisses.add(a, f, json.load(open(f[:-3] + 'json')), 0. if n == 'heart' else .011) for f in sorted(glob.glob(f'{d}/{n}/*.wav'))]; h = hisses.level(a)
        O[n] = dict(likeness=L, formants=M['formants'], error=e, ratio=q, size=round(float(np.mean(q[:3])), 3), pitch=M['pitch'], colour=round(float(abs(cc).mean()), 2), bands=[round(float(x), 1) for x in cc], hisses=h, texts=m); l = L.values()
        print('%-12s' % n, ' '.join('%.2f %s (%.2f-%.2f)' % (x['value'], x['nearest'], x['low'], x['high']) for x in l), '|', ' '.join('%5.2f' % x['af_heart'] for x in l), '|', ' '.join('%5.2f' % x['women_less_men'] for x in l), '|', e, q, O[n]['size'], '|', O[n]['colour'], O[n]['bands'], '|', ' '.join('%s %.1f' % (p, h[p][0]) for p in ('S', 'SH', 'CH', 'JH', 'ZH', 'Z') if p in h), '| %.0f Hz' % M['pitch'], flush=True); json.dump(O, open(out, 'w'), indent=1)
