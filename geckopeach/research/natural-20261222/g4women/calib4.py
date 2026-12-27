"""Gain of the pitch: the spread and the speed of the pitch of the timing file on TRAINING texts, against the women.   python3 calib4.py <timing file> <sf> <gain> [<gain> ...]     (100 texts of each woman, seed 0)"""
import sys; A = sys.argv[1:]; sys.argv = [sys.argv[0]]
from four import *
import subprocess; from speed import speed
VO = set(VOW + 'B D G DX V DH Z ZH JH M N NG L R W Y'.split()); Q = {k: Spk(k) for k in ('slt', 'clb')}; I = {k: Q[k].train[::8] for k in Q}
def st(y, ok, g, v): m = (y * ok).sum() / ok.sum(); f = g[v]; f = f[np.abs(f - np.median(f)) < 7]; s = speed(g, v); return [np.sqrt((((y - m) ** 2) * ok).sum() / ok.sum()), np.subtract(*np.percentile(f, [90, 10])) / 2.563, s.mean() if len(s) else np.nan]
z = np.array([st(M['y'], M['ok'] + 1e-3, M['f0'][1], np.isfinite(M['f0'][1])) for k in Q for M in (Q[k].M[i] for i in I[k])]); print('the women       spread %.2f range %.2f speed %.1f' % tuple(np.nanmean(z, 0)))
for g in A[2:]:
    R = []
    for k in Q:
        json.dump(I[k], open(S + '/c-ids.json', 'w')); subprocess.run(['node', H4 + '/gen4.mjs' if (H4 := os.path.dirname(os.path.abspath(__file__))) else '', A[0], f'{S}/{k}/front.json', S + '/c-ids.json', S + '/c-out.json', json.dumps(dict(gain=float(g), spread=[0, float(A[1]), 0]))], check=True)
        for i, r in json.load(open(S + '/c-out.json')).items():
            s = np.array(r['st']); v = np.zeros(len(s), bool)
            for p, (a, b) in zip(r['p'], r['t']): v |= (p in VO) & (s[:, 0] >= a) & (s[:, 0] < b)
            R.append(st(np.array(r['y'])[:, 1].reshape(-1, 4), Q[k].M[i]['ok'] + 1e-3, s[:, 1], v))
    print('gain %s, rest %s  spread %.2f range %.2f speed %.1f' % ((g, A[1]) + tuple(np.nanmean(np.array(R), 0))), flush=True)
