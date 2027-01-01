"""New readers and new books for the check (LibriTTS train.clean.360, CC BY 4.0). Numbers only; the sound is measured and thrown away.
  python3 readers.py ids <work folder> <foot.json> <CHAPTERS.TXT> <table.json> ...   readers in none of the tables, chapters of books in none of them
  python3 readers.py labels <work folder>      python3 readers.py pitch <work folder> <first> <step>      python3 readers.py join <work folder>"""
import collections, io, json, os, pickle, sys, time, numpy as np
what, out = sys.argv[1:3]
def books(f):
    B = {}
    for l in open(f, encoding='utf8', errors='replace'):
        if l.startswith(';') or l.count('|') < 7: continue
        v = [x.strip() for x in l.split('|')]; B[v[0]] = (v[5], v[4], v[7].lower()) # book number (Gutenberg), LibriVox project, title
    return B
def again(f):
    for k in range(9):
        try: return f()
        except Exception as e: print('again', repr(e)[:90], flush=True); time.sleep(15 * (k + 1))
if __name__ == '__main__' and what == 'ids':
    import pyarrow.parquet as pq; from huggingface_hub import HfFileSystem
    foot, chap, *tabs = sys.argv[3:]; B = books(chap); known = set(); used = set()
    for t in tabs:
        for q in json.load(open(t))['sentences']: known.add(q['reader']); used.update(x for x in B.get(q['id'].split('_')[1], ()) if x)
    G = [x for x in json.load(open(foot)) if 'train.clean.360' in x[0]]; rng = np.random.default_rng(77); fs = HfFileSystem(); O = []; count = collections.Counter()
    for k in rng.permutation(len(G))[:int(os.environ.get('N', 150))]:
        f, g, *_ = G[k]; I = again(lambda: pq.ParquetFile(fs.open(f, block_size=2 ** 16, cache_type='readahead')).read_row_group(g, columns=['id']).column('id').to_pylist()); r = []
        for i in I:
            a, c = i.split('_')[:2]
            if a in known or c not in B or any(x in used for x in B[c] if x) or count[a] >= 45: continue
            count[a] += 1; r.append(i)
        if r: O.append((f, g, r)); print(len(O), len(r), len(count), sum(count.values()), flush=True)
        if len([1 for v in count.values() if v >= 20]) >= 90: break
    json.dump(O, open(out + '/ids.json', 'w')); print(len(O), 'blocks', sum(count.values()), 'recordings', len(count), 'readers', sum(v >= 20 for v in count.values()), 'with 20 or more')
elif __name__ == '__main__' and what == 'labels':
    import re, tarfile, urllib.request
    want = {i for o in json.load(open(out + '/ids.json')) for i in o[2]}; O = {}
    G = re.compile(r'xmin = ([\d.]+)\s+xmax = ([\d.]+)\s+text = "([^"]*)"'); I = re.compile(r'name = "(\w+)"'); outer = tarfile.open(fileobj=urllib.request.urlopen('https://codeload.github.com/kan-bayashi/LibriTTSLabel/tar.gz/refs/heads/master'), mode='r|gz')
    class Pieces(io.RawIOBase):
        now = None
        def readable(s): return True
        def readinto(s, b):
            while True:
                if s.now is None:
                    m = outer.next()
                    if m is None: return 0
                    if '/textgrid.tar.gz-' not in m.name: continue
                    s.now = outer.extractfile(m); print(m.name, len(O), flush=True)
                d = s.now.read(len(b))
                if d: b[:len(d)] = d; return len(d)
                s.now = None
    T = tarfile.open(fileobj=io.BufferedReader(Pieces(), 2 ** 20), mode='r|gz')
    for m in T:
        T.members = []; k = m.name.split('/')[-1][:-9]
        if not m.isfile() or k not in want: continue
        o = {}
        for t in T.extractfile(m).read().decode().split('item [')[2:]: o[I.search(t)[1]] = [(round(float(a), 3), round(float(b), 3), c) for a, b, c in G.findall(t)]
        O[k] = o['words'], o['phones']
        if len(O) == len(want): break
    pickle.dump(O, open(out + '/labels.pkl', 'wb')); print(len(O), 'of', len(want))
elif __name__ == '__main__' and what == 'pitch':
    import pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; from collect2 import pitch, level; fs = HfFileSystem(); L = json.load(open(out + '/ids.json')); a, step = map(int, sys.argv[3:5])
    for n in range(a, len(L), step):
        dst = f'{out}/p{n:03d}.pkl'
        if os.path.exists(dst): continue
        f, g, I = L[n]; I = set(I); Q = again(lambda: pq.ParquetFile(fs.open(f, block_size=2 ** 25)).read_row_group(g, columns=['text_normalized', 'id', 'speaker_id', 'audio'])); o = []
        for z, i in enumerate(Q.column('id').to_pylist()):
            if i not in I: continue
            q = Q.slice(z, 1).to_pylist()[0]; x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); y = pitch(x, sr)
            if y is not None: o.append(dict(id=i, reader=str(q['speaker_id']), text=q['text_normalized'], t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr))
        del Q; pickle.dump(o, open(dst, 'wb')); print(n, len(o), flush=True)
elif __name__ == '__main__' and what == 'join':
    import glob; L = pickle.load(open(out + '/labels.pkl', 'rb')); O = []
    for f in sorted(glob.glob(out + '/p*.pkl')):
        for q in pickle.load(open(f, 'rb')):
            if q['id'] in L: w, p = L[q['id']]; q['words'] = [v for v in w if v[2]]; q['phones'] = [v for v in p if v[2] not in ('', 'sil', 'sp', 'spn')]; O.append(q)
    pickle.dump(O, open(out + '/all.pkl', 'wb')); print(len(O), 'recordings', len({q['reader'] for q in O}), 'readers')
