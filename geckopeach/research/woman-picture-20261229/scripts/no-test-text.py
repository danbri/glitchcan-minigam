"""Is a text of a test in the speech that T learned? The same text, or five words in a row.
  python3 no-test-text.py <glob of pics-*.xz>      tests: listen.json, dev.json, the 30 texts of the live record, the 30 texts of the check of ../../woman-20261229"""
import glob, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../..'; sys.path.insert(0, R + '/text-20261229/scripts'); from feat import loadpics
w = lambda t: re.findall(r"[a-z']+", t.lower()); T = {}
for f in ('text-20261229/scripts/listen.json', 'text-20261229/scripts/dev.json', 'newlive-20261229/texts.json'): T |= {f.split('/')[-1] + ' ' + i: w(' '.join(t) if isinstance(t, list) else t) for i, t in json.load(open(f'{R}/{f}')).items()}
if len(sys.argv) > 2: T |= {'more ' + i: w(' '.join(t) if isinstance(t, list) else t) for i, t in json.load(open(sys.argv[2])).items()}
five = {tuple(t[k:k + 5]): i for i, t in T.items() for k in range(len(t) - 4)}; same = {tuple(t): i for i, t in T.items()}; n = m = 0; sec = 0.; bad = []
for f in sorted(glob.glob(sys.argv[1])):
    for i, d in loadpics(f).items(): t = w(d['text']); n += 1; m += i[0] == 'h'; sec += d['dur'] * (i[0] != 'h'); bad += [(i, d['text'], five[q]) for q in [tuple(t[k:k + 5]) for k in range(len(t) - 4)] if q in five] + ([(i, d['text'], same[tuple(t)])] if tuple(t) in same else [])
print(len(T), 'test texts;', n, 'sentences, of these', m, 'kept out of the training;', round(sec / 60, 1), 'minutes to learn; in common:', bad or 'nothing')
