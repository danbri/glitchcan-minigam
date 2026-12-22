"""Does a recorded run equal master? Render a few clips of master (seed 7), compare UTMOS22 with the recorded values and the
Parakeet text with the recorded text.  python3 verifybase.py"""
import json, os, sys, subprocess, tempfile
import numpy as np, soundfile as sf
import sets
sys.path.insert(0, sets.GP)
from harness import mos, judges, augment
G = sets.GP; R = {'DF': 'weaka-20261221/runs/%s/DF', 'MB': 'weaka-20261221/runs/%s/MB', 'X': 'avoiced-20261221/runs/%s/X'}
u = mos.get('utmos22', threads=1); pk = judges.get('parakeet-tdt', threads=1)
ALL = (('fresh', range(3, 150, 21)), ('arctic', [2, 21, 38, 55, 74, 93]))
if os.environ.get('I'): ALL = [(s.split(':')[0], [int(i) for i in s.split(':')[1].split(',')]) for s in os.environ['I'].split()]
for st, I in ALL:
    for v in os.environ.get('V', 'man,woman,boy,girl').split(','):
        d = tempfile.mkdtemp(dir=os.environ.get('TMPDIR')); T = sets.SETS[st]
        its = [{'text': T[i], 'voice': v, 'out': f'{d}/{v}-{i:02d}.wav'} for i in I]
        subprocess.run(['node', G + '/tools/render-batch.mjs'], input=json.dumps({'knobs': {}, 'items': its}) + '\n', text=True, capture_output=True)
        subprocess.run(['python3', '-I', G + '/research/prosody2-20261216/scripts/tof.py', d])
        x = [sf.read(f'{d}/{v}-{i:02d}.flac', dtype='float32')[0] for i in I]; m = [u.score(a) for a in x]; h = [pk.transcribe(a) for a in x]
        for n, p in R.items():
            p = os.path.join(G, 'research', p % st)
            if not os.path.exists(p + '/mos.json'): continue
            M = json.load(open(p + '/mos.json')); H = json.load(open(p + '/hyp-parakeet-tdt.json'))
            if v not in M or v not in H: continue
            print(st, v, n, 'max |UTMOS22 difference| %.4f' % max(abs(a - M[v][i]) for a, i in zip(m, I)), 'same text %d/%d' % (sum(a == H[v]['clean'][i] for a, i in zip(h, I)), len(I)), flush=True)
        subprocess.run(['rm', '-rf', d])
