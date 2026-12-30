"""Does the engine accept the new times and melody? Loudness and length of each sound, times from our own score.   python3 levels.py <folder with form/id.wav, .json> <form now> <form new>"""
import glob, json, os, sys, numpy as np, soundfile as sf
d, *N = sys.argv[1:]; V = {}
for n in N:
    for f in sorted(glob.glob(f'{d}/{n}/*.wav')):
        x, fs = sf.read(f); s = [q for q in json.load(open(f[:-3] + 'json')) if q['p'] != '_']; e = np.array([10 * np.log10((x[int(q['t0'] * fs):int(q['t1'] * fs) + 1] ** 2).mean() + 1e-9) for q in s]); m = np.quantile(e, .9)
        for k, q in enumerate(s): V.setdefault((n, os.path.basename(f)), []).append((q['p'], e[k] - m, q['t1'] - q['t0']))
A = {n: [] for n in N}; same = 0
for f in {k[1] for k in V}:
    a, b = (V[n, f] for n in N)
    if [q[0] for q in a] == [q[0] for q in b]: same += 1; A[N[0]] += a; A[N[1]] += b
L = {n: np.array([q[1] for q in A[n]]) for n in N}; D = {n: 1000 * np.array([q[2] for q in A[n]]) for n in N}; p = np.array([q[0] for q in A[N[0]]]); vow = np.array([q[0] in 'AEIOU' for q in p]); df = L[N[1]] - L[N[0]]; print(same, 'texts,', len(p), 'sounds; new less now, dB: mean %.2f SD %.2f, 0.5 and 99.5 %%: %.1f %.1f' % (df.mean(), df.std(), *np.quantile(df, [.005, .995])))
for n in N: print(f'{n:14s} vowels: level SD {L[n][vow].std():.2f} dB, 0.5 % {np.quantile(L[n][vow], .005):.1f}, highest {L[n][vow].max():.1f}; length ms 0.5 % {np.quantile(D[n][vow], .005):.0f} middle {np.median(D[n][vow]):.0f} 99.5 % {np.quantile(D[n][vow], .995):.0f}; other sounds: 0.5 % {np.quantile(L[n][~vow], .005):.1f} highest {L[n][~vow].max():.1f}')
for q in sorted(set(p)):
    k = p == q
    if k.sum() > 30 and abs(df[k].mean()) > .7: print('  ', q, 'new less now %.1f dB' % df[k].mean(), k.sum())
