"""Regular and irregular part of the voice, ours against the recording, for each of the four speakers at the recorded times (V, n = 20): ../r3net/voicing.py with the data of ../speakers.
  python3 breath.py <out dir> <name=net.pkl> ...     renders with ../speakers/mrender.py, then prints for each speaker and network"""
import sys, os, pickle, subprocess, runpy
HERE = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; N = dict(a.split('=') for a in sys.argv[2:]); sys.path[:0] = [HERE + '/../speakers', HERE + '/../r3net']; SPK = ['bdl', 'rms', 'slt', 'clb']
for n, p in N.items():
    for s in SPK: os.path.exists(f'{out}/{n}-{s}') or subprocess.run([sys.executable, HERE + '/../speakers/mrender.py', p, f'{out}/{n}-{s}', 'V', s], check=True, stdout=subprocess.DEVNULL)
from mdata import mdata
D, _, va, _ = mdata(SPK); D = {i: D[i] for s in SPK for i in va[s]}; pickle.load = lambda f: D; _o = open; __builtins__.open = lambda p, *a, **k: _o(os.devnull if str(p).endswith('r3net/data-r.pkl') else p, *a, **k); sys.argv = ['voicing.py'] + [f'{out}/{n}-{s}' for s in SPK for n in N]; runpy.run_path(HERE + '/../r3net/voicing.py', run_name='__main__')
