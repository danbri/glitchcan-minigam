"""Times of words and sounds of LibriTTS (Montreal Forced Aligner; https://github.com/kan-bayashi/LibriTTSLabel), read from the packed file as it comes; nothing big stays on the disk.
  python3 labels.py <out folder> <part,part,...>  -> <out>/<part>.pkl: { id: ([(t0, t1, word)], [(t0, t1, sound)]) }"""
import collections, io, pickle, re, sys, tarfile, urllib.request
out, parts = sys.argv[1], set(sys.argv[2].split(',')); O = collections.defaultdict(dict)
G = re.compile(r'xmin = ([\d.]+)\s+xmax = ([\d.]+)\s+text = "([^"]*)"'); I = re.compile(r'name = "(\w+)"')
outer = tarfile.open(fileobj=urllib.request.urlopen('https://codeload.github.com/kan-bayashi/LibriTTSLabel/tar.gz/refs/heads/master'), mode='r|gz')
class Pieces(io.RawIOBase): # the inner packed file is in pieces
    now = None
    def readable(s): return True
    def readinto(s, b):
        while True:
            if s.now is None:
                m = outer.next()
                if m is None: return 0
                if '/textgrid.tar.gz-' not in m.name: continue
                s.now = outer.extractfile(m); print(m.name, flush=True)
            d = s.now.read(len(b))
            if d: b[:len(d)] = d; return len(d)
            s.now = None
T = tarfile.open(fileobj=io.BufferedReader(Pieces(), 2 ** 20), mode='r|gz')
for m in T:
    q = m.name.strip('./').split('/')
    if not m.isfile() or not m.name.endswith('.TextGrid') or not parts & set(q): continue
    o = {}
    for t in T.extractfile(m).read().decode().split('item [')[2:]: o[I.search(t)[1]] = [(round(float(a), 3), round(float(b), 3), c) for a, b, c in G.findall(t)]
    O[[p for p in q if p in parts][0]][q[-1][:-9]] = o['words'], o['phones']
for k, v in O.items(): pickle.dump(v, open(f'{out}/{k}.pkl', 'wb')); print(k, len(v))
