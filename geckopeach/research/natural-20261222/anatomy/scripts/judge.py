"""judge.py <out.json> <judge|utmos22> <dir>...: clean speech, one judge, 2 threads. Errors in words of each clip of ref.json / list.json."""
import json, os, sys, soundfile as sf
GP = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../../..'); sys.path[:0] = [GP, os.path.dirname(GP)]
from harness import judges, mos
from harness.text import normalise, edits
out, name, dirs = sys.argv[1], sys.argv[2], sys.argv[3:]; M = (mos if name == 'utmos22' else judges).get(name, threads=2); O = json.load(open(out)) if os.path.exists(out) else {}
for d in dirs:
    r = []
    for s in json.load(open(d + '/list.json')):
        x = sf.read(f"{d}/{s['id']}.wav", dtype='float32')[0]
        if name == 'utmos22': r.append([s['id'], float(M.score(x))])
        else: h = M.transcribe(x); r.append([s['id'], edits(normalise(s['text']), normalise(h)), len(normalise(s['text'])), h])
    O[name + '|' + os.path.basename(d)] = r; json.dump(O, open(out, 'w')); print(name, d, sum(a[1] for a in r) / (len(r) if name == 'utmos22' else sum(a[2] for a in r)), flush=True)
