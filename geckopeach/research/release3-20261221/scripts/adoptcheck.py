"""Do the renders of voices.js (no knobs) equal the renders that the judges heard?  python3 adoptcheck.py <voice>:<name> ...  (12 clips a set, seed 7)"""
import os, subprocess, sys, json, tempfile, hashlib
import soundfile as sf
import sets
S = os.environ.get('S', '/tmp/claude-0/s/771556418488/scratchpad/release3/conf')
h = lambda p: hashlib.sha1(sf.read(p, dtype='int16')[0].tobytes()).hexdigest()
for a in sys.argv[1:]:
    v, n = a.split(':')
    for st in ('fresh', 'arctic'):
        T = sets.SETS[st]; I = list(range(0, len(T), len(T) // 12))[:12]; d = tempfile.mkdtemp(dir=S)
        its = [{'text': T[i], 'voice': v, 'seed': 7, 'out': f'{d}/{v}-{i:02d}.wav'} for i in I]
        subprocess.run(['node', sets.GP + '/tools/render-batch.mjs'], input=json.dumps({'knobs': {}, 'items': its}) + '\n', text=True, check=True, stdout=subprocess.DEVNULL)
        subprocess.run(['python3', '-I', sets.GP + '/research/prosody2-20261216/scripts/tof.py', d], check=True)
        print(v, st, n, 'SAME %d of %d' % (sum(h(f'{d}/{v}-{i:02d}.flac') == h(f'{S}/{st}/{n}-s7/{v}-{i:02d}.flac') for i in I), len(I)), flush=True)
        subprocess.run(['rm', '-rf', d])
