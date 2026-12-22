"""Step 4: test settings on sentences.  python3 line.py <shard> <of> <settings.json> <set: line|test|...> <measures>
settings.json: {name: {knob: value}} ({} = the present voice). Every value goes to the cache; line-report.py reads it.
python3 line.py make <dir.json> <out.json> <NAME:scale,...>  makes settings from the directions of step.py: value = now +
scale x u x step, at most 1.5 steps each way and inside the range.   python3 line.py crest <settings.json>: crest factor of
the check.mjs text (limit 19 dB)."""
import json, os, sys, time
import numpy as np
import lossrun, sets, rdesign
CHECK = 'The quick brown fox jumps over the lazy dog. She sells sea shells, then he hides fifty big cats. Measure the azure hinge, judge the young thing! Why? Oil, ahoy, rhythm, vision.'
SETS = {'line': [sets.S150[i] for i in sets.LINE], 'val': [sets.S150[i] for i in sets.VAL]}
TP = os.path.join(sets.GP, 'research/loss-20261221/test-sentences.json')
if os.path.exists(TP): SETS['test'] = [s['text'] for s in json.load(open(TP))]

def value(t, u, cap=1.5):
    v, a, b, lo, hi = t; u = float(np.clip(u, -cap, cap))
    st = (b - v) if u > 0 and b is not None else (v - a) if u < 0 and a is not None else 0.0
    return float(np.clip(v + u * st, lo, hi))

if __name__ == '__main__':
    if sys.argv[1] == 'make':
        T = rdesign.knobs(); D = json.load(open(sys.argv[2])); o = {}
        for x in sys.argv[4].split(','):
            n, s = x.split(':')
            kv = {k: value(T[k], float(s) * u) for k, u in D[n].items()}
            o[n + s] = {k: round(v, 6) for k, v in kv.items() if abs(v - T[k][0]) > 1e-9}
        json.dump(o, open(sys.argv[3], 'w'), indent=0); print({k: len(v) for k, v in o.items()}); sys.exit()
    if sys.argv[1] == 'crest':
        R = lossrun.Runner('crest')
        for n, kn in {'now': {}, **json.load(open(sys.argv[2]))}.items():
            r = R.ask(cmd='render', knobs=kn, text=CHECK, seed=7, out=R.tmp); os.unlink(R.tmp); print('%-10s crest %.1f dB finite %s' % (n, r['crest'], r['finite']))
        sys.exit()
    k, n = int(sys.argv[1]), int(sys.argv[2]); ST = json.load(open(sys.argv[3])); S = SETS[sys.argv[4]]; ms = sys.argv[5].split(',')
    R = lossrun.Runner('l%s' % (sys.argv[6] if len(sys.argv) > 6 else k)); t0 = time.time()
    for q, t in enumerate(S):
        if q % n != k: continue
        for nm, kn in ST.items(): R.eval(kn, t, ms)
        if q // n % 5 == 0: print(q, round(time.time() - t0), flush=True)
