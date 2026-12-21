"""Step 3: finite differences for every knob.  python3 sens.py <shard> <of> [n sentences]   (env LOSS_WORK)
One sentence after the other, so every stop point leaves a complete map over the sentences done. Out: map-<shard>.jsonl,
one line per sentence: {i, base, d: {knob: [fp minus, fp plus]}} (values: the cache). A knob with the base samples on both
sides in the first 6 sentences of a shard is dropped when it is a render-time knob (planner knobs cost only a plan())."""
import json, os, sys, time
import knobtable, lossrun, sets
MS = os.environ.get('MS', 'w2v2-base|clean,w2v2-base|tel').split(',')
N_MOS = int(os.environ.get('N_MOS', '16'))
if __name__ == '__main__':
    k, n = int(sys.argv[1]), int(sys.argv[2])
    N = int(sys.argv[3]) if len(sys.argv) > 3 else 40
    T = knobtable.table()
    if k == 0: json.dump(T, open(os.path.join(lossrun.WORK, 'knobtable.json'), 'w'), indent=0)
    R = lossrun.Runner('s%d' % k)
    path = os.path.join(lossrun.WORK, 'map-%d.jsonl' % k)
    done = {json.loads(l)['i'] for l in open(path)} if os.path.exists(path) else set()
    t0 = time.time()
    dead, seen = {}, 0
    for q, i in enumerate(sets.MAP[:N]):
        if q % n != k or i in done: continue
        ms = MS + (['utmos22'] if q < N_MOS else [])
        text = sets.S150[i]
        bf, bv = R.eval({}, text, ms)
        d = {}
        for kn, (v, a, b, lo, hi) in T.items():
            if seen >= 6 and dead.get(kn, 0) == seen and kn.split('.')[0] in ('CONS_KNOBS', 'SOURCE_KNOBS', 'ACOUSTIC'): continue
            r = []
            for x in (a, b):
                if x is None: r.append(None); continue
                try: f, val = R.eval({kn: x}, text, ms)
                except RuntimeError as e: print('ERR', kn, x, str(e)[:200], flush=True); r.append(None); continue
                r.append(f if val != bv else bf)
            d[kn] = r
            if all(f in (None, bf) for f in r): dead[kn] = dead.get(kn, 0) + 1
        seen += 1
        with open(path, 'a') as f: f.write(json.dumps({'i': i, 'base': bf, 'd': d}) + '\n')
        print(q, i, 'new', R.new, 'live', sum(any(f not in (None, bf) for f in r) for r in d.values()), round(time.time() - t0), flush=True)
