"""One time, on the machine that has the working files: packs what took long to compute (phone times, closure instants, planner tracks, releases, constants of the tubes) into kit/. data.py makes the training data from it and the public recordings.
  python3 kit.py       Only sentences a0001 to b0148 with split = train or V. The texts of T20 and all later sentences are not in the kit."""
import json, lzma, pickle, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)) + '/kit/'; W = '/home/user/wt-diff-dl/'; S = W + 'r3spk/'
R = pickle.load(open(S + 'rel.pkl', 'rb')); n = 0
for s in ('bdl', 'rms', 'slt', 'clb'):
    D = pickle.load(open(S + f'data/{s}.pkl', 'rb')); P = json.load(open(S + f'{s}/plan-man.json')); ids = [i for i in D if i[4:] <= 'b0148' and D[i]['split'] in ('train', 'V')]; po = S + f'{s}/polarity.json'
    T = [np.concatenate([np.asarray(P[i]['x'], float), np.asarray(P[i]['src'], float)], 1) for i in ids]; Q = np.round(np.concatenate(T) * 1e4).astype(np.int32); assert np.abs(Q / 1e4 - np.concatenate(T)).max() < 1e-9
    head = dict(polarity=json.load(open(po))['polarity'] if os.path.exists(po) else 1, ids=ids, split=[D[i]['split'] for i in ids], frames=[len(t) for t in T], cols=T[0].shape[1], instants=[len(D[i]['gci']) for i in ids], samples=[len(D[i]['x']) for i in ids], al=[D[i]['al'] for i in ids], w=[P[i]['w'] for i in ids], rel=[R[i] for i in ids])
    b = json.dumps(head, separators=(',', ':')).encode(); g = np.concatenate([D[i]['gci'] for i in ids]).astype('<f8').tobytes(); v = np.concatenate([D[i]['vo'] for i in ids]).astype('i1').tobytes(); q = np.diff(Q, axis=0, prepend=0).astype('<i4').T.tobytes()
    z = lzma.compress(len(b).to_bytes(4, 'little') + b + g + v + q, preset=6); open(H + s + '.xz', 'wb').write(z); n += len(z); print(s, len(ids), 'sentences', len(z), 'bytes', flush=True)
json.dump({k: json.load(open(S + f'consts/{k}.json')) for k in (33, 35, 36, 38, 39, 44, 45, 48, 50, 51)}, open(H + 'tubes.json', 'w'), separators=(',', ':')); json.dump(json.load(open(S + 'spk-shift.json')), open(H + 'spk-shift.json', 'w'))
open(H + 'stats.npz', 'wb').write(open(W + 'signal/stats.npz', 'rb').read()); print('all', n)
