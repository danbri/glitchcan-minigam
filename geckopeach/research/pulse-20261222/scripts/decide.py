"""The rule of ../README.md.  python3 decide.py <scores.jsonl[.gz]>    all comparisons, paired bootstrap over sentences (code of ../../hiss-20261222/scripts/decide.py)"""
import gzip, json, os, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../hiss-20261222/scripts')
sys.modules.pop('decide', None)
import importlib.util
sp = importlib.util.spec_from_file_location('hd', H + '/../../hiss-20261222/scripts/decide.py'); hd = importlib.util.module_from_spec(sp); sp.loader.exec_module(hd)
f = sys.argv[1]
if f.endswith('.gz'): t = tempfile.NamedTemporaryFile('w', suffix='.jsonl', delete=False); t.write(gzip.open(f, 'rt').read()); t.close(); f = t.name
I = json.load(open(H + '/../sentences.json')); O = {}
for v, n, P in (('woman', 240, (('P', 'live'), ('PR', 'P'), ('PU', 'P'), ('PR', 'live'), ('PU', 'live'), ('F', 'PU'), ('F', 'live'))), ('boy', 120, (('P', 'live'), ('F', 'P'), ('F', 'live'))), ('girl', 120, (('P', 'live'),))):
    t = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(I[:n], t); t.close(); T, D = hd.load(f, 0, t.name)
    for a, b in P:
        js = [j for j in hd.J + ['utmos22'] if (f'{v}-{a}', j) in D and (f'{v}-{b}', j) in D]; o = O[f'{v} {a} - {b}'] = hd.compare(T, D, f'{v}-{a}', f'{v}-{b}', js)
        print(f"\n{v}: {a} minus {b}, {len(js)} measures, {o['all'][4]} of {n} sentences" + ('' if o['all'][4] == n and len(js) == 5 else '  INCOMPLETE'))
        for k, (x, y, d, se, _) in o.items(): print(f'  {k:26s} {x:7.3f} -> {y:7.3f}  {d:+.3f} +- {se:.3f}')
json.dump(O, open(H + '/../results.json', 'w'), indent=0)
