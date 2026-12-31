"""Where in the sentence do readers of stories (LibriTTS, test.clean) and readers of single plain sentences (CMU ARCTIC) have their pitch, and ours?   python3 places.py <table prefix> <folder of arms.py> [least,most syllables]
Statements; mean over the readers, semitones round the mean of the sentence, width as in the table."""
import sys, warnings, numpy as np; from arms import *; warnings.simplefilter('ignore')
T, names, X, use = table_of(sys.argv[1]); lo, hi = map(int, (sys.argv[3] if len(sys.argv) > 3 else '2,999').split(',')); F = T.first; Y = dict(readers=T.y, p=T.same(T.today('p')), **{n: np.load(f'{sys.argv[2]}/{n}.npy') for n in ('c5', 'c1', 'm', 'mpc1')})
print('| | first | second | third | middle part | third last | second last | last | movement in the last | up over 1, % | place of the highest |\n|---|---|---|---|---|---|---|---|---|---|---|')
for q in 'FM':
    for n, y in Y.items():
        R = {}
        for j in range(len(T.S)):
            a, b = F[j], F[j + 1]
            if T.g[j] != q or not use[a] or b - a < 7 or not lo <= b - a <= hi: continue
            s = np.where(T.o[a:b] > 0, y[a:b], np.nan); m = np.nanmean(s, 1); m = m - np.nanmean(m); l = s[-1][np.isfinite(s[-1])]; R.setdefault(T.reader[j], []).append([*m[:3], np.nanmean(m[3:-3]), *m[-3:], l[-1] - l[0] if len(l) > 1 else np.nan, 100. * (l[-1] - l[0] > 1) if len(l) > 1 else np.nan, np.nanargmax(m) / (len(m) - 1)])
        v = np.array([np.nanmean(r, 0) for r in R.values() if len(r) > 9]); print(f"| {'women' if q == 'F' else 'men'}, {n} ({len(v)}) | " + ' | '.join('%+.1f' % x if k < 8 else '%.0f' % x if k == 8 else '%.2f' % x for k, x in enumerate(np.nanmean(v, 0))) + ' |')
