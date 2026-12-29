"""The same labels of Kokoro (phone times, pitch, energy), but the pulse instants, voiced or not and the releases of the stops come from rules, as in own.py and as a page would have them. person.py takes these three from Kokoro's RECORDING, so numbers made with its files are too good for "from text" (README, section 9).
  from byrule import byrule;  Q = byrule(<fields of say.py>, <D of person.py>)      clips.py uses it for name=...:rule=<say.pkl>"""
from own import *
def byrule(RAW, REC):
    P = person.plans([person.ref(i, RAW[i]) for i in REC]); tab = json.load(open(H + '/../../natural-20261222/speakers/tables/all.json')); Q = {}
    for i, o in REC.items():
        d, dur = RAW[i], o['dur']; idx, flt = inputs(d, dur, SH); al = segments(d, dur); g, vo = pulses(d, dur); r = person.ref(i, d); pr = person.features(al, person.words_of(P[i], r), g, vo, P[i], dur)[2]; f = flt[:, :23]; rel = []
        for k, (q, t, _) in enumerate(al):
            if q not in STOPS: continue
            t1 = al[k + 1][1][0] if k + 1 < len(al) else t[3]; F = f[min(len(f) - 1, int((t[0] + t1) / 2 * 100))]; y = tab.get('D' if q == 'DX' else q, {}); c = key(al, k, F[15], F[17]); y = y.get(c) or y.get(c[1])
            if y and y[0] >= 6: rel.append([t[0], float(np.clip(t[0] + y[1] + y[2] * (t1 - t[0]), t[0] + .008, t1)), float(q in VOICEDST), min(y[0], 40)])
        Q[i] = {**o, 'idx': idx, 'flt': np.concatenate([f, release(rel, len(f))], 1).astype(np.float32), 'pr': pr, 'gci': g, 'vo': vo, 'al': al, 'rel': rel}
    return Q
