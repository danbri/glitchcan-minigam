"""The usual end of a statement of readers: four points of each syllable from the last strong one, less the mean of the pitch before it.   python3 falls.py <out.json> <table prefix> ...      semitones, median, for 0, 1 and 2 weak syllables at the end"""
import json, sys, numpy as np; from tables import Table
T = Table(*sys.argv[2:]); F = T.first; B = {0: [], 1: [], 2: []}
for j, q in enumerate(T.S):
    a = T.accent[F[j]:F[j + 1]]; n = len(a)
    if T.g[j] == '-' or q['ends'][-1] != '.' or n < 6 or not a[-3:].any(): continue
    t = int(np.argmax(a[::-1])); y = np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan); B[t].append(y[n - 1 - t:] - np.nanmean(y[:n - 1 - t]))
json.dump({t: np.round(np.nanmedian(np.array(v), 0), 2).tolist() for t, v in B.items()}, open(sys.argv[1], 'w')); print({t: len(v) for t, v in B.items()}, open(sys.argv[1]).read())
