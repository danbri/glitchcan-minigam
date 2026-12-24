"""Data of test R: words, phone times, pauses and pitch of the recordings of slt and clb (V).   python3 realdata.py <out.json>     st: semitones, moved so that the median of the speaker is that of the man's file (125.3 Hz)"""
from four import *
o = {}; MID = 12 * np.log2(1.253)
for k in ('slt', 'clb'):
    s = Spk(k); FR = json.load(open(f'{S}/{k}/front.json')); med = np.median(cat([(lambda g: g[np.isfinite(g)])(s.M[i]['f0'][1]) for i in s.train]))
    for i in s.V:
        M = s.M[i]; f = s.F[i]; d = .0475 - M['t'][0, 0]; tt, g = M['f0']; v = np.isfinite(g); v &= np.abs(g - np.median(g[v])) < 7; o[f"{i}{k}"] = dict(w=FR[i]['w'], p=[q['p'] for q in f['ph']], t=(M['t'] + d).round(4).tolist(), br=list(s.br[i]), mid=round(float(np.median(g[v]) - med + MID), 3), st=[[round(float(a + d), 4), round(float(b - med + MID), 3)] for a, b in zip(tt[v], g[v])])
json.dump(o, open(sys.argv[1], 'w')); print(len(o), 'sentences')
