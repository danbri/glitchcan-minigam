"""Kokoro's sound for the labels that exist already (branch ml/geckospeach-labels: steps, pitch, energy), as pictures of 40 bands. The sound is not kept, but for the ids h... (never in the training of T) if --keep is given.
  python3 speech.py <folder with <name>-*.xz of ci/rhythm/pack.py> <out folder> <part k> <parts n> <minutes> [--procs 4] [--keep] [--voice am_michael]   (its files are michael-*.xz)
Part k takes each n-th text of the label files, in their order; each process writes <out>/pics-<k>of<n>-<process>.xz when the time ends; the last line is a JSON object."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import glob, json, sys, time, multiprocessing as mp
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../..'; sys.path[:0] = [H, G + '/research/natural-20261222/kokoro', G + '/ci/rhythm']
import numpy as np
def work(a):
    j, procs, lab, out, k, n, minutes, keep, voice = a; t0 = time.time(); import scipy.signal as ss, pack, kok; from labels import label; from feat import level, savepics, raw
    kok.W = os.environ.get('KOKORO_WORK', kok.W); F = sorted(glob.glob(f"{lab}/{voice.split('_')[1]}-*.xz")); K = kok.Kokoro(voice, threads=1); O, X, sec, bad = {}, {}, 0., 0; f0 = f'{out}/pics-{k}of{n}-{j}'
    for f in F:
        _, R = pack.load(f); R = R[(k * procs + j)::n * procs]
        P = kok.phrases({r[0]: r[1] for r in R})
        for i, text, d, f0_, e in R:
            if time.time() - t0 > minutes * 60: break
            u = K.units(P[i])
            if len(u) != len(d): bad += 1; continue
            y = K.sound(u, d, f0_, e)
            if not np.isfinite(y).all() or np.abs(y).max() < .01: bad += 1; continue
            L = label(u, P[i], d, f0_, e); x = level(ss.resample_poly(y, 2, 3)); dur = len(x) / 16000; m = int(dur * 100) + 2; O[i] = {**L, 'phrases': P[i], 'text': text, 'dur': dur, 'pic': raw(x, m)}; sec += dur
            if keep and i[0] == 'h': X[i] = {**L, 'phrases': P[i], 'text': text, 'x': x.astype(np.float16)}
        if time.time() - t0 > minutes * 60: break
    size = savepics(f0 + '.xz', O)
    if X: import pickle; pickle.dump(X, open(f0.replace('pics-', 'sound-') + '.pkl', 'wb'), protocol=4)
    return len(O), bad, sec, size
if __name__ == '__main__':
    A = sys.argv; lab, out, k, n, minutes = A[1], A[2], int(A[3]), int(A[4]), float(A[5]); procs = int(A[A.index('--procs') + 1]) if '--procs' in A else 4; os.makedirs(out, exist_ok=True); t = time.time(); import kok; kok.W = os.environ.get('KOKORO_WORK', kok.W)
    if not os.path.exists(kok.W + 'onnx/back.onnx'): kok.Kokoro(threads=1)
    with mp.get_context('spawn').Pool(procs) as p: R = p.map(work, [(j, procs, lab, out, k, n, minutes, '--keep' in A, A[A.index('--voice') + 1] if '--voice' in A else 'am_michael') for j in range(procs)])
    print(json.dumps(dict(texts=sum(r[0] for r in R), left_out=sum(r[1] for r in R), hours_of_speech=round(sum(r[2] for r in R) / 3600, 3), megabytes=round(sum(r[3] for r in R) / 1e6, 2), minutes=round((time.time() - t) / 60, 1))))
