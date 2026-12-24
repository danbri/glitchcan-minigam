"""Likeness of voices to the recordings of the four training speakers on all renders of a folder (20 texts x 4 = 80 clips), exact numbers.  python3 like80.py <folder> <voice> ...   (<folder>/<voice>-s0 .. -s3)"""
import sys, os, glob
from search import *
R = real(); L = limits(R); print('strict limits', {x: {k: round(L[k][x], 3) for k in K.X} for x in SEX})
for v in sys.argv[2:]:
    d = f'{sys.argv[1]}/all-{v}'; os.makedirs(d, exist_ok=True)
    for s in range(4): [os.path.lexists(p) or os.symlink(f, p) for f in glob.glob(f'{sys.argv[1]}/{v}-s{s}/*.wav') for p in [f'{d}/s{s}-' + os.path.basename(f)]]
    x = 'man' if v in ('M5', 'old-man') or v[0] == 'm' else 'woman'; show(v, '%d clips' % len(glob.glob(d + '/*.wav')), 0, 0, K.voice(d), R, L, x)
