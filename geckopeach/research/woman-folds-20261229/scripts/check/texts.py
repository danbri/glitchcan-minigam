"""Is a test text in the speech of the training, in ARCTIC or in an older test? Equal texts, and five words in a row.
  python3 texts.py <pics-*.xz glob, picture network> <pickle of the mouth's speech> <glob of all labels *.xz or -> """
import glob, json, os, pickle, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../..'; sys.path.insert(0, R + '/text-20261229/scripts'); from feat import loadpics
w = lambda t: tuple(re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ')).split()); G = lambda t: {w(t)[k:k + 5] for k in range(len(w(t)) - 4)}
A = {'picture': {}, 'mouth': {}, 'arctic': {}, 'older tests': {}}
for f in glob.glob(sys.argv[1]): A['picture'] |= {i: d['text'] for i, d in loadpics(f).items()}
A['mouth'] = {i: d['text'] for i, d in pickle.load(open(sys.argv[2], 'rb')).items()}
for f in glob.glob('/home/user/wt-diff-dl/r3spk/*/ref/ref.json'): A['arctic'] |= {r['wav']: r['text'] for r in json.load(open(f)) if 'text' in r}
MINE = {'30 of section 8': H + '/../new-texts.json', 'my 40': H + '/texts.json'}
for f in glob.glob(R + '/**/*text*.json', recursive=True) + glob.glob(R + '/**/dev.json', recursive=True) + glob.glob(R + '/**/listen.json', recursive=True):
    if os.path.abspath(f) in map(os.path.abspath, MINE.values()): continue
    try: J = json.load(open(f))
    except Exception: continue
    if isinstance(J, dict):
        for i, t in J.items():
            t = t[0] if isinstance(t, list) and t else t
            if isinstance(t, str) and ' ' in t: A['older tests'][f[len(R):] + i] = t
print({k: len(v) for k, v in A.items()})
for m, f in MINE.items():
    T = json.load(open(f))
    for k, v in A.items():
        g = {q: t for t in v.values() for q in G(t)}; e = {w(t) for t in v.values()}
        print(m, 'in', k, '| equal', [i for i, t in T.items() if w(t) in e], '| five in a row', sorted({(i, ' '.join(q)) for i, t in T.items() for q in G(t) if q in g}))
