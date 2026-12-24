"""The main word from the usual pitch of different models (out of the fold, at the recorded times): how often is it that of each man?   python3 mainword.py
bdl-a = today's network; four-a = network of all four speakers; +r, +p32, +s+p32 = with the language model; two = mean of the values for bdl and for rms; o = with the rest of the other speakers; mean = the plain mean of the pitch of the two women (what a person as judge would know)"""
import sys; sys.argv = sys.argv[:1]
import hear as HE; from hear import *; import warnings; warnings.simplefilter('ignore')
O = '/home/user/wt-diff-dl/meaning/oof/'
def split(k, a): n = np.r_[0, np.cumsum([len(Q[k].F[i]['syl']) for i in Q[k].train])]; return {i[4:]: a[x:y] for i, x, y in zip(Q[k].train, n, n[1:])}
n4 = np.r_[0, np.cumsum([sum(len(Q[k].F[i]['syl']) for i in Q[k].train) for k in SPK])]
four = lambda f: {k: split(k, np.load(O + f'f0-bdl-rms-slt-clb-{f}.npy')[n4[j]:n4[j + 1]]) for j, k in enumerate(SPK)}
two = lambda f: (lambda q: {i: (q['bdl'][i] + q['rms'][i]) / 2 for i in q['bdl'] if i in q['rms'] and len(q['bdl'][i]) == len(q['rms'][i])})(four(f))
M = {'bdl-a': split('bdl', np.load(O + 'f0-bdl-a.npy')), 'bdl-r': split('bdl', np.load(O + 'f0-bdl-r.npy')), **{f'four-{f}': four(f)['bdl'] for f in ('a', 's', 'p32', 'r', 's+p32')}, **{f'two-{f}': two(f) for f in ('a', 'p32', 'r', 's+p32')}, 'women': {i: (Q['slt'].M['slt-' + i]['y'] + Q['clb'].M['clb-' + i]['y']) / 6 for i in R_ if len(Q['slt'].M['slt-' + i]['y']) == len(Q['clb'].M['clb-' + i]['y'])} if (R_ := [i for (k, i) in R if k == 'slt' and ('clb', i) in R]) else {}}
for n, v in M.items():
    for i, y in v.items():
        if ('bdl', i) in R and len(y) == len(Q['bdl'].F['bdl-' + i]['syl']): R[n, i] = words(Q['bdl'].F['bdl-' + i], Q['bdl'].M['bdl-' + i]['t'], 3 * y, Q['bdl'].M['bdl-' + i]['ok'], L0['bdl'])
HE.IDS[:] = [i for i in IDS if all((n, i) in R for n in M)]; print(len(HE.IDS), 'sentences; content words; main word by pitch over the line. Columns: with bdl, with rms, mean of both; difference of the mean to bdl-a')
base = None; f = lambda a: [cmp_(a, b, 'p') for b in ('bdl', 'rms')]; ref = cmp_('bdl', 'rms', 'p'); print('  %-12s same %.1f +- %.1f, two highest %.1f, correlation %.3f' % ('bdl with rms', 100 * ref[:, 0].mean(), 100 * se(ref[:, 0]), 100 * ref[:, 2].mean(), np.nanmean(ref[:, 1])))
for n in M:
    a, b = f(n); m = (a + b) / 2; base = m if base is None else base; d = m - base
    print('  %-12s same %.1f %.1f %.1f (%+.1f +- %.1f)  two highest %.1f (%+.1f +- %.1f)  correlation %.3f (%+.3f +- %.3f)' % (n, 100 * a[:, 0].mean(), 100 * b[:, 0].mean(), 100 * m[:, 0].mean(), 100 * d[:, 0].mean(), 100 * se(d[:, 0]), 100 * m[:, 2].mean(), 100 * d[:, 2].mean(), 100 * se(d[:, 2]), np.nanmean(m[:, 1]), np.nanmean(d[:, 1]), se(d[:, 1])))
