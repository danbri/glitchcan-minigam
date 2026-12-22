"""Level of each hiss sound, burst and aspiration against the neighbouring vowel (tools/obstruents.py, the same code for recordings and renders).
  python3 -I levels.py measure <dir> <name> <out dir>      -> <out dir>/<name>.json: {sound: [[sentence, dB], ...]}
  python3 -I levels.py table <out dir> <names,...> [--real men=bdl,rms,... --real women=...]
Sounds: s z sh zh ch jh f v th dh h (fricatives), P T K B D G (burst: release to +30 ms at most), Pa Ta Ka (aspiration). A value is the median over
the tokens; +- is the bootstrap SE over sentences."""
import importlib.util, json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
NAMES = {'S': 's', 'Z': 'z', 'SH': 'sh', 'ZH': 'zh', 'CH': 'ch', 'JH': 'jh', 'F': 'f', 'V': 'v', 'TH': 'th', 'DH': 'dh', 'HH': 'h'}
ORDER = 's z sh zh ch jh f v th dh h P T K B D G Pa Ta Ka'.split()

def measure(d):
    s = importlib.util.spec_from_file_location('ob', HERE + '/../../../tools/obstruents.py'); ob = importlib.util.module_from_spec(s); s.loader.exec_module(ob)
    o = {}
    for t in ob.measure(d):
        if 'burst' in t:
            o.setdefault(t['p'], []).append([t['id'], round(t['burst']['level'], 2)])
            if 'asp' in t: o.setdefault(t['p'] + 'a', []).append([t['id'], round(t['asp']['level'], 2)])
        else: o.setdefault(NAMES[t['p']], []).append([t['id'], round(t['level'], 2)])
    return o

def stat(rows, B=400):
    rows = [r for r in rows if r[1] == r[1]]
    ids = sorted({r[0] for r in rows}); by = {i: [v for j, v in rows if j == i] for i in ids}; rng = np.random.default_rng(0)
    b = [np.median(np.concatenate([by[ids[k]] for k in rng.integers(0, len(ids), len(ids))])) for _ in range(B)]
    return float(np.median([v for _, v in rows])), float(np.std(b)), len(rows)

if __name__ == '__main__':
    if sys.argv[1] == 'measure':
        os.makedirs(sys.argv[4], exist_ok=True); json.dump(measure(sys.argv[2]), open(f'{sys.argv[4]}/{sys.argv[3]}.json', 'w'), separators=(',', ':'))
    else:
        d = sys.argv[2]; names = sys.argv[3].split(','); D = {n: json.load(open(f'{d}/{n}.json')) for n in names}
        print('| sound | ' + ' | '.join(names) + ' |\n|---' * 1 + '|---' * len(names) + '|')
        for s in ORDER:
            print(f'| {s} | ' + ' | '.join('%.1f +- %.1f (%d)' % stat(D[n][s]) if D[n].get(s) else '-' for n in names) + ' |')
