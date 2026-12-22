"""Four-judge confirm of the combined setting (docs/geckopeach-way-forward-20261221.md) on Harvard lists 46-55.
  python3 run-h46.py <release3 scripts dir> run <shard> <measures: b, j, u> <name,name>   | table [base]
Uses run.py and table.py of research/release3-20261221/scripts; sentences.json and spec.json are next to this file."""
import json, os, runpy, sys
H = os.path.dirname(os.path.abspath(__file__)); R = sys.argv[1]; sys.path.insert(0, R); os.chdir(R)
import sets
sets.SETS['h46'] = [x['text'] for x in json.load(open(os.path.join(H, 'sentences.json')))]
if sys.argv[2] == 'run':
    sp = json.load(open(os.path.join(H, 'spec.json'))); f = os.path.join(os.environ['R3_WORK'], 'spec-%s.json' % sys.argv[3])
    json.dump({k: sp[k] for k in sys.argv[5].split(',')}, open(f, 'w'))
    sys.argv = ['run.py', sys.argv[3], 'h46', '7', sys.argv[4], f, 'man']; runpy.run_path('run.py', run_name='__main__')
else:
    b = sys.argv[3] if len(sys.argv) > 3 else 'base'
    sys.argv = ['table.py', 'h46', b, 'all', 'man']; runpy.run_path('table.py', run_name='__main__')
