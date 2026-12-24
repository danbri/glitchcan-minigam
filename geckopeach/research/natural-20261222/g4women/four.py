"""Shared: the measured sentences of the speakers (data4.py) as rows for the small networks of ../pros/train.py.   from four import *
The sentences are the same for all speakers, so a fold always takes a text out for everybody."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import sys, json, pickle, zlib, importlib.util, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); S = '/home/user/wt-diff-dl/g4women'; sys.path[:0] = [H, H + '/../vary', H + '/../pros']
sp = importlib.util.spec_from_file_location('TR', H + '/../pros/train.py'); TR = importlib.util.module_from_spec(sp); sp.loader.exec_module(TR)
from pdata import rime, anchors
SPK = ('bdl', 'rms', 'slt', 'clb'); cat = np.concatenate; VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()
ln = lambda t: (np.log(np.maximum(t[:, 1] - t[:, 0], .01) / .08) / .5)[:, None]
fold = lambda i, K=6: zlib.crc32(i[4:].encode()) % K
class Spk:
    def __init__(s, k):
        s.k = k; s.F = json.load(open(f'{S}/{k}/feats.json')); s.M = pickle.load(open(f'{S}/{k}/m.pkl', 'rb')); s.sig = json.load(open(f'{S}/{k}/sig.json')); s.br = json.load(open(f'{S}/{k}/breaks.json')); T = [i for i in s.F if s.M[i]['split'] == 'train']
        s.med = float(np.median(cat([s.M[i]['y'][s.M[i]['ok'] > 0] for i in T]))); s.train = T; s.V = [i for i in s.F if s.M[i]['split'] == 'V']; s.T20 = [i for i in s.F if s.M[i]['split'] == 'T20']
def rows(Q, ids, code=None):
    """dict of tables for a list of (Spk, ids). code: None or the list of speakers that get an input (one column each, 1 for the speaker)."""
    D = {k: [] for k in 'X Y Y2 both g sp role pid last id  Xf Yf Wf gf spf sdur'.split()}; n = 0
    for s, I in zip(Q, ids):
        c = np.array([[float(s.k == k) for k in code]], np.float32) if code else np.zeros((1, 0), np.float32)
        for i in I:
            f, m = s.F[i], s.M[i]; N = len(f['ph']); L = len(f['syl']); h = fold(i)
            D['X'].append(np.c_[np.array(f['dur'], np.float32), np.repeat(c, N, 0)]); D['Y'].append(ln(m['t'])); D['Y2'].append(ln(np.nan_to_num(m['t2']))); D['both'].append(np.isfinite(m['t2'][:, 0])); D['g'].append(np.full(N, h)); D['sp'] += [s.k] * N; D['role'] += [p['role'] for p in f['ph']]; D['pid'] += [p['p'] for p in f['ph']]; D['last'].append(np.arange(N) == N - 1); D['id'] += [i] * N
            D['Xf'].append(np.c_[TR.f0x(f, m['t']), np.repeat(c, L, 0)]); D['Yf'].append((m['y'] - s.med) / 3); D['Wf'].append(m['ok'] + 1e-3); D['gf'].append(np.full(L, h)); D['spf'] += [s.k] * L; D['sdur'].append(TR.syldur(f, m['t']))
    return {k: cat(v) if isinstance(v[0], np.ndarray) else np.array(v) for k, v in D.items()}
r2 = lambda Y, W, q: np.round(1 - ((Y - q) ** 2 * W).sum(0) / ((Y - (Y * W).sum(0) / W.sum(0)) ** 2 * W).sum(0), 3)
def oof(X, Y, W, g, hp, K=6, seeds=1): return TR.oof([X, Y, W, g], hp, K, seeds)
def cached(name, f):
    p = f'{S}/oof-{name}.pkl'
    if not os.path.exists(p): pickle.dump(f(), open(p, 'wb'))
    return pickle.load(open(p, 'rb'))
