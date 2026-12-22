"""Total planned duration of a set per knob setting, in seconds and re the first one.  python3 durs.py <spec.json> <set> <names> [voice]"""
import json, sys
import lossrun, sets
sp = json.load(open(sys.argv[1])); v = sys.argv[4] if len(sys.argv) > 4 else 'man'; R = lossrun.Runner('dur', v); b = None
for n in sys.argv[3].split(','):
    d = sum(R.ask(cmd='plan', knobs=sp[n], text=s, seed=7)['dur'] for s in sets.SETS[sys.argv[2]]); b = b or d
    print('%-8s %.1f s, x%.3f' % (n, d, d / b))
