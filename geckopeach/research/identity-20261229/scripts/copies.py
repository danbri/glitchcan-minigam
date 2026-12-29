"""The engine copies of real speakers (older network of four speakers): how alike are two different persons in one engine?   python3 copies.py"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/speakers')
from likeness import *
R = {n: voice('/home/user/wt-diff-dl/r3spk/v/m3-%s-s0' % n) for n in ('bdl', 'rms', 'slt', 'clb')}
for a, b in (('bdl', 'rms'), ('slt', 'clb'), ('bdl', 'slt'), ('rms', 'clb')): print('copies', a, b, [round(like(R[a], R[b], k), 2) for k in X])
