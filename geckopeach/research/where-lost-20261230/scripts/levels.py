"""Loudness of single sounds against the vowels of the same sentence, under and over 3 kHz, dB, ours less the teacher's.   python3 levels.py <in.json> <teacher folder> <name>=<folder with .flac and .json> ..."""
import json, os, sys, glob, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from score import load, picture
VO = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(); I = json.load(open(sys.argv[1])); R = {}
def get(x, ph, late, o):
    P = 10 ** (picture(x)/10); f = lambda a, b, s: 10 * np.log10(P[max(0, int((a + late) * 100)):int((b + late) * 100) + 1][:, s].sum(1).max() + 1e-12); v = [np.median([f(a, b, slice(0, 40)) for p, a, b in ph if p in VO])]
    for k, (p, a, b) in enumerate(ph):
        n = ph[k + 1][0] if k + 1 < len(ph) else '_'; q = p + '-' if p in 'TKPD' and n not in VO + ['L', 'R', 'W', 'Y'] else p; o.setdefault(q, []).append([f(a, b, slice(0, 26)) - v[0], f(a, b, slice(26, 40)) - v[0]])
for a in sys.argv[3:]:
    n, d = a.split('=', 1); T, Y = {}, {}
    for f in glob.glob(d + '/*.flac'): i = os.path.basename(f)[:-5]; get(load(f), [(q['p'], q['t0'], q['t1']) for q in json.load(open(f[:-4] + 'json'))['phones']], .006, Y); get(load(f'{sys.argv[2]}/{i}.wav'), list(zip(I[i]['p'], I[i]['t0'], I[i]['t1'])), 0, T)
    R[n] = {q: np.median(Y[q], 0) - np.median(T[q], 0) for q in 'T- K- P- D- TH F V DH HH'.split() if q in T and len(T[q]) > 3 and q in Y}; print(n, '  '.join('%s %+.1f %+.1f' % (q, *v) for q, v in R[n].items()), '  mean size %.1f' % np.mean([np.abs(v) for v in R[n].values()]))
