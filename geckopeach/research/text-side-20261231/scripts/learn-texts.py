"""Texts to learn from: the sentences of the label files of af_heart (branch ml/geckospeach-labels), without a text that shares five words in a row with a text of a test.   python3 learn-texts.py <out.json> <number> <label file.xz> ...  (TEXTS = folders to search for json files with texts of tests)"""
import glob, json, lzma, os, re, sys
out, n, *F = sys.argv[1:]; H = os.path.dirname(os.path.abspath(__file__)); W = lambda s: re.findall(r"[a-z']+", s.lower()); five = lambda s: {tuple(W(s)[i:i + 5]) for i in range(max(1, len(W(s)) - 4))}
bad = set()
def see(o):
    if isinstance(o, str) and 3 < len(o.split()) < 60: bad.update(five(o))
    elif isinstance(o, dict): [see(v) for v in o.values()]
    elif isinstance(o, list): [see(v) for v in o]
for f in [q for d in (H + '/../data', H + '/../../learned-correction-20261230/data', *filter(None, os.environ.get('TEXTS', '').split(','))) for q in glob.glob(d + '/**/*.json', recursive=True) if 'texts-learn' not in q] + [q for q in glob.glob(H + '/../../*/data/*.json') if os.path.getsize(q) < 2e5]:
    try: see(json.load(open(f)))
    except Exception: pass
O = {}; left = 0
for f in F:
    b = lzma.open(f).read(); h = json.loads(b[4:4 + int.from_bytes(b[:4], 'little')])
    for i, t in zip(h['id'], h['text']):
        if i[0] == 'h' or not 4 <= len(t.split()) <= 22: continue
        if five(t) & bad: left += 1; continue
        O[i] = t
O = dict(list(O.items())[:int(n)]); json.dump(O, open(out, 'w'), indent=0, ensure_ascii=False); print(len(O), 'texts; left out because of a test text:', left)
