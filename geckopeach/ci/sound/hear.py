"""The arm hear: the network of man 3 gets one more input, the sound picture of the recording. Question: can the network drive the engine when it hears the answer? It is not text to speech. Reasons for each choice and the limits: HEAR.md
Picture: 40 mel bands (0 to 8 kHz), windows of 25 ms, one frame each 10 ms, frame k has its centre at k x 10 ms = the time of step k of the network. dB with a floor, minus the mean and divided by the spread of the TRAINING sentences (hear.json, fixed).
Only sizes of bands: no phase, no samples, no time finer than the window. The picture goes only into the first layer of the network; the sound still comes only from the 29 controls and the constants of the engine.
  python3 hear.py      makes hear.json from the training sentences (one time)"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../research/natural-20261222'; sys.path[:0] = [R + '/signal', R + '/speakers', R + '/g4man']
from mnet import *
from net3 import BatchR
HERE = os.path.dirname(os.path.abspath(__file__))  # H is another folder after the imports
BANDS, WIN, NEAR, MID, FLOOR = 40, 400, 2, 128, 1e-7  # NEAR: frames on each side of a step
_w = np.hanning(WIN + 1)[:-1]; _B = np.asarray(S.melbank(512, BANDS), np.float64)
def raw(x, n):
    """(n, 40) dB; frame k: the 400 samples round sample 160 k. x: one full sentence, 16 kHz"""
    y = np.pad(np.asarray(x, np.float64), (WIN // 2, WIN + 160 * n)); j = np.arange(n)[:, None] * 160 + np.arange(WIN); return 10 * np.log10(np.abs(np.fft.rfft(y[j] * _w, 512)) ** 2 / (WIN * .375) @ _B.T + FLOOR)
def norm(): z = json.load(open(HERE + '/hear.json')); return np.array(z['mean']), np.array(z['spread'])
def picture(d, z): return ((raw(d['x'], len(d['idx'])) - z[0]) / z[1]).astype(np.float16)
def withear(n, seed):
    """the small layer: 5 frames x 40 bands -> 128 (tanh) -> added to the first layer of the network. The last weights are zero, so the voice at step 0 is that of the network n."""
    r = np.random.default_rng(7000 + seed); i = BANDS * (2 * NEAR + 1); return {**n, 'ha': jnp.asarray(r.normal(size=(i, MID)) / i ** .5, jnp.float32), 'hab': jnp.zeros(MID), 'ho': jnp.zeros((MID, n['a'].shape[1]))}
def hearing(n, mel):
    """n: folded network; mel (B, K, 40) -> n for net(): the bias of the first layer has a part that changes in time"""
    K = mel.shape[1]; m = jnp.pad(mel.astype(jnp.float32), ((0, 0), (NEAR, NEAR), (0, 0)), 'edge'); m = jnp.concatenate([m[:, j:j + K] for j in range(2 * NEAR + 1)], -1); return {**n, 'ab': n['ab'] + jnp.tanh(m @ n['ha'] + n['hab']) @ n['ho']}
class BatchH(BatchR):
    """BatchR with mel (B, K + 2 MG, 40): the frames of the same steps as idx, flt and pr"""
    def crop(s, i, k0): d = s.D[i]; return (*BatchR.crop(s, i, k0), d['mel'][np.clip(np.arange(k0 - MG, k0 + s.K + MG), 0, len(d['idx']) - 1)])
    def make(s, cr): return {**BatchR.make(s, [c[:9] for c in cr]), 'mel': np.stack([c[9] for c in cr])}
if __name__ == '__main__':
    from mdata import mdata, scaled
    spk = 'bdl,rms,slt,clb'.split(','); D, tr, _, _ = mdata(spk); E, t2, _, _ = scaled('b50,r51,r44,s33,s39,c35'.split(',')); D |= E; tr |= t2; M_ = []
    for s, ids in tr.items(): M_.append(np.concatenate([raw(D[i]['x'], len(D[i]['idx'])) for i in ids if i[4:] <= 'b0148'])); print(s, len(ids), 'training sentences, level %.1f dB' % M_[-1].mean(), flush=True)
    m = np.mean([q.mean(0) for q in M_], 0); s = np.sqrt(np.mean([((q - m) ** 2).mean(0) for q in M_], 0)); json.dump(dict(about='mean and spread (dB) of 40 mel bands over the training sentences of the ten persons, each person with the same weight; hear.py', mean=m.round(4).tolist(), spread=s.round(4).tolist()), open(HERE + '/hear.json', 'w')); print(m.round(1), s.round(1))
