"""New readers for this check: one block of 100 recordings from many files of LibriTTS train.clean.360 and train.other.500 (CC BY 4.0). Numbers only; the sound is measured and thrown away.
  python3 readers.py ids <out folder>       which recordings
  python3 readers.py labels <out folder>    times of the sounds (as labels.py of reader-melody-20261231, only these recordings)
  python3 readers.py pitch <out folder> <first> <step>"""
import io, json, os, pickle, sys, numpy as np
what, out = sys.argv[1:3]
D = 'datasets/mythicinfinity/libritts/data/'
def files():
    from huggingface_hub import HfFileSystem; return HfFileSystem()
if what == 'ids':
    import pyarrow.parquet as pq; fs = files(); O = []; rng = np.random.default_rng(912); os.makedirs(out, exist_ok=True)
    for part, n in (('train.clean.360', 24), ('train.other.500', 40)):
        F = sorted(fs.glob(D + part + '/*.parquet'))
        for i in np.linspace(0, len(F) - 1, n).astype(int):
            P = pq.ParquetFile(fs.open(F[i], block_size=2 ** 20)); g = int(rng.integers(P.num_row_groups)); t = P.read_row_group(g, columns=['id', 'speaker_id', 'text_normalized']).to_pylist(); O.append(dict(file=F[i], group=g, rows=t)); print(F[i][-14:], g, len(t), len({v['speaker_id'] for v in t}), flush=True)
    json.dump(O, open(out + '/ids.json', 'w')); print(len({v['speaker_id'] for o in O for v in o['rows']}), 'readers')
elif what == 'labels':
    import collections, re, tarfile, urllib.request
    want = {v['id'] for o in json.load(open(out + '/ids.json')) for v in o['rows']}; O = {}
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
        k = m.name.split('/')[-1][:-9]
        if not m.isfile() or k not in want: continue
        o = {}
        for t in T.extractfile(m).read().decode().split('item [')[2:]: o[I.search(t)[1]] = [(round(float(a), 3), round(float(b), 3), c) for a, b, c in G.findall(t)]
        O[k] = o['words'], o['phones']
        if len(O) == len(want): break
    pickle.dump(O, open(out + '/labels.pkl', 'wb')); print(len(O), 'of', len(want))
elif what == 'pitch':
    import pyarrow.parquet as pq, soundfile as sf, time; from collect2 import pitch, level; from sound import tail; fs = files(); B = json.load(open(out + '/ids.json')); a, step = map(int, sys.argv[3:5])
    for n in range(a, len(B), step):
        dst = f'{out}/p{n:02d}.pkl'
        if os.path.exists(dst): continue
        for k in range(6):
            try: Q = pq.ParquetFile(fs.open(B[n]['file'], block_size=2 ** 25)).read_row_group(B[n]['group'], columns=['text_normalized', 'id', 'speaker_id', 'audio']).to_pylist(); break
            except Exception as e: print('again', repr(e)[:90], flush=True); time.sleep(5 * k + 5)
        o = []
        for q in Q:
            x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); y = pitch(x, sr)
            if y is not None: o.append(dict(id=q['id'], reader=q['speaker_id'], text=q['text_normalized'], t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr, tail=tail(x, sr)))
        pickle.dump(o, open(dst, 'wb')); print(n, len(o), flush=True)
