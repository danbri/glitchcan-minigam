"""Irregular over regular (0.1 to 1 kHz, vowels only) against: loudness of the frame, time after the start and before the end of the vowel, neighbour without voice, pitch.   python3 where2.py kokoro chain2 ... bdl rms
Vowel frames without a clear period count as r = 0.3. Cells: number, median irr dB, share clear."""
import os, pickle, sys
import soundfile as sf, numpy as np
from regular import one
from where import K
W = os.environ['PULSE'] + '/'; R = {}
def frames(n):
    man = n in ('bdl', 'rms'); D = pickle.load(open(f'/home/user/wt-diff-dl/r3spk/data/{n}.pkl' if man else W + 'dev-mic.pkl', 'rb')); D = {i: D[i] for i in sorted(D) if 'b0118' <= i[4:] <= 'b0148'} if man else D['D']; D = dict(list(D.items())[:20]); o = []
    for i, d in D.items():
        T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] for a in d['al']]; m = len(P); F, _ = one((sf.read(W + (f'wav/men/{i}.wav' if man else f'wav/dev/{n}-{i}.wav'))[0])); mx = np.percentile([r['e'] for r in F], 95)
        for r in F:
            k = max(0, np.searchsorted(T0, r['t'], 'right') - 1)
            if K.get(P[k]) != 'vowel' or k + 1 >= m: continue
            o.append([r['r'] if r['v'] else .3, 10 * np.log10(r['e'] / mx), r['t'] - T0[k], T0[k + 1] - r['t'], K.get(P[k - 1]) == 'no voice', K.get(P[k + 1]) == 'no voice', m - k, 1 / r['P'] if r['v'] else 0, r['v']])
    return np.array(o, float)
if __name__ == '__main__':
    N = sys.argv[1:]; R = {n: frames(n) for n in N}; print('%-34s' % '' + ''.join('%24s' % n for n in N))
    def row(t, f): print('%-34s' % t + ''.join('%8d %7.1f %7.2f' % (f(q).sum(), 10 * np.log10(1 / max(np.median(q[f(q), 0]), .01) - 1) if f(q).sum() > 9 else np.nan, (q[f(q), 0] > .6).mean()) for q in R.values()))
    row('all vowel frames', lambda q: q[:, 0] < 9); row('voiced (tracker)', lambda q: q[:, 8] > 0)
    for a, b in ((-3, 9), (-6, -3), (-9, -6), (-12, -9), (-16, -12), (-22, -16), (-30, -22)): row('loudness %d to %d dB' % (a, b), lambda q: (q[:, 1] > a) & (q[:, 1] <= b))
    mid = lambda q: (q[:, 2] > .03) & (q[:, 3] > .03); row('first 30 ms, after voiceless', lambda q: (q[:, 2] < .03) & (q[:, 4] > 0)); row('first 30 ms, other', lambda q: (q[:, 2] < .03) & (q[:, 4] == 0)); row('last 30 ms, before voiceless', lambda q: (q[:, 3] < .03) & (q[:, 5] > 0)); row('last 30 ms, other', lambda q: (q[:, 3] < .03) & (q[:, 5] == 0)); row('middle', mid); row('middle, loud (-6)', lambda q: mid(q) & (q[:, 1] > -6)); row('middle, last 4 phones', lambda q: mid(q) & (q[:, 6] <= 5))
    for a, b in ((60, 85), (85, 100), (100, 115), (115, 130), (130, 200)): row('middle, pitch %d to %d' % (a, b), lambda q: mid(q) & (q[:, 7] > a) & (q[:, 7] <= b))
