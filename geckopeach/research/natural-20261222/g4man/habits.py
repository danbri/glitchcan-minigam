"""Habits as inputs of the network: the numbers of zdata.py for the phone before, this phone and the next one, after the features of net3 (flt) and before the planner tracks."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../r3net")
from net3 import *
def cols(d, z):
    k = segs(d); q = np.concatenate([np.zeros((1, z.shape[1])), z, np.zeros((1, z.shape[1]))]); return np.concatenate([q[k], q[k + 1], q[k + 2]], 1).astype(np.float32)
def withhabits(D, Z): return D if Z is None else {i: {**d, 'flt': np.c_[d['flt'], cols(d, Z[i])]} for i, d in D.items()}
def morein(SH, n):
    """n more inputs with zero weights: step 0 is the start network"""
    w = dict(SH['net']); a = w['a']; return {**SH, 'net': {**w, 'a': jnp.concatenate([a[:-22], jnp.zeros((n, a.shape[1])), a[-22:]])}}
