"""Steps of the pitch between two neighbour periods inside vowels: the man's closure instants (recordings) and those of the voices.   python3 periods.py <root with <voice>/s0..s3> <voices>
Columns: steps over 3 semitones for each 1,000 period pairs; at which period of the voiced part (0 1 2 3+); percentiles of |step| (semitones) 50 90 99 99.9; for periods 0-3 and later ones."""
import pickle, json, sys, numpy as np
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); VC = VOW | set('M N NG L R W Y V DH Z ZH B D G JH DX'.split())
def meas(items):
    S, P = [], []
    for g, ph in items:
        T = np.diff(g); c = (g[1:] + g[:-1]) / 2; st = -12 * np.log2(T); k = np.array([next((k for k, z in enumerate(ph) if z[1] <= t < z[2]), -1) for t in c]); vo = np.array([j >= 0 and ph[j][0] in VC for j in k]); vw = np.array([j >= 0 and ph[j][0] in VOW for j in k]); n = np.zeros(len(c), int)
        for j in range(1, len(c)): n[j] = n[j - 1] + 1 if vo[j] and vo[j - 1] and T[j] < .02 else 0
        m = vw[1:] & vw[:-1] & (T[1:] < .02) & (T[:-1] < .02) & (T[1:] > .0035) & (T[:-1] > .0035); S += list(np.abs(np.diff(st))[m]); P += list(n[:-1][m])
    S, P = np.array(S), np.array(P); q = lambda s: '%6.1f /1000 | %s' % (1000 * np.mean(s > 3), ' '.join('%.2f' % v for v in np.percentile(s, [50, 90, 99, 99.9]))); return 'pairs %d  all %s   first 4 %s   later %s   where %s' % (len(S), q(S), q(S[P < 4]), q(S[P >= 4]), [int(((S > 3) & (np.minimum(P, 3) == j)).sum()) for j in range(4)])
D = pickle.load(open('/home/user/wt-diff-dl/r3net/data-rel2.pkl', 'rb')); I = [i for i in D if i.startswith('bdl')]
print('man (%d sentences)' % len(I), meas([(np.asarray(D[i]['gci']), [(a[0], (a[1][0] + a[1][1]) / 2, (a[1][2] + a[1][3]) / 2) for a in D[i]['al']]) for i in I]))
for v in sys.argv[2].split(','): print('%-4s' % v, meas([(np.array(q['gci']), q['phones']) for s in range(4) for q in json.load(open(f'{sys.argv[1]}/{v}/s{s}/info.json')).values()]))
