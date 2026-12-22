"""Are the baked voices of a checkout equal to the judged renders?  python3 samebytes.py <repo of the baked voices> [n sentences]
Renders the confirm sentences with the worker of this checkout (knobs of confirm-<voice>.json) and with the worker of the other checkout
(no knobs), and compares the 48 kHz samples. The man is compared without knobs in both."""
import json, os, subprocess, sys
import numpy as np
import common as c
def worker(root): return subprocess.Popen(['node', os.path.join(root, 'geckopeach/research/loss-20261221/scripts/worker.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
def ask(p, **j): p.stdin.write(json.dumps(j) + '\n'); p.stdin.flush(); r = json.loads(p.stdout.readline()); assert 'error' not in r, r; return r
A, B = worker(os.path.abspath(os.path.join(c.RS, '..', '..'))), worker(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 8; f = '/dev/shm/sb-%d' % os.getpid()
for v in ('man', 'woman', 'boy', 'girl'):
    kn = {} if v == 'man' else json.load(open(os.path.join(c.D, 'confirm-%s.json' % v))); name = os.environ.get('NAME_' + v, 'new'); same = 0
    for i in range(n):
        s = 7 + i % 2; t = c.SETS['confirm'][i * 70 // n]
        ask(A, cmd='render', voice=v, knobs=kn.get(name, {}), text=t, seed=s, out=f + 'a'); ask(B, cmd='render', voice=v, knobs={}, text=t, seed=s, out=f + 'b')
        same += open(f + 'a', 'rb').read() == open(f + 'b', 'rb').read()
    print(v, '' if v == 'man' else name, 'equal, sample for sample: %d of %d' % (same, n), flush=True)
