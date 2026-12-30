"""Known changes in the sound of real readers: Praat makes one group of sounds 1.2 or 0.83 times as long (overlap-add), then the tool measures again.   python3 stretch.py <collected .pkl,...> <folder of wav files> <out.json> <frames network or mfa> ...
Which piece is stretched comes from align.py. So this shows whether a tool sees a change in a real voice, not whether its borders are right."""
import json, pickle, sys, os, numpy as np, soundfile as sf, parselmouth; from parselmouth.praat import call; from compare import places; from align import align
F, d, out, *tools = sys.argv[1:]; R = [r for f in F.split(',') for r in pickle.load(open(f, 'rb'))]; by = {}; [by.setdefault(r['reader'], []).append(r) for r in R if 8 <= len(r['text'].split()) <= 16]; R = [v[0] for v in by.values()]; O = places(R); G = {}
for r, o in zip(R, O):
    c = {k: np.concatenate([np.array(s[k]) for s in o['S']]) for k in ('r', 'st', 'ac')}; G[r['id']] = dict(strong=(c['r'] == 1) & (c['ac'] == 1), weak=(c['r'] == 1) & (c['st'] == 0), before=c['r'] == 0, after=c['r'] == 2)
def change(y, b, m, f):
    s = parselmouth.Sound(y, 16000); M = call(s, 'To Manipulation', .01, 65, 450); D = call('Create DurationTier', 'd', 0, s.xmax); call(D, 'Add point', 0, 1)
    for (a, e), k in zip(b, m):
        if k and e - a > .004: [call(D, 'Add point', float(t), v) for t, v in ((a, 1), (a + .0005, f), (e - .0005, f), (e, 1))]
    call([M, D], 'Replace duration tier'); return call(M, 'Get resynthesis (overlap-add)').values[0]
base = [dict(spk=r['reader'], id=r['id'], y=sf.read(f'{d}/{r["id"]}.wav')[0], words=[w['phones'] for q in r['phrases'] for w in q['words']]) for r in R]; X = {'same': [dict(u, y=change(u['y'], r['b'], np.zeros(len(r['b'])), 1)) for u, r in zip(base, R)]}
for k in ('strong', 'weak', 'before', 'after'):
    for f in (1.2, .83): X[k, f] = [dict(u, y=change(u['y'], r['b'], G[r['id']][k], f)) for u, r in zip(base, R)]
Z = {}; ln = lambda b: np.log(np.maximum(.008, b[:, 1] - b[:, 0]))
for t in tools:
    if t == 'mfa': T = lambda U: align(U)
    else: from frames import Net; T = Net(t).align
    n = os.path.basename(t); A = T(X['same'])
    for (k, f) in [x for x in X if x != 'same']:
        B = T(X[k, f]); D = [((ln(B[i]) - ln(A[i]))[G[i][k]].mean(), (ln(B[i]) - ln(A[i]))[~G[i][k]].mean()) for i in A if i in B]; m, o = np.mean(D, 0); Z[f'{n} {k} {f}'] = [float(m), float(o)]; print(f'{n:10s} {k:7s} x {f}: true {np.log(f):+.3f}, measured {m:+.3f} +- {np.std([a for a, _ in D]) / len(D) ** .5:.3f} (ratio {m / np.log(f):.2f}), the others {o:+.3f}; {len(D)} readers', flush=True)
json.dump(Z, open(out, 'w'), indent=0)
