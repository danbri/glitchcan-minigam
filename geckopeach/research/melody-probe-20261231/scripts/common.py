"""Targets and tables for fit.py and score.py (../README.md, section 2)."""
import os, sys, numpy as np
S = '/tmp/claude-0/s/771556418488/scratchpad'; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../reader-melody-20261231/scripts')
from tables import Table; from measures import kind
F = os.environ.get('FEATURES', '/dev/shm/probe'); P = os.environ.get('FITS', S + '/probe/fits')
WHERE = {**{f'tr{i}': f'{S}/melody2/tab/tr{i}' for i in range(4)}, 'dev': S + '/melody2/tab/dev', 'test': S + '/melody2/tab/test', 'arctic': S + '/melody2/tab/arctic', 'new': S + '/slidechk/tab/new', 'nr': S + '/endschk/tab/nr', 'same': S + '/probe/tab/same'}
MEAN = {k: f'{S}/{d}/m-{k}.npy' for k, d in dict(dev='ends', test='ends', arctic='ends', new='ends', nr='endschk', same='probe').items()} # the mean of 32 readings of the network n
X4 = np.array([-.5, -1 / 6, 1 / 6, .5], np.float32)
def line(y, o):
    """four points and their weights -> height (mean), movement (line, last less first), and if they were measured (2 and 3 points or more)"""
    n = o.sum(1); m = (y * o).sum(1) / np.maximum(n, 1); xm = (X4 * o).sum(1) / np.maximum(n, 1); d = (X4[None] - xm[:, None]) * o; v = (d * y).sum(1) / np.maximum((d ** 2).sum(1), 1e-3); return m, v, n >= 2, n >= 3
def inside(v, i, w=None):
    """less the mean of the sentence (only over measured places)"""
    w = np.ones(len(v)) if w is None else w.astype(float); k = i.max() + 1; return v - (np.bincount(i, v * w, k) / np.maximum(np.bincount(i, w, k), 1e-9))[i]
class Part:
    def __init__(s, *names, ours=True):
        s.names = names; s.T = T = Table(*[WHERE[n] for n in names]); s.i = T.i; s.reader = T.reader[T.i]; ok = np.array([r in T.who for r in T.reader])[T.i]; s.h, s.v, a, b = line(T.y, T.o); s.oh, s.ov = a & ok, b & ok; n = np.bincount(s.i, s.oh, s.i.max() + 1); s.oh &= n[s.i] >= 4; s.hc = inside(s.h, s.i, s.oh); s.sex = T.g[T.i]
        w = np.cumsum([0] + [len(q['words']) for q in T.S]); s.word = np.concatenate([np.array(q['of']) for q in T.S]) + w[s.i]; s.nw = w[-1]; s.first_w, s.last_w = w[:-1][s.i], w[1:][s.i] - 1; s.acc = T.accent; s.kind = np.array([kind(q) for q in T.S])
        if ours and T.ours is not None and T.ours.shape[1]: s.base = {k: T.today(k) for k in 'rph'}; s.base['m'] = np.load(MEAN[names[0]]) if len(names) == 1 else np.concatenate([np.load(MEAN[n]) for n in names])
    def lm(s, model, mode): return np.concatenate([np.load(f'{F}/{model}-{mode}-{n}.npy') for n in s.names])
    def hv(s, y): h, v, _, _ = line(y, np.ones_like(y)); return inside(h, s.i, s.oh), v, h
