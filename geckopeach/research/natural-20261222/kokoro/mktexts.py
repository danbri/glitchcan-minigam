"""Texts for the labels: sentences of Common Voice (server/data/en/sentence-collector.txt, CC0 1.0), 3 to 28 words, each word in CMUdict, no digit, no sentence of a test set.
  python3 mktexts.py <sentence-collector.txt> <out.json> [n]       {id: {text, phrases}}, order by chance (seed 20261224); every 20th is held out (id starts with h)"""
import json, os, random, re, sys
from kok import phrases
H = os.path.dirname(os.path.abspath(__file__)); key = lambda s: re.sub('[^a-z]+', ' ', s.lower()).strip(); no = set()
for s in ('bdl', 'rms'): no |= {key(r['text']) for r in json.load(open(f'/home/user/wt-diff-dl/r3spk/{s}/ref/ref.json'))}
no |= {key(t) for t in json.load(open(H + '/sentences.json')).values()} | {key(t) for t in json.load(open(H + '/texts50.json')).values()}
for d, _, F in os.walk(H + '/../..'):  # texts of all earlier listening and test files of this project
    for f in F:
        if f.startswith(('texts', 'pick')) and f.endswith('.json'): no |= {key(m) for m in re.findall(r'"((?:[^"\\]|\\.){12,300})"', open(d + '/' + f, errors='ignore').read())}
o = []; seen = set()
for t in open(sys.argv[1]):
    t = re.sub(r'\s+', ' ', re.sub('[“”"‘]', '', t.replace('’', "'"))).strip(); k = key(t); n = len(k.split())
    if not 3 <= n <= 28 or not re.fullmatch(r"[A-Za-z][A-Za-z',;: -]*[.?!]", t) or k in no or k in seen or re.search(r"(^|\s)'|'(\s|[.,?!]|$)", t): continue
    seen.add(k); o.append(t)
random.Random(20261224).shuffle(o); o = o[:int(sys.argv[3]) if len(sys.argv) > 3 else None]; P = phrases({str(i): t for i, t in enumerate(o)}); out = {}
for i, t in enumerate(o):
    w = [w for p in P[str(i)] for w in p['words']]
    if not w or any(x.get('rules') for x in w): continue
    n = len(out); out[('h' if n % 20 == 0 else 'c') + f'{n:05d}'] = dict(text=t, phrases=P[str(i)])
json.dump(out, open(sys.argv[2], 'w')); print(len(seen), 'fit by form,', len(out), 'with all words in the dictionary; with "?":', sum(v['text'].endswith('?') for v in out.values()), '; words, mean %.1f' % (sum(len(v['text'].split()) for v in out.values()) / len(out)))
