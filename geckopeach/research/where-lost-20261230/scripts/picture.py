"""Where do two pictures (40 bands, 10 ms) of the same sentence differ? The teacher's true picture against (a) that of network T, (b) that of the finished sound of a step.
  python3 picture.py <out.json> <in.json of inputs.py> <ids.json: list> T=<bands.json> <name>=<folder of flac/wav> ...
All in dB, speech frames, each sentence at one mean level. error: root of the mean square; still: the part that stays the same in each kind of sound (mean of a phone and band); slow, quick: rest under and over 5 Hz.
size: spread of ours over spread of the teacher, inside one kind of sound, slow and quick; like: correlation of these changes with the teacher's. The numbers of T are those of the choice it had: it may say another true reading of the sentence."""
import json, os, sys, numpy as np; os.environ['JAX_PLATFORMS'] = 'cpu'; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../../ci/sound', H]
from hear import raw; from swap import load, lag; Z = json.load(open(H + '/../../../ci/sound/hear.json')); m, s = np.array(Z['mean']), np.array(Z['spread'])
G = dict(vowels='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', nasals='M N NG', liquids='L R W Y', hisses='S Z SH ZH F V TH DH HH CH JH', stops='P T K B D G'); GR = {p: g for g, v in G.items() for p in v.split()}; BANDS = dict(low=slice(0, 11), mid=slice(11, 24), high=slice(24, 40))
def quick(P, on): # over 5 Hz: less a mean over 0.1 s (weights of a bell)
    w = np.exp(-.5 * (np.arange(-12, 13) * .01 / .044) ** 2); w /= w.sum(); return P - np.stack([np.convolve(np.pad(c, 12, 'edge'), w, 'valid') for c in P.T], 1)
if __name__ == '__main__':
    out, inp, ids, *A = sys.argv[1:]; I = json.load(open(inp)); L = [i for i in json.load(open(ids)) if i in I]; O = {}; T = {i: np.array(I[i]['heard']) * s + m for i in L}
    for a in A:
        n, f = a.split('=', 1); B = json.load(open(f)) if f.endswith('.json') else None; E, F, K, late = [], [], [], []
        for i in L:
            d, t = I[i], T[i]
            if B: y = np.array(B[i]) * s + m
            else:
                x = load(next(p for p in (f'{f}/{i}.flac', f'{f}/{i}.wav') if os.path.exists(p))); k = 176 if 'teacher' not in n else 0; x = x[k:]; y = raw(x * .08 / np.sqrt((x ** 2).mean()), len(t))
            q = min(len(t), len(y)); t, y = t[:q], y[:q]; e = t.max(1); on = e > np.percentile(e, 95) - 35; fl = np.percentile(e, 95) - 55; t, y0 = np.maximum(t, fl), y; y = y + (t[on].mean() - y[on].mean()); y = np.maximum(y, fl); ph = np.full(q, '', object)
            for p, a0, a1 in zip(d['p'], d['t0'], d['t1']): ph[int(round(a0 * 100)):int(round(a1 * 100))] = p
            on &= ph != ''; qt, qy = quick(t, on), quick(y, on); E.append(np.stack([t, y, qt, qy], 2)[on]); K += list(ph[on])
        E = np.concatenate(E); K = np.array(K); R = E.copy(); still = np.zeros(E.shape[:2])
        for p in set(K):
            j = K == p; mt, my = E[j, :, 0].mean(0), E[j, :, 1].mean(0); still[j] = my - mt; R[j, :, 0] -= mt; R[j, :, 1] -= my; R[j, :, 2] -= E[j, :, 2].mean(0); R[j, :, 3] -= E[j, :, 3].mean(0)
        S = np.stack([R[..., 0] - R[..., 2], R[..., 1] - R[..., 3]], 2); rms = lambda v: round(float(np.sqrt((v ** 2).mean())), 2)
        def row(j, b): r, w, c = R[j][:, b], S[j][:, b], still[j][:, b]; co = lambda a, b_: round(float((a * b_).sum() / np.sqrt((a ** 2).sum() * (b_ ** 2).sum())), 2); return dict(error=rms(E[j][:, b, 1] - E[j][:, b, 0]), still=rms(c), slow=rms(w[..., 1] - w[..., 0]), quick=rms(r[..., 3] - r[..., 2]), size_slow=round(rms(w[..., 1]) / rms(w[..., 0]), 2), size_quick=round(rms(r[..., 3]) / rms(r[..., 2]), 2), like_slow=co(w[..., 0], w[..., 1]), like_quick=co(r[..., 2], r[..., 3]))
        kind = np.array([GR.get(p, 'other') for p in K]); al = np.ones(len(K), bool); O[n] = {'all': row(al, slice(0, 40)), **{b: row(al, v) for b, v in BANDS.items()}, **{g: row(kind == g, slice(0, 40)) for g in G}}
        print(n, len(L), 'sentences'); [print('   %-8s' % g, '  '.join(f'{k} {x:.2f}' for k, x in v.items())) for g, v in O[n].items()]
    json.dump(O, open(out, 'w'), indent=0)
