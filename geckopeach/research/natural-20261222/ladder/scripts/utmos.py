"""UTMOS22 of the steps: python3 utmos.py <work> <out.jsonl> step ...   (16 kHz signals in <work>/st/<step>)"""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../../../..', H + '/../../../..']
import soundfile as sf
from harness import mos
W, out, *st = sys.argv[1:]; M = mos.get('utmos22', threads=1); done = {(r['c'], r['i']) for r in map(json.loads, open(out))} if os.path.exists(out) else set(); f = open(out, 'a')
for i in sorted(x[:-4] for x in os.listdir(W + '/st/rec')):
    for c in st:
        if (c, i) in done: continue
        x, _ = sf.read(f'{W}/st/{c}/{i}.wav', dtype='float32'); f.write(json.dumps({'c': c, 'i': i, 'v': round(float(M.score(x)), 4)}) + '\n'); f.flush()
print('DONE')
