"""Is a test text in the speech that the networks or the numbers of the forms learned from? Equal texts, and five words in a row.
  python3 overlap.py <name>=<glob of files> ...     files: json { id: text or [text, ...] }, json lists with "text", pickles { id: { text } }, *.xz of loadpics(), *.data of ARCTIC"""
import glob, json, os, pickle, re, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../text-20261229/scripts'); from feat import loadpics
w = lambda t: tuple(re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ')).split()); G = lambda t: {w(t)[k:k + 5] for k in range(len(w(t)) - 4)}
def read(f):
    if f.endswith('.xz'): return [d['text'] for d in loadpics(f).values()]
    if f.endswith('.pkl'): return [d['text'] for d in pickle.load(open(f, 'rb')).values()]
    if f.endswith('.data'): return re.findall(r'"(.*)"', open(f, errors='ignore').read())
    J = json.load(open(f)); J = J.values() if isinstance(J, dict) else J; return [t for t in (j.get('text') if isinstance(j, dict) else j[0] if isinstance(j, list) and j else j for j in J) if isinstance(t, str) and ' ' in t]
T = {'30 of section 8': [H + '/../new-texts.json'], '64 of section 11': [H + '/../../../woman-folds-20261229/scripts/check/texts.json', H + '/../../../woman-folds-20261229/scripts/check/texts-2.json'], 'my 40': [H + '/texts.json']}
T = {k: [t for f in v for t in read(f)] for k, v in T.items()}
for a in sys.argv[1:]:
    n, g = a.split('='); X = [t for f in glob.glob(g, recursive=True) for t in read(f)]; e = {w(t) for t in X}; five = {q for t in X for q in G(t)}
    print(n, len(set(X)), 'texts |', *['%s (%d): equal %d, five in a row %s |' % (k, len(v), sum(w(t) in e for t in v), sorted({' '.join(q) for t in v for q in G(t) if q in five})) for k, v in T.items()])
for a in T:
    for b in T:
        if a < b: print(a, '/', b, 'equal', len({w(t) for t in T[a]} & {w(t) for t in T[b]}), 'five', sorted(' '.join(q) for q in {q for t in T[a] for q in G(t)} & {q for t in T[b] for q in G(t)}))
