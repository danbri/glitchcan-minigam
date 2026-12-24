"""Kokoro's sound with the times and the melody of somebody else (rule K4).   nice python3 puton.py <out folder> <number>
Conditions: own (Kokoro's own values put in again: a check of the graph), ours (today's text model, sentence not seen), bdl, rms (measured in the recordings).
Lengths on Kokoro's grid of 25 ms; pitch = four values of each syllable, joined by lines, moved to the median of am_michael; which places have voice and how loud = Kokoro's own, moved with the times."""
import pickle
from kok import *
sys.path[:0] = [H + '/../natural-20261222/pros']; from pdata import rime, anchors
V = 'am_michael'; out, n = sys.argv[1], int(sys.argv[2]); O = out + '/puton'; os.makedirs(O, exist_ok=True); s = session(True, 2); F = json.load(open(G + 'bdl/front.json')); T = json.load(open(G + '../meaning/today/gen-s0.json')); FE = {k: json.load(open(f'{G}{k}/feats.json')) for k in ('bdl', 'rms')}; M = {k: pickle.load(open(f'{G}{k}/m.pkl', 'rb')) for k in ('bdl', 'rms')}
def src(c, i):
    if c == 'ours': return np.array(T['bdl-' + i]['t']), np.array(T['bdl-' + i]['y'], float), FE['bdl']['bdl-' + i]
    m = M[c][f'{c}-{i}']; y = np.where(m['ok'] > .5, m['y'], np.nan); return m['t'], y, FE[c][f'{c}-{i}']
def put(toks, d0, f0, N, t, y, f):
    """new lengths of the tokens, pitch and level tracks"""
    d0 = np.maximum(1, d0.astype(float)); own = [j for j, k in enumerate(toks) if k[1] in ('seg', 'stress')]; d = d0.copy(); t = t - t[0, 0] + d0[0] * K.FRAME; e = np.zeros(len(toks) + 1); e[1:] = np.cumsum(d0) * K.FRAME; pos = np.full(len(toks) + 1, np.nan); pos[0] = 0; pos[1] = t[0, 0]
    ph = {}; [ph.setdefault(toks[j][2], []).append(j) for j in own]
    for k, J in ph.items():
        w = np.r_[0, np.cumsum([max(d0[j], .3) if toks[j][1] == 'seg' else .3 * d0[j] for j in J])]; w = w / w[-1]
        for a, j in enumerate(J): pos[j] = t[k, 0] + w[a] * (t[k, 1] - t[k, 0])
        pos[J[-1] + 1] = t[k, 1]
    pos[-1] = np.nanmax(pos) + (e[-1] - e[-2]); pos[-2] = np.nanmax(pos[:-1]) + (e[-2] - e[-3] if toks[-2][1] == 'punct' else 0); pos = np.interp(np.arange(len(pos)), np.where(np.isfinite(pos))[0], pos[np.isfinite(pos)]); g = np.zeros(len(pos))  # the graph gives each token one step or more: the end of a token waits for the wanted time
    for j in range(1, len(pos)): g[j] = max(g[j - 1] + 1, round(pos[j] / K.FRAME))
    d = np.diff(g)
    g = np.r_[0, np.cumsum(d)] * K.FRAME; tt = (np.arange(int(d.sum()) * 2) + .5) * K.F0_STEP; keep = np.r_[True, np.diff(g) > 0]; old = np.interp(tt, g[keep], e[keep]); q = np.clip((old / K.F0_STEP).astype(int), 0, len(f0) - 1); fo, no = f0[q], N[q]; v = fo > 40; med = np.median(12 * np.log2(f0[f0 > 60] / 100))
    A = np.concatenate([anchors(*rime(s_, f['ph'], t)) for s_ in f['syl']]); Y = y.reshape(-1); z = np.isfinite(Y); p = np.interp(tt, A[z], Y[z]); p = p - np.median(Y[z]) + med; return d, np.where(v, 100 * 2 ** (p / 12), fo), no
if __name__ == '__main__':
    R = []; I = order()[:n]
    for i in I:
        toks, q = feed(F['bdl-' + i], V); z = np.load(f'{out}/{V}-labels/{i}.npz'); d0, f0, N = [np.asarray(z[k]).reshape(-1) for k in ('dur', 'f0', 'n')]; sh = z['dur'].shape, z['f0'].shape[:-1], z['n'].shape[:-1]
        for c in ('own', 'ours', 'bdl', 'rms'):
            d, f, m = (d0, f0, N) if c == 'own' else put(toks, d0, f0, N, *src(c, i)); w = s.run(['waveform'], dict(q, dur_in=np.asarray(d, np.float32).reshape(sh[0]), f0_in=np.asarray(f, np.float32).reshape(*sh[1], -1), n_in=np.asarray(m, np.float32).reshape(*sh[2], -1)))[0].reshape(-1); x = resample_poly(w, 2, 3); sf.write(f'{O}/{i}-{c}.wav', x / np.abs(x).max() * .7, 16000, subtype='PCM_16'); R.append(dict(id=i, c=c, text=F['bdl-' + i]['text'], sec=len(w) / 24000))
    json.dump(R, open(O + '/list.json', 'w')); print(len(R), 'clips')
