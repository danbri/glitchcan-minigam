"""The man's own sentences (bdl, training sentences and V; not T20) in the form of prep.py.   python3 man.py <out.pkl>     Input: pros/ scratch folder (front.json, breaks.json, targets.pkl)"""
import sys, json, pickle, subprocess, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); B = '/home/user/wt-diff-dl/pros/'; F = json.load(open(B + 'front.json')); P = pickle.load(open(B + 'targets.pkl', 'rb')); K = json.load(open(B + 'breaks.json')); te = open(B + '../t20.txt').read().split(); va = open(B + 'v20.txt').read().split(); W = []; I = [i for i in P if i not in te]
for i in I:
    t = P[i]['t']; k = 0; S = []
    for j, w in enumerate(F[i]['w']): n = len(w['phones']); S.append(dict(t=w['t'], end=w['end'], func=w['func'], phones=[[*p, *map(float, t[k + a])] for a, p in enumerate(w['phones'])], pause=bool(K[i][j]) and j < len(F[i]['w']) - 1)); k += n
    assert k == len(t); W.append(S)
tmp = sys.argv[1] + '.tmp'; json.dump(W, open(tmp + '1', 'w')); subprocess.run(['node', H + '/corpus.mjs', tmp + '1', tmp + '2'], check=True); C = json.load(open(tmp + '2')); O = []
MED = np.median(np.concatenate([P[i]['y'][P[i]['ok'] > 0] for i in I])); SD = np.concatenate([P[i]['y'][P[i]['ok'] > 0] for i in I]).std()
for i, c, w in zip(I, C, W):
    if c is None: print('no', i); continue
    O.append(dict(id=i, val=i in va, spk=-1, ssd=SD, kinds=c['kinds'], kind=c['kinds'][-1], x=np.array(c['x'], np.float32), y=P[i]['y'] - MED, ok=P[i]['ok'], t=P[i]['t'], syl=c['syl'], ph=c['ph'], text=' '.join(x['t'] + x['end'] for x in w), last=True, pause=[x['pause'] for x in w]))
pickle.dump(O, open(sys.argv[1], 'wb')); print(len(O), 'sentences of the man; median %.2f semitones over 100 Hz, SD of the four values %.2f' % (MED, SD), 'commas', sum(o['text'].count(',') for o in O), 'with a pause', sum(sum(p for p, w in zip(o['pause'], o['text'].split()) if w.endswith(',')) for o in O))
