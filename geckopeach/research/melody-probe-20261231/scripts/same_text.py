"""Sentences of LibriTTS that two readers or more have read (for the ceiling in stories). Words and times: Montreal Forced Aligner, https://github.com/kan-bayashi/LibriTTSLabel, read from the packed file as it comes.
  python3 -I same_text.py words <out.txt>              all parts: part, id, words (one line each)
  python3 -I same_text.py times <ids.txt> <out.pkl>    { id: (words with times, sounds with times) } for these ids"""
import io, pickle, re, sys, tarfile, urllib.request
G = re.compile(r'xmin = ([\d.]+)\s+xmax = ([\d.]+)\s+text = "([^"]*)"'); I = re.compile(r'name = "(\w+)"'); W = re.compile(r'text = "([^"]*)"')
outer = tarfile.open(fileobj=urllib.request.urlopen('https://codeload.github.com/kan-bayashi/LibriTTSLabel/tar.gz/refs/heads/master'), mode='r|gz'); O = {}; n = 0
class Pieces(io.RawIOBase): # the inner packed file is in pieces
    now = None
    def readable(s): return True
    def readinto(s, b):
        while True:
            if s.now is None:
                m = outer.next()
                if m is None: return 0
                if '/textgrid.tar.gz-' not in m.name: continue
                s.now = outer.extractfile(m); print(m.name, n, flush=True)
            d = s.now.read(len(b))
            if d: b[:len(d)] = d; return len(d)
            s.now = None
T = tarfile.open(fileobj=io.BufferedReader(Pieces(), 2 ** 20), mode='r|gz'); mode = sys.argv[1]
if mode == 'words': out = open(sys.argv[2], 'w')
else: need = set(open(sys.argv[2]).read().split())
for m in T:
    T.members = []
    if not m.isfile() or not m.name.endswith('.TextGrid'): continue
    q = m.name.strip('./').split('/'); i = q[-1][:-9]; n += 1
    if mode == 'words': t = T.extractfile(m).read().decode(); a = t.index('name = "words"'); b = t.index('name = "phones"'); part = [p for p in q if p.startswith(('train', 'dev', 'test'))][0]; print(part, i, ' '.join(w for w in W.findall(t[a:b] if a < b else t[a:]) if w), file=out)
    elif i in need: t = T.extractfile(m).read().decode(); v = {I.search(v)[1]: [(round(float(a), 3), round(float(b), 3), c) for a, b, c in G.findall(v)] for v in t.split('item [')[2:]}; O[i] = v['words'], v['phones']
if mode == 'times': pickle.dump(O, open(sys.argv[3], 'wb'))
print(n, len(O))
