#!/usr/bin/env python3
"""Raw values of all judges for folders of WAV files, one preparation (../ear/scripts/norm.py, at most the first 10 s).   python3 score.py <out.json> <folder> ...
near6 near9 fault7 (raw, higher = worse), utmos22 (1 to 5), dnsmos-sig -ovrl -p808, pro (DNSMOS Pro BVCC), distill (DistillMOS): higher = better. DNSMOS hears a short clip repeated to one window of 9.01 s; Pro hears the clip with noise at the end up to a multiple of 0.5 s. Goes on where it stopped. env REF=nobdl, ONLY=ear."""
import os; [os.environ.setdefault(k, v) for k, v in dict(XLA_FLAGS='--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1').items()]
import sys, glob, json, time, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../ear', H + '/../../controller-20261223/measure2', H + '/../../../..']; import jax, ear
sys.path.insert(0, H + '/../../controller-20261223/measure2'); import judges; from geckopeach.harness import mos
def main(out, D):
    P, R = ear.models(os.environ.get('REF', '')); run = jax.jit(ear.raw); ut = mos.get('utmos22', threads=1); full = os.environ.get('ONLY') != 'ear'
    if full: dn = mos.get('dnsmos-sig', threads=1); pro, dis = judges.Pro(), judges.Distill(); r0 = pro.run; e = jax.jit(lambda q: r0(pro.m._encoder.encoder, q).max((2, 3), keepdims=True)); pro.run = lambda m, q: e(q) if m is pro.m._encoder.encoder else r0(m, q)
    J = json.load(open(out)) if os.path.exists(out) else {}; t = time.time(); n = 0
    for f in [f for d in D for f in sorted(glob.glob(d + '/*.wav'))]:
        k = '/'.join(f.split('/')[-2:])
        if k in J: continue
        try: x, fs = sf.read(f); x = ear.norm(x, fs, 1)[:160000]
        except Exception as e: print('bad', k, e, flush=True); continue
        y, m = ear.pad(x); v = dict(zip(('near6', 'near9', 'fault7'), map(float, run(P, R, y, m)))); v['utmos22'] = float(ut.score(x))
        if full:
            q = dn.scores(np.tile(x, 1 + 144160 // len(x))[:max(len(x), 144160)]); v.update({z: float(q[z]) for z in ('dnsmos-sig', 'dnsmos-ovrl', 'dnsmos-p808')})
            v['pro'] = pro.score(y); v['distill'] = dis.score(np.asarray(mos.level(x), np.float64))
        v['sec'] = len(x) / 16000; J[k] = {a: round(b, 4) for a, b in v.items()}; n += 1
        if n % 40 == 0: json.dump(J, open(out, 'w'), indent=0); print(n, k, '%.1f s for each file' % ((time.time() - t) / n), flush=True)
    json.dump(J, open(out, 'w'), indent=0); print('done', out, len(J), flush=True)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
