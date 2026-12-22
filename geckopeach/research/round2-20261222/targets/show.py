"""python3 -I show.py <targets.json> <regular expression> [out]   one line for each number: men, mean, SD, VCTK range, engine, tracker error, distances. out: only those outside the men."""
import json, re, sys
T = json.load(open(sys.argv[1])); f = lambda v: '-' if v is None else f'{v:.4g}'
for k, r in T['numbers'].items():
    if not re.search(sys.argv[2], k) or (len(sys.argv) > 3 and not r['to_nearest']): continue
    v = [x for x in r['vctk'].values() if x is not None]; q = r['fit']
    print(f"{k:24} men {' '.join(f(r['men'][s]) for s in r['men'])} | {f(r['mean'])} sd {f(r['sd'])} | vctk {f(min(v)) if v else '-'}..{f(max(v)) if v else '-'} | eng {f(r['engine'])}+-{f(r['se'])} 135 {f(r['engine135'])} V {f(r['engineV'])} | trk {f(r['tracker_error'])} | near {f(r['to_nearest'])} near8 {f(r['to_nearest8'])} d {f(r['d'])} | fit {f(q['lo'])}..{f(q['hi'])} e {f(q['engine'])}+-{f(q['se'])}")
