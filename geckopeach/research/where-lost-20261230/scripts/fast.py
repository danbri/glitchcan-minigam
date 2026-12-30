"""Where are the changes at 25 to 50 Hz (faster than one sound) too small? For each kind of sound and band: size of ours over size of the teacher.
  python3 fast.py <in.json> <ids.json> <teacher folder> <name>=<folder of a step with the teacher's times> ..."""
import json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from score import load, picture; from scipy.signal import firwin
G = dict(vowels='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', nasals='M N NG', liquids='L R W Y', hisses='S Z SH ZH F V TH DH HH CH JH', stops='P T K B D G'); GR = {p: g for g, v in G.items() for p in v.split()}; h = firwin(9, 25, fs=100, pass_zero=False)
def get(f, d, late):
    x = load(f)[late:]; P = picture(x / np.sqrt((x ** 2).mean()) * .05); top = np.percentile(P.max(1), 95); P = np.maximum(P, top - 50); q = np.stack([np.convolve(np.pad(c, 4, 'edge'), h, 'valid') for c in P.T], 1); k = np.full(len(P), '', object); on = P.max(1) > top - 35
    for p, a, b in zip(d['p'], d['t0'], d['t1']): i, j = round(a * 100), round(b * 100); k[i:j] = GR.get(p, ''); k[i:min(i + 2, j)] = 'edge ' + GR.get(p, '')
    return q[on], k[on]
if __name__ == '__main__':
    I, ids, t = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]; R = {}
    for a in ['teacher=' + t, *sys.argv[4:]]:
        n, f = a.split('=', 1); A = [get(next(p for p in (f'{f}/{i}.flac', f'{f}/{i}.wav') if os.path.exists(p)), I[i], 0 if n == 'teacher' else 92) for i in ids]; q, k = np.concatenate([x for x, _ in A]), np.concatenate([y for _, y in A]); s = lambda j: [np.sqrt((q[j][:, b] ** 2).mean()) for b in (slice(0, 13), slice(13, 26), slice(26, 40))]; R[n] = {g: np.array(s(np.array([w == g for w in k]))) for g in [*G, *('edge ' + g for g in G)]}
        print(n); [print('   %-14s' % g, ' '.join('%.2f' % x for x in v), '' if n == 'teacher' else '  of the teacher: ' + ' '.join('%.2f' % x for x in v / R['teacher'][g])) for g, v in R[n].items()]
