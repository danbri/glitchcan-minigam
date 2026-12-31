"""The longest group of words that each test text shares with other texts, and equal sentences.   python3 overlap.py <texts.json,...> <folder, json, md or label file .xz> ...      A path with `!` before it is left out."""
import json, lzma, os, re, sys
W = lambda s: re.findall(r"[a-z']+", s.lower()); T = {}
for f in sys.argv[1].split(','): T.update(json.load(open(f)))
S = {(i, k): W(s) for i, t in T.items() for k, s in enumerate(re.split(r'(?<=[.?!]) ', t))}; best = {k: (0, '', '') for k in S}; no = [os.path.realpath(a[1:]) for a in sys.argv[2:] if a[0] == '!']; seen = 0; first = {w for s in S.values() for w in s}
def look(w, name):
    global seen; seen += len(w); at = {}
    for j, v in enumerate(w):
        if v in first: at.setdefault(v, []).append(j)
    for k, s in S.items():
        for a in range(len(s)):
            for j in at.get(s[a], ()):
                n = 1
                while a + n < len(s) and j + n < len(w) and s[a + n] == w[j + n]: n += 1
                if n > best[k][0]: best[k] = (n, ' '.join(s[a:a + n]), name)
for a in sys.argv[2:]:
    if a[0] == '!': continue
    if a.endswith('.xz'):
        b = lzma.open(a).read(); h = json.loads(b[4:4 + int.from_bytes(b[:4], 'little')]); look(W(' '.join(json.dumps(h).split('"'))), os.path.basename(a)); continue
    for r, _, F in ([(os.path.dirname(a) or '.', 0, [os.path.basename(a)])] if os.path.isfile(a) else os.walk(a)):
        for f in F:
            p = f'{r}/{f}'
            if f.endswith(('.json', '.md', '.txt', '.html', '.mjs', '.js', '.py')) and not any(os.path.realpath(p).startswith(x) for x in no) and os.path.getsize(p) < 6e7: look(W(open(p, errors='ignore').read()), p[-60:])
print(seen, 'words looked at')
for n in range(12, 2, -1):
    g = [(k[0], *b[1:]) for k, b in best.items() if b[0] == n]
    if g: print(n, 'words:', len(g), 'sentences', g if n > 3 else '')
print('equal sentences:', [k[0] for k, b in best.items() if b[0] == len(S[k])])
