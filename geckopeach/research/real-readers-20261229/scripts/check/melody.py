"""Melody without any borders: from the pitch track of voiced frames of each sentence (outer 1 % and jumps of an octave taken out).  python3 melody.py <who.json> <folder of readers> <our folder> <out.json>
height: SD of the middle of the sentences; width: SD inside a sentence; fast: mean change, semitones in 50 ms; end: last 150 ms of voice less the middle; start: highest value of the first third less the middle"""
import json, os, sys, numpy as np, parselmouth; from multiprocessing import Pool; from scipy.signal import medfilt; from lay import *
def one(f):
    x, _ = read(f); x = sosfiltfilt(butter(4, 75, 'hp', fs=FS, output='sos'), x); s = parselmouth.Sound(x, FS); p = s.to_pitch_ac(time_step=.01, pitch_floor=65, pitch_ceiling=400); z = p.selected_array['frequency']; m = np.median(z[z > 0]); z = medfilt(z, 3); ok = (z > m / 1.9) & (z < m * 1.9); v = 12 * np.log2(np.where(ok, z, m) / 100); q = v[ok]
    d = [abs(v[i + 5] - v[i]) for i in range(len(v) - 5) if ok[i:i + 6].all()]; k = np.flatnonzero(ok); return [np.median(q), q.std(), np.mean(d), np.median(q[-15:]) - np.median(q), np.max(q[:len(q) // 3]) - np.median(q)]
def person(a): n, F = a; return n, np.array([one(f) for f in F])
if __name__ == '__main__':
    who, rd, our, out = sys.argv[1:]; W = json.load(open(who)); L = readers(rd, W); J = [(n, [f for i, f in L[n].items() if i[0] == 's']) for n in W if n[0] == 'p'] + [(n, [f'{our}/{n}/s{i:02d}.wav' for i in range(24)]) for n in ('airhigh', 'airreal', 'presenthigh', 'presentreal')]
    with Pool(1) as p: V = dict(p.map(person, J, chunksize=1))
    o = {}; T = {n: dict(height=v[:, 0].std(), width=v[:, 1].mean(), fast=v[:, 2].mean(), end=v[:, 3].mean(), start=v[:, 4].mean()) for n, v in V.items()}
    for g, A in (('F', ('airhigh', 'airreal')), ('M', ('presenthigh', 'presentreal'))):
        for us in (1, 0):
            N = [n for n in T if n in W and W[n]['sex'] == g and (not us or W[n]['accent'] in ('American', 'Canadian'))]
            for k in T[A[1]]: v = np.array([T[n][k] for n in N]); o[f'{g} {"US" if us else "all"} {k}'] = [round(float(z), 2) for z in (*[T[a][k] for a in A], *np.quantile(v, [.05, .5, .95]), (v < T[A[1]][k]).mean())]; print(g, 'USA, Canada' if us else 'all', len(N), k, 'old %.2f new %.2f | readers 5 %% %.2f middle %.2f 95 %% %.2f | place %.2f' % tuple(o[f'{g} {"US" if us else "all"} {k}']))
    json.dump(o, open(out, 'w'))
