"""Clip by clip: which windows are outside what ordinary readers do?   python3 clips.py <readers: folder,folder,...> <folder with ref.json> ...
Limit: the value that 5 % of the windows of the readers exceed (all readers together). Printed: share of the windows of the clip over it, in units of 5 % (1 = as the readers), and the worst place [s, phone, value / limit]."""
import sys, os, json, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import waver as W, phones as P, numpy as np
K = 'p80 p150 l80 l150 e80 e150 f80'.split(); C = '/tmp/waver-limits.json'
if __name__ == '__main__':
    A = sys.argv[1].split(',')
    if os.path.exists(C): lim = json.load(open(C))
    else: Q = [P.table(d) for d in A]; lim = {k: float(np.mean([np.percentile(np.concatenate([q[k] for q in t]), 95) for t in Q])) for k in K}; lim['con'] = float(np.mean([np.percentile(np.abs(np.concatenate([q['con'] for q in t])), 95) for t in Q])); json.dump(lim, open(C, 'w'))
    print('limits', {k: round(v, 2) for k, v in lim.items()}); print('%-10s ' % '' + ' '.join('%6s' % k for k in K + ['con']))
    for d in sys.argv[2:]:
        J = json.load(open(d + '/ref.json')); T = []
        for r in J:
            q = P.sentence(W.load(f"{d}/{r['wav']}"), r['phones']); v = [np.mean(np.array(q[k]) > lim[k]) / .05 if len(q[k]) else np.nan for k in K] + [np.sum(np.abs(np.array(q['con'])) > lim['con'])]; T.append(v); print('%-10s ' % (os.path.basename(d) + '/' + r['id'][-5:]) + ' '.join('%6.1f' % z for z in v), flush=True)
        print('%-10s ' % ('  mean') + ' '.join('%6.1f' % z for z in np.nanmean(T, 0)))
