"""Scores of folders with the reference WITHOUT the four training speakers (makeref_none4.py): near6 near9 fault7 utmos and their mean `ear`, x 100, 0 = real, 100 = our live voices of 2026-12-22.
  python3 score4.py <folder> ...         keeps <folder>/score4.json (checksum of each file); prints the means
  python3 score4.py --pair <A> <B> ...   each name = the mean of <A>-s0 <A>-s1 ... (seeds): B minus A, paired by sentence, +- 1 SE. ids are compared without the speaker (slt-b0118 = b0118)"""
import glob, json, os, sys, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); K = ('near6', 'near9', 'fault7', 'utmos'); _M = {}
def models():
    if not _M:
        sys.path.insert(0, H + '/../ear'); import ear as E, jax, jax.numpy as jnp; from harness import mos
        P, _ = E.models(); z = np.load(H + '/ear-ref-none4.npz'); R = {k: jnp.asarray(z[k], jnp.float32) for k in z}
        for l in (6, 9): R[f'b{l}'] = R[f'b{l}'] * R[f's{l}']
        sc = json.load(open(H + '/ear-scale-none4.json')); _M.update(E=E, f=jax.jit(lambda P, R, y, m: E.raw(P, R, y, m)), P=P, R=R, ut=mos.get('utmos22', 1), s=np.array([sc[k] for k in K]))
    return _M
def clip(p): import soundfile as sf; M = models(); x, fs = sf.read(p); x = M['E'].norm(x, fs, 1); u = 5 - float(M['ut'].score(x)); s = M['s']; return ((np.r_[np.asarray(M['f'](M['P'], M['R'], *M['E'].pad(x))), u] - s[:, 0]) / (s[:, 1] - s[:, 0]) * 100).round(2).tolist()
def folder(d):
    c = d + '/score4.json'; J = json.load(open(c)) if os.path.exists(c) else {}; o = {}; n = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(p)[:-4]; h = zlib.crc32(open(p, 'rb').read())
        if i not in J or J[i]['crc'] != h: J[i] = dict(crc=h, v=clip(p)); n += 1
        o[i.split('-')[-1]] = J[i]['v']
    if n: json.dump(J, open(c, 'w'))
    return o
wm = lambda v: np.c_[v, v.mean(1)]; se = lambda v: v.std(0, ddof=1) / len(v) ** .5; N = (*K, 'EAR')
def mean(n): S = [folder(d) for d in ([n] if glob.glob(n + '/*.wav') else sorted(glob.glob(n + '-s[0-9]')))]; assert S, n; I = sorted(set.intersection(*[set(s) for s in S])); return {i: np.mean([s[i] for s in S], 0) for i in I}, len(S)
if __name__ == '__main__':
    A = [a.rstrip('/') for a in sys.argv[1:] if a != '--pair']
    if '--pair' not in sys.argv:
        for d in A: v = wm(np.array(list(folder(d).values()))); print('%-28s n %2d ' % (d.split('/')[-1], len(v)), '  '.join('%s %.0f +- %.0f' % q for q in zip(N, v.mean(0), se(v))), flush=True)
    else:
        a, k = mean(A[0]); v = wm(np.array(list(a.values()))); print('%-24s n %d, renders %d ' % (A[0].split('/')[-1], len(v), k), '  '.join('%s %.0f +- %.0f' % q for q in zip(N, v.mean(0), se(v))))
        for n in A[1:]: b, k = mean(n); I = [i for i in a if i in b]; v = wm(np.array([b[i] for i in I])); d = v - wm(np.array([a[i] for i in I])); print('%-24s n %d, renders %d ' % (n.split('/')[-1], len(I), k), '  '.join('%s %.0f +- %.0f' % q for q in zip(N, v.mean(0), se(v))), '\n     difference ', '  '.join('%s %+.1f +- %.1f' % q for q in zip(N, d.mean(0), se(d))), ' lower on %d of %d' % ((d[:, 4] < 0).sum(), len(d)))
