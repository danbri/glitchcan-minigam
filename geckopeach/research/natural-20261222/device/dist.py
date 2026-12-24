"""README.md section 1a: the distance of the training (HuBERT, layer 7 = its first layer) of our sound to the recording, both through the same device.
  python3 dist.py <out.json> <recordings folder> <name>=<folder> ...      devices: the three of ../sigchk/device.py and 8 random ones of rdev.py (seed 1000, none of the training)"""
import sys, os, glob, json; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../signal', H_ + '/../r3net', H_ + '/../ctrl']
from hubloss import *
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
import rdev
S0 = '/home/user/wt-diff-dl/signal/'; LAY = [2, 4, 7, 8, 10]; K0 = 360; HB = Hub(S0 + 'hubert/pytorch_model.bin', S0 + 'stats.npz', LAY, 1, K0)
src = open(H_ + '/../sigchk/device.py').read().split('for a in sys.argv')[0]; ns = {}; exec(src, ns); sp, rm = ns['sp'], ns['rm']   # exactly the filters of the test

def fine(k):   # the random device again, on a longer time line
    r = np.random.default_rng(1000 + k); keep = rdev.NFFT, rdev.F, rdev.NF; rdev.NFFT = 131072; rdev.F = np.fft.rfftfreq(131072, 1 / 16000); rdev.NF = len(rdev.F); h = rdev.draw(r, 0); rdev.NFFT, rdev.F, rdev.NF = keep; return lambda x: np.fft.irfft(np.fft.rfft(x, 131072) * h, 131072)[:len(x)]
DEV = dict(none=lambda x: x, speaker=sp, room=rm, both=lambda x: rm(sp(x)), **{f'r{k}': fine(k) for k in range(8)})
@jax.jit
def fe(P, x): return HB.feats(P, x[None])
@jax.jit
def di(a, b, ok): return HB.dist(a, b, ok[None])
def main():
    out = {}; N = dict(a.split('=') for a in sys.argv[3:]); rd = lambda p: sf.read(p)[0].astype(float)
    for w in sorted(glob.glob(sys.argv[2] + '/*.wav')):
        i = os.path.basename(w)[:-4]; x = rd(w); n = len(x); ok = (np.arange(K0) < n // 160).astype(np.float32); pad = lambda s: np.pad(s, (0, K0 * 160 - n)).astype(np.float32); Y = {k: np.pad(rd(f'{p}/{i}.wav'), (0, 800))[:n] for k, p in N.items()}
        for d, f in DEV.items():
            u = f(x); g = np.sqrt((x ** 2).sum() / (u ** 2).sum()); fx = fe(HB.P, pad(u * g))
            for k, y in Y.items(): out.setdefault(d, {}).setdefault(k, {})[i] = np.asarray(di(fe(HB.P, pad(f(y) * g)), fx, ok)).round(4).tolist()
        print(i, flush=True); json.dump(out, open(sys.argv[1], 'w'))
if __name__ == '__main__': main()
