"""Wrong words in clear sound (Whisper small.en).   python3 words.py <texts.json> <out.json> <name>=<folder> ..."""
import glob, json, os, re, sys, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
T = json.load(open(sys.argv[1])); m = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('NT', 1))); J = {}
n = lambda s: re.sub(r"[^a-z' ]", ' ', s.lower().replace('neighbor', 'neighbour').replace('gray', 'grey').replace('mom', 'mum')).split()
def wrong(a, b):
    d = np.arange(len(b) + 1)
    for i, x in enumerate(a):
        e = [i + 1]
        for j, y in enumerate(b): e.append(min(d[j] + (x != y), d[j + 1] + 1, e[j] + 1))
        d = e
    return int(d[-1])
for a in sys.argv[3:]:
    k, d = a.split('='); o = {}
    for f in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(f)[:-4]; h = ' '.join(s.text.strip() for s in m.transcribe(sf.read(f)[0].astype('f4'))[0]); o[i] = [wrong(n(T[i]), n(h)), h]
    J[k] = o; print(k, 'wrong words', sum(v[0] for v in o.values()), 'of', sum(len(n(T[i])) for i in o), '| ends with a question mark in', sum(v[1].rstrip().endswith('?') for v in o.values()), 'of', len(o), '|', [(i, v[1]) for i, v in o.items() if v[0]], flush=True)
json.dump(J, open(sys.argv[2], 'w'), indent=0)
