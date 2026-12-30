"""What differs in each group: level of ours less the teacher's in seven bands (dB, power over all its time) and the mean size of the error in frames of 25 ms.   python3 levels.py <work folder>"""
import json, pickle, sys, numpy as np; from exchange import everything, delay, GROUPS; W = sys.argv[1]; E = [80, 300, 600, 1000, 2000, 3500, 5000, 7000]; n = 400; f = np.fft.rfftfreq(512, 1 / 16000); w = np.hanning(n)
pic = lambda x: np.stack([(np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x, 200), n)[::80] * w, 512)) ** 2)[:, (f >= a) & (f < b)].sum(1) for a, b in zip(E[:-1], E[1:])], 1)
for v, k in (('man', 'am_michael'), ('woman', 'af_heart')):
    J, P = json.load(open(f'{W}/in-{v}/in.json')), pickle.load(open(f'{W}/say/{k}.pkl', 'rb')); late = delay([f'{W}/s-{v}/1/{i}.wav' for i in J], [P[i]['x'] for i in J]); A = {g: [] for g in GROUPS}
    for i in J:
        S = everything(J[i], P[i]['x'], f'{W}/s-{v}', i, late, (1,)); T, O = pic(S.T), pic(S.O[1])
        for g in GROUPS: m = S.M[g]; j = np.arange(len(T)) * 5; on = m[np.minimum(j, len(m) - 1)] & (j < len(m)); A[g].append((T[on], O[on]))
    print(v, 'ours less the teacher, dB, bands', ' '.join(f'{a}-{b}' for a, b in zip(E[:-1], E[1:])), '| mean size of the error in one frame')
    for g in GROUPS: T, O = (np.concatenate([a[q] for a in A[g]]) for q in (0, 1)); fl = 1e-5 * T.max(); print('  %-8s' % g, ' '.join('%+5.1f' % x for x in 10 * np.log10(O.mean(0) / T.mean(0))), '|', ' '.join('%4.1f' % x for x in np.abs(10 * np.log10((O + fl) / (T + fl))).mean(0)), '| all %.1f' % np.abs(10 * np.log10((O + fl) / (T + fl))).mean())
