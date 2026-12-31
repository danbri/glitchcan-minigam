"""A of ../../check.md: melodies in recordings that the record did not use (LibriTTS dev.other, CC BY 4.0, H. Zen and others, 2019; never published).
  python3 inside2.py <table prefix> <part> <page folder> <falls.json> <work folder>      -> <work>/<arm>/1/<clip>.wav, <work>/ends.json
Arms as in ../../scripts/inside.py: own4 p ask ownrise ownfall; and two with a REAL end of another reader (same sex, same number of syllables after the last strong one), put on the mean of the pitch before it: rise2 (he goes up by 2 or more), fall2 (he does not, and ends under his middle).
ARMS=name,name: only these. All plain questions, one sentence, 4 to 25 words, at most 8 of a reader."""
import collections, io, json, os, sys, time, numpy as np, soundfile as sf, pyworld as pw, pyarrow.parquet as pq; from scipy.signal import resample_poly; from huggingface_hub import HfFileSystem; from columns import load; from kinds import kind
p, part, page, falls, out = sys.argv[1:]; FALL = {int(k): np.array(v) for k, v in json.load(open(falls)).items()}; st = lambda f: 12 * np.log2(np.maximum(f, 1) / 100); os.makedirs(out, exist_ok=True)
T, J, Y, rise = load([p], page, out); F = T.first; U = collections.Counter(q['id'] for q in T.S); n = collections.Counter(); rng = np.random.default_rng(77)
def tail(a): k = len(a) - 1; return next((i for i in range(k, max(-1, k - 3), -1) if a[i]), max(0, k - 1))
def put(y, f, e): y = y.copy(); y[f:] = (y[:f].mean() if f else 0.) + e; return y
up = lambda y: float(y[-1, -1] - y[-2:].min()); high = lambda y: float(y[-1, -1] - np.median(y)); C = {}; E = []
for i, j in enumerate(J):
    q = T.S[j]
    if kind(q['words'], q['ends']) != 'plain': continue
    a = T.accent[F[j]:F[j + 1]]; f = tail(a); y = Y['full'][i]; o = T.o[F[j]:F[j + 1]]
    if f and o[-1].sum() >= 2: E.append(dict(r=q['reader'], g=T.g[j], t=len(a) - 1 - f, k='rise' if up(y) >= 2 else 'fall' if high(y) < 0 else '', e=y[f:] - y[:f].mean()))
    if U[q['id']] > 1 or not 4 <= len(q['words']) <= 25 or q['to'] - q['from'] > 12 or o[-1].sum() < 2 or not f: continue
    C[q['id']] = (i, j)
ends = {}; X = {}
for c in rng.permutation(sorted(C)):
    i, j = C[c]; q = T.S[j]; r = q['reader']
    if n[r] >= 8: continue
    a = T.accent[F[j]:F[j + 1]]; f = tail(a); own = Y['full'][i]; A = dict(own4=own, p=Y['p'][i], ask=Y['ask'][i], ownrise=Y['ownrise'][i], ownfall=put(own, f, FALL[len(own) - 1 - f])); L = {k: [e for e in E if e['k'] == k and e['r'] != r and e['g'] == T.g[j] and e['t'] == len(own) - 1 - f] for k in ('rise', 'fall')}
    if min(map(len, L.values())) < 3: continue
    n[r] += 1
    for k in L: A[k + '2'] = put(own, f, L[k][rng.integers(len(L[k]))]['e'])
    X[c] = (A, i, j); ends['yn-' + c] = dict(sex=T.g[j], reader=r, up={k: round(up(y), 2) for k, y in A.items()}, high={k: round(high(y), 2) for k, y in A.items()})
json.dump(ends, open(out + '/ends.json', 'w')); print(len(X), 'clips', len(n), 'readers', collections.Counter(v['sex'] for v in ends.values()), 'reader goes up in', sum(v['up']['own4'] >= 2 for v in ends.values()), flush=True)
fs = HfFileSystem()
def again(work):
    for k in range(12):
        try: return work()
        except Exception as e: print('again', repr(e)[:80], flush=True); time.sleep(20)
def make(c, x, sr):
    A, i, j = X[c]; g_ = T.g[j]; x = x.astype(np.float64); f0, t = pw.harvest(x, sr, *((60, 350) if g_ == 'M' else (90, 600)), 5.); f0 = pw.stonemask(x, f0, t, sr); on = f0 > 0; env = pw.cheaptrick(x, f0, t, sr), pw.d4c(x, f0, t, sr); m, w = T.who[T.S[j]['reader']]; k = w / T.width[g_]
    R = np.array(T.S[j]['times']); g = (R[:, :1] + (R[:, 1:] - R[:, :1]) * (np.array([.04, .35, .65, .96]) - .04) / .92).reshape(-1); g = np.maximum.accumulate(g + np.arange(len(g)) * 1e-6)
    for a, y in A.items():
        if os.environ.get('ARMS') and a not in os.environ['ARMS'].split(','): continue
        s = m + k * np.interp(t, g, y.reshape(-1)); z = np.r_[pw.synthesize(np.where(on, 100 * 2 ** (np.clip(s, m - 16, m + 18) / 12), 0.), *env, sr, 5.), np.zeros(int(.4 * sr))]; os.makedirs(f'{out}/{a}/1', exist_ok=True); sf.write(f'{out}/{a}/1/yn-{c}.wav', np.clip(resample_poly(z, 2, 3), -1, 1), 16000, subtype='PCM_16')
left = set(X)
for f in sorted(again(lambda: fs.glob(f'datasets/mythicinfinity/libritts/data/{part}/*.parquet'))):
    op = lambda: pq.ParquetFile(fs.open(f, block_size=2 ** 25)); P = again(op); a = 0; ids = again(lambda: P.read(columns=['id']).column(0).to_pylist())
    for g in range(P.num_row_groups):
        m = P.metadata.row_group(g).num_rows; k = [z for z in range(m) if ids[a + z] in left]; a += m
        if not k: continue
        W = again(lambda: op().read_row_group(g, columns=['audio'])).column('audio')
        for z in k: x, sr = sf.read(io.BytesIO(W[z].as_py()['bytes'])); assert sr == 24000; make(ids[a - m + z], x, sr); left.discard(ids[a - m + z])
        del W
    print(os.path.basename(f), 'still', len(left), flush=True)
