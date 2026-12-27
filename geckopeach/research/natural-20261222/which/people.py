"""The recordings of CMU ARCTIC with their phone times, and the pitch measurement: used by ours.py, tool.py, amount.py."""
import json, os, pickle
import numpy as np, parselmouth, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); W = '/home/user/wt-diff-dl/'; _D = {}
TEXT = {'bdl-' + k: v for k, v in ((r['id'].split('-')[1], r['text']) for r in json.load(open(W + 'bdl400/ref.json')))}
DEV = ['bdl-b' + n for n in '0017 0019 0027 0048 0070 0107 0141 0147'.split()]
def rec(who, i):
    if who not in _D: _D[who] = pickle.load(open(f'{W}r3spk/data/{who}.pkl', 'rb'))
    return _D[who][who + '-' + i.split('-')[1]]
def sound(who, i): return rec(who, i)['x'].astype(float)  # 16 kHz
def phones(who, i):
    """[[phone, start, end], ...] from the first to the last sound; '_' = pause"""
    a = [[p[0], float(p[1][0]), float(p[1][3])] for p in rec(who, i)['al']]
    while a[0][0] == '_': a.pop(0)
    while a[-1][0] == '_': a.pop()
    return a
def curve(x, fs, lo=60, hi=300):
    """times and pitch in Hz of the voiced parts, each 5 ms (Praat)"""
    p = parselmouth.Sound(np.asarray(x, float), fs).to_pitch_ac(.005, lo, pitch_ceiling=hi); f = p.selected_array['frequency']; return p.xs()[f > 0], f[f > 0]
def middle(c): return float(np.median(c[1]))
