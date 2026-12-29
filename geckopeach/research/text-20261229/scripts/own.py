"""Texts without Kokoro: rhythm, pitch and vowel levels from our network g144, the rest from rules -> the inputs of T and of the engine.
  python3 own.py <texts.json> <out.pkl> [--rhythm file.json]      out: {D: {id: fields of person.py, no sound}, shift}; the inputs of T are in D[id]['T'] = (idx, flt)
  python3 own.py kinds <say.pkl>     the usual level of each vowel (dB against the sentence) -> ../data/kinds.json
Pulses: from the pitch only (no change from period to period by chance). Voiced or not: from the phone. Releases: the table of the four ARCTIC readers. Phone classes and words: the front end of the page."""
import json, os, pickle, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); K0 = H + '/../../natural-20261222/kokoro'; sys.path[:0] = [H, K0]
import numpy as np
from feat import *
KF = H + '/../data/kinds.json'; DUMB = set('P T K F TH S SH HH CH'.split()); SH = -.8096590042114258
LEN, UP = .957, 1.16  # g144 was moved to the register of man 3 (speech 4.3 % shorter, 1.16 semitones higher than Kokoro; measured on 80 ARCTIC texts): moved back
if __name__ == '__main__' and sys.argv[1] == 'kinds':
    R = {}
    for d in pickle.load(open(sys.argv[2], 'rb')).values():
        en = np.array(d['en'], float); te = (np.arange(len(en)) + .5) * HALF; v = [(p, 4.343 * en[(te >= a) & (te < max(b, a + .0126))].mean()) for p, a, b in zip(d['p'], d['t0'], d['t1']) if p in VOW]; m = np.mean([x for _, x in v]); [R.setdefault(p, []).append(x - m) for p, x in v]
    json.dump({p: round(float(np.mean(v)), 2) for p, v in sorted(R.items())}, open(KF, 'w')); print(open(KF).read()); sys.exit()
from kok import phrases
sys.path[:0] = [K0 + '/../r3net', K0 + '/../speakers']; from mdata import key, release, STOPS, VOICEDST; import person
def make(T, rhythm):
    P = phrases(T); KN = json.load(open(KF)); f = f'/tmp/own-{os.getpid()}'; json.dump({i: dict(phrases=p) for i, p in P.items()}, open(f + '.json', 'w')); subprocess.run(['node', K0 + '/say.mjs', f + '.json', f + '-o.json', 'g=' + rhythm], check=True); S = json.load(open(f + '-o.json'))['g']; tab = json.load(open(H + '/../../natural-20261222/speakers/tables/all.json')); O, Q = {}, {}
    for i, s in S.items():
        s['t0'], s['t1'] = [[t / LEN for t in s[k]] for k in ('t0', 't1')]; s['kn'] = [[t / LEN, v - UP] for t, v in s['kn']]
        w = [k for k, x in enumerate(x for p in P[i] for x in p['words']) for _ in x['phones']]; p = [q for r in P[i] for x in r['words'] for q, _ in x['phones']]; assert len(p) == len(s['t0']); dur = s['t1'][-1] + .12; n = int(dur / HALF) + 2; t = (np.arange(n) + .5) * HALF - LATE; kn = np.array(s['kn']); hz = 100 * 2 ** (np.interp(t, kn[:, 0], kn[:, 1]) / 12); en = np.zeros(n)
        k = np.searchsorted(s['t0'], t, 'right') - 1; on = np.array([j >= 0 and x < s['t1'][j] and p[j] not in DUMB for j, x in zip(k, t)]); lev = [(z[0], l) for z, l in zip(s['syl'], s['lev']) if l is not None]; m = np.mean([4 * l + KN[p[v]] for v, l in lev])
        for v, l in lev: en[(t >= s['t0'][v] - .02) & (t < s['t1'][v] + .02)] = (4 * l + KN[p[v]] - m) / 4.343
        O[i] = dict(p=p, w=w, t0=s['t0'], t1=s['t1'], hz=np.where(on, hz, 0).tolist(), en=en.tolist(), phrases=P[i], text=T[i], dur=dur)
    PL = person.plans([person.ref(i, d) for i, d in O.items()])
    for i, d in O.items():
        dur = d['dur']; idx, flt = inputs(d, dur, SH); al = segments(d, dur); g, vo = pulses(d, dur); r = person.ref(i, d); pr = person.features(al, person.words_of(PL[i], r), g, vo, PL[i], dur)[2]; f = flt[:, :23]; rel = []
        for k, (q, t, _) in enumerate(al):
            if q not in STOPS: continue
            t1 = al[k + 1][1][0] if k + 1 < len(al) else t[3]; F = f[min(len(f) - 1, int((t[0] + t1) / 2 * 100))]; y = tab.get('D' if q == 'DX' else q, {}); c = key(al, k, F[15], F[17]); y = y.get(c) or y.get(c[1])
            if y and y[0] >= 6: rel.append([t[0], float(np.clip(t[0] + y[1] + y[2] * (t1 - t[0]), t[0] + .008, t1)), float(q in VOICEDST), min(y[0], 40)])
        Q[i] = dict(x=np.zeros(int(dur * 16000), np.float32), dur=dur, idx=idx, flt=np.concatenate([f, release(rel, len(f))], 1).astype(np.float32), pr=pr, gci=g, vo=vo, al=al, rel=rel, speaker='mic', split='own', text=d['text'], T=(idx, flt), raw={k: d[k] for k in ('p', 't0', 't1', 'hz', 'en')})
    return Q
if __name__ == '__main__':
    A = sys.argv; Q = make(json.load(open(A[1])), A[A.index('--rhythm') + 1] if '--rhythm' in A else H + '/../../training-20261228/net/rhythm-g144-1-leg6.json'); pickle.dump(dict(D=Q, shift=SH), open(A[2], 'wb'), protocol=4); print(len(Q), 'texts, %.1f s' % sum(d['dur'] for d in Q.values()))
