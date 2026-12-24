"""vary/steady.py `step` (change from period to period, %, V) as the mean of four seeds, paired by sentence.   python3 steady4.py <control> <name> ..."""
import sys, os, json, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.argv = ['steady.py']; sys.path[:0] = [H + '/../vary']; import steady as Q
E = '/home/user/wt-diff-dl/join2/e/'; VO = Q.VO
def sent(d, i, J):
    x, fs = Q.sf.read(f'{d}/{i}.wav'); x = Q.resample_poly(x, 16000, fs); g = np.array(J[i]['gci']); v = np.zeros(len(g), int)
    for p, a, b in J[i]['phones']:
        if p[0] in 'AEIOU' or p in VO: v |= (g >= a) & (g < b)
    z = [np.abs(np.diff(np.log(r[:, 1]))) for r in Q.J.periods(x, g, v, rmin=.8) if len(r) >= 14]; return np.mean(np.concatenate(z)) * 100 if z else np.nan
def voice(n):
    c = f'{E}{n}/steady.json'
    if not os.path.exists(c): json.dump(np.nanmean([[sent(f'{E}{n}/s{s}', i, json.load(open(f'{E}{n}/s{s}/info.json'))) for i in Q.ids] for s in range(4)], 0).tolist(), open(c, 'w'))
    return np.array(json.load(open(c)))
if A:
    B = voice(A[0])
    for n in A: v = voice(n); d = v - B; print('%-8s %.2f +- %.2f   %+.2f +- %.2f' % (n, np.nanmean(v), np.nanstd(v) / len(v) ** .5, np.nanmean(d), np.nanstd(d) / len(v) ** .5))
