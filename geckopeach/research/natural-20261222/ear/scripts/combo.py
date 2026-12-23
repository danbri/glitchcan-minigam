"""combo.py <work dir>: means of two to four measures (each scaled: 0 = real, 1 = ours now, both sexes pooled), against the same rules, on all sentences and on each half of the sentences."""
import itertools, json, sys
import numpy as np
W = sys.argv[1]; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import evalear as V, table as T
z = np.load(W + '/clips.npz'); A = {}
for k in z.files: m, s = k.split('|'); A.setdefault(m, {})[s] = z[k]
N = ['knn3', 'knn6', 'knn9', 'knn12', 'fault6', 'fault7', 'fault8', '-utmos22']
def sc(O): r = np.nanmean(np.concatenate([O[s] for s in V.MEN + V.WOM])); g = np.nanmean(np.r_[O['man-now'], O['woman-now']]) - r; return {s: (v - r) / g for s, v in O.items()}
B = {m: sc(A[m]) for m in N}; out = {}
def cut(O, h): return {s: np.where([V.half.get(i, h) == h for i in V.F[s]['ids']], v, np.nan) for s, v in O.items()}
def main():
    for n in (1, 2, 3, 4):
        for c in itertools.combinations(N, n):
            ss = set.intersection(*(set(B[m]) for m in c)); O = {s: np.mean([B[m][s] for m in c], 0) for s in ss}; out['+'.join(c)] = [T.row('+'.join(c), V.report(o)) for o in (O, cut(O, 0), cut(O, 1))]
    k = sorted(out, key=lambda k: (-min(sum(r[0]) for r in out[k][1:]), -sum(out[k][0][0]), len(k)))
    print("| measure (mean) | passed: all, half 1, half 2 | T1 AUC m/w | d' m/w | T2 Kokoro | Kitten | T3 repair | T4 | re World | T5 worst cheat (all; half 1; half 2) | T6 Libri | T7 eSpeak |\n|" + '---|' * 12)
    P = lambda r: f'{sum(r[0])}' + ('' if all(r[0]) else ' (not ' + ' '.join('T%d' % (i + 1) for i, o in enumerate(r[0]) if not o) + ')')
    for m in k[:int(sys.argv[2]) if len(sys.argv) > 2 else 20]: a, b, c = out[m]; print(f'| {m} | {P(a)}, {P(b)}, {P(c)} | ' + ' | '.join(a[1][1:8]) + f' | {a[1][8]}; {b[1][8]}; {c[1][8]} | ' + ' | '.join(a[1][9:11]) + ' |')
if __name__ == '__main__': main()
