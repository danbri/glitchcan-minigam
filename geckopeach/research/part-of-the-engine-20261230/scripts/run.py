"""Scores of all exchanges.   python3 run.py <work folder> <controls|groups> <turn: 0 to 3> <opinion|near> [man,woman] [ids]
Turn t uses the noise 1 + (number of the sentence + t) mod 4 and its own draw by lot. Writes <work>/scores.json {voice: {id: {noise: {condition: {u, q, near, sec}}}}}; what is there is not made again. ONLY=<beginning of a condition,...>: only these."""
import json, os, pickle, sys, time; W, stage, turn, kind = sys.argv[1:5]; voices = (sys.argv[5] if len(sys.argv) > 5 else 'man,woman').split(','); only = sys.argv[6].split(',') if len(sys.argv) > 6 else None; os.environ.setdefault('WORK', W)
import numpy as np; from judges import Utmos, Nisqa, Near; from exchange import everything, conditions, delay; out = f"{W}/{os.environ.get('OUT', 'scores')}.json"; R = json.load(open(out)) if os.path.exists(out) else {}
if kind == 'near': N = Near()
else: U, Q = Utmos(), Nisqa()
D = {}
for w in voices:
    J, P = json.load(open(f'{W}/in-{w}/in.json')), pickle.load(open(f'{W}/say/{dict(man="am_michael", woman="af_heart")[w]}.pkl', 'rb')); late = delay([f'{W}/s-{w}/1/{i}.wav' for i in J], [P[i]['x'] for i in J]); D[w] = (J, P, late)
t0 = time.time(); made = 0
for n in range(24):
    i = f'g{n + 1:02d}'
    if only and i not in only: continue
    for w in voices:
        J, P, late = D[w]; k = 1 + (n + int(turn)) % 4; k2 = 1 + k % 4; S = everything(J[i], P[i]['x'], f'{W}/s-{w}', i, late); C = conditions(S, k, k2, np.random.default_rng([n, k, w == 'man'])); C['O2'] = (S.O[k2], 0); h = S.speech & (np.cumsum(S.speech) <= S.speech.sum() / 2); C |= {'c5-first': S.mix(S.O[k], S.T, h), 'c5-last': S.mix(S.T, S.O[k], h)}
        first = lambda c: c in ('T', 'O', 'O2') or c[:2] in ('c1', 'c2', 'c5') or c[1] == '~'
        C = {c: v for c, v in C.items() if first(c) == (stage == 'controls')}; o = R.setdefault(w, {}).setdefault(i, {}).setdefault(str(k), {}); names = [c for c in C if (not os.environ.get('ONLY') or any(c.startswith(q) for q in os.environ['ONLY'].split(','))) and ('near' if kind == 'near' else 'u') not in o.get(c, {})]
        if not names: continue
        X = [S.end(C[c][0]) for c in names]; V = dict(near=N(X, S.end(S.T))) if kind == 'near' else dict(u=U(X), q=Q(X))
        for a, c in enumerate(names): o.setdefault(c, {}).update(sec=round(C[c][1], 3), **{m: round(float(v[a]), 4) for m, v in V.items()})
        o['speech'] = {'sec': float(S.speech.sum() / 1000)}; made += len(names); json.dump(R, open(out + '.t', 'w')); os.replace(out + '.t', out)
    print(i, made, 'sounds %.0f s' % (time.time() - t0), flush=True)
