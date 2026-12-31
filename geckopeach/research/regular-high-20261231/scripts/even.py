"""The second method: ../../pulse-20261229/scripts/regular.py for many voices (no pulse times; the shift at which the sound is most like itself).
  python3 even.py <out.json> <most sentences of a voice> name=<glob> ...      python3 even.py table <out.json> <our names> <Kokoro names>
irr mid, high: irregular over regular part from one period to the next, 1 to 3 and 3 to 7 kHz, loud half, dB. period_1, _3: change of the period, %. strength: of the energy, dB. beat: how much the irregular part beats with the period."""
import glob, json, os, sys, numpy as np, soundfile as sf; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../pulse-20261229/scripts'); import regular
from multiprocessing import Pool; from scipy.signal import resample_poly
K = 'irr_low_1 irr_mid_1 irr_mid_4 irr_high_1 irr_high_4 period_1 period_3 strength_low_1 strength_high_1 beat_mid beat_high clear'.split()
def read(f): x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = np.gcd(16000, fs); return resample_poly(x, 16000 // g, fs // g) if fs != 16000 else x
if __name__ == '__main__':
    if sys.argv[1] == 'table':
        J = json.load(open(sys.argv[2])); ours, no = sys.argv[3].split(','), sys.argv[4].split(','); R = [n for n in J if n not in ours + no]; print('%-16s %7s %7s %7s %7s %7s | ' % (f'{len(R)} readers', 'least', '10 %', 'middle', '90 %', 'most') + ' '.join('%16s' % n for n in ours + no if n in J))
        for k in K: v = np.array([J[n][k] for n in R]); print('%-16s %7.2f %7.2f %7.2f %7.2f %7.2f | ' % (k, *np.percentile(v, [0, 10, 50, 90, 100])) + ' '.join('%7.2f (%2d over)' % (J[n][k], (v > J[n][k]).sum()) for n in ours + no if n in J))
    else:
        out, most = sys.argv[1], int(sys.argv[2]); J = json.load(open(out)) if os.path.exists(out) else {}; pool = Pool(2)
        for a in sys.argv[3:]:
            n, g = a.split('=', 1)
            if n in J: continue
            F = sorted(glob.glob(g)); F = [F[int(i)] for i in np.linspace(0, len(F) - 1, min(most, len(F)))]; J[n] = regular.measure([read(f) for f in F], pool); print(n, {k: J[n][k] for k in K}, flush=True); json.dump(J, open(out, 'w'))
