"""Paired table of the device test: ear (the first reference of score.py, as sigchk) and DNSMOS.  python3 devstat.py <root> <out.json> <a>-<b> ..."""
import sys, json, glob, os, numpy as np
R = sys.argv[1]; J = {}
for d in glob.glob(R + '/*+*'): s = json.load(open(d + '/score.json')); m = json.load(open(d + '/dnsmos.json')); J[os.path.basename(d)] = {i: list(np.round(np.array(s[i]['v'][0]) * 100, 2)) + m[i] for i in sorted(s)}
json.dump(J, open(sys.argv[2], 'w')); f = lambda n: (lambda a: np.c_[a[:, :4], a[:, :4].mean(1), a[:, 4:] * 100])(np.array(list(J[n].values()))); K = 'near6 near9 fault7 utmos EAR sig ovrl p808'.split()
for p in sys.argv[3:]:
    a, b = p.split('-')
    for k in ('none', 'speaker', 'room', 'both'): d = f(f'{a}+{k}') - f(f'{b}+{k}'); print('%-10s %-8s %5.1f %5.1f ' % (p, k, f(f'{a}+{k}')[:, 4].mean(), f(f'{b}+{k}')[:, 4].mean()), '  '.join('%s %+.1f+-%.1f' % (n, m, s) for n, m, s in zip(K, d.mean(0), d.std(0, ddof=1) / len(d) ** .5)), '| lower %d' % (d[:, 4] < 0).sum())
