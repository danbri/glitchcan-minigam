"""Label files (*.xz of label.py) -> training rows with the features of the page.   python3 prep.py <label folder> <file prefix, e.g. michael-> <work folder> [most files]
Each label file, on one core: the front end (phrases.mjs), true phone times (labels.py), vowel levels (rows.py), the features of src/prosody.js (feats.mjs), then small arrays:
<work>/<name>.<table>.npz with x (uint8 of 240ths for lengths and pauses, float16 for pitch and level), y, s (number of the text in this file; its rows are in order). held.jsonl: the held-out texts (id h...). kinds.json: the usual level of each vowel, from the first file."""
import glob, json, os, subprocess, sys, multiprocessing as mp, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); KD = os.path.abspath(H + '/../../research/natural-20261222/kokoro'); sys.path[:0] = [H, KD]
import kok, pack
from labels import label, HALF
from swap import VOW, kinds, rel
D, PRE, W = sys.argv[1:4]; BY = {'dur': np.uint8, 'pause': np.uint8, 'plen': np.uint8, 'f0': np.float16, 'level': np.float16}
class Units(kok.Kokoro):
    def __init__(self): from huggingface_hub import hf_hub_download as get; self.vocab = json.load(open(get(kok.REPO, 'tokenizer.json')))['model']['vocab']
def lev(l): ft = (np.arange(len(l['en'])) + .5) * HALF; e = np.array(l['en']); return np.array([4.343 * e[(ft >= a) & (ft < max(b, a + .0126))].mean() if p in VOW else np.nan for p, a, b in zip(l['p'], l['t0'], l['t1'])])
def read(f):
    K = Units(); h, R = pack.load(f); P = kok.phrases({r[0]: r[1] for r in R}); o = {}; drop = 0
    for i, text, d, f0, n in R:
        u = K.units(P[i])
        if len(u) != len(d): drop += 1; continue
        l = label(u, P[i], d, f0, n); v = lev(l)
        if max(np.array(l['t1']) - np.array(l['t0'])) > .8 or sum(x > 0 for x in l['hz']) < 8 or not np.isfinite(v).any(): drop += 1; continue
        o[i] = (l, v, text, P[i])
    return o, drop
def one(f):
    n = W + '/' + os.path.basename(f)[:-3]
    if os.path.exists(n + '.json'): return json.load(open(n + '.json'))
    o, drop = read(f); KN = json.load(open(W + '/kinds.json')); hold = open(n + '.held', 'w'); sec = 0; cnt = 0
    with open(n + '.jsonl', 'w') as g:
        for i, (l, v, text, p) in o.items():
            q = json.dumps(dict(id=i, text=text, phrases=p, t0=l['t0'], t1=l['t1'], pause=l['pause'], hz=l['hz'], step=HALF, en=[None if not np.isfinite(x) else round(float(x) / 4, 3) for x in rel(v, l['p'], KN)])) + '\n'
            if i[0] == 'h': hold.write(q)
            else: g.write(q); cnt += 1; sec += l['t1'][-1] - l['t0'][0]
    hold.close(); subprocess.run(['node', KD + '/feats.mjs', n + '.jsonl', n + '-f'], check=True, stdout=subprocess.DEVNULL); M = json.load(open(n + '-f.json'))
    for k, (a, b) in M['n'].items():
        X = np.fromfile(f'{n}-f.{k}', np.float32).reshape(-1, a + b + 1); x = X[:, :a]
        if BY[k] == np.uint8: assert x.min() >= 0 and x.max() <= 1.0001, k; x = np.round(x * 240)
        np.savez(f'{n}.{k}.npz', x=x.astype(BY[k]), y=X[:, a:a + b], s=X[:, -1].astype(np.int32)); os.remove(f'{n}-f.{k}')
    os.remove(n + '.jsonl'); os.remove(n + '-f.json'); r = dict(texts=cnt, left_out=drop, seconds=sec, tables=M['n']); json.dump(r, open(n + '.json', 'w')); return r
if __name__ == '__main__':
    os.makedirs(W, exist_ok=True); F = sorted(glob.glob(f'{D}/{PRE}*.xz'), key=lambda f: (f[-7:], f)); F = F[:int(sys.argv[4])] if len(sys.argv) > 4 else F
    if not F: sys.exit('no labels')
    if not os.path.exists(W + '/kinds.json'): o = {i: v for i, v in read(F[0])[0].items() if i[0] == 'c'}; json.dump(kinds([v[1] for v in o.values()], [v[0]['p'] for v in o.values()]), open(W + '/kinds.json', 'w'))
    with mp.get_context('spawn').Pool(int(os.environ.get('CORES', os.cpu_count()))) as P: R = P.map(one, F, chunksize=1)
    with open(W + '/held.jsonl', 'w') as g:
        for f in F: g.write(open(W + '/' + os.path.basename(f)[:-3] + '.held').read())
    s = dict(files=len(F), texts=sum(r['texts'] for r in R), left_out=sum(r['left_out'] for r in R), hours=round(sum(r['seconds'] for r in R) / 3600, 2), held_out=sum(1 for _ in open(W + '/held.jsonl'))); json.dump(s, open(W + '/set.json', 'w')); print(json.dumps(s), flush=True)
