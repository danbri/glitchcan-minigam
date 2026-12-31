"""From ../../reader-melody-20261231/scripts/pick.py, with SEED for other clips.
Chooses the texts of the fair test, by a rule on the text and by lot, and brings these recordings (they stay in the work folder, never published).
  python3 pick.py <table prefix> <part, e.g. test.clean> <out folder> <statements,yes-or-no,question words,lists,paragraphs, e.g. 40,16,10,10,12>      -> <out>/clips.json { name: { reader, ids, kind } } and <id>.wav (24 kHz)
Readers with 40 sentences or more; not more than 6 clips of a reader. Statements 8 to 22 words; lists: two commas or more with three words or less between them; paragraphs: 3 to 6 sentences that follow each other, 10 to 22 s together."""
import collections, io, json, os, sys, time, numpy as np
from tables import Table; from measures import kind
def main(prefix, part, out, counts):
    T = Table(prefix); rng = np.random.default_rng(int(os.environ.get('SEED', 31))); n = collections.Counter(T.reader); U = collections.OrderedDict(); [U.setdefault((q['reader'], q['id']), []).append(q) for q in T.S]; good = {k for k, v in n.items() if v >= 40 and k in T.who}; print('readers', len(good), collections.Counter(T.sex[k] for k in good)); C = {k: [] for k in ('st', 'yn', 'wh', 'li')}
    for (r, i), S in U.items():
        if r not in good or len(S) != 1: continue
        q = S[0]; w = len(q['words']); k = kind(q); m = [z for z, e in enumerate(q['ends'][:-1]) if e]; gap = [b - a for a, b in zip([-1] + m, m + [w - 1])]
        if k in ('yn', 'say') and 4 <= w <= 20: C['yn'].append((r, [i]))
        elif k == 'wh' and 4 <= w <= 20: C['wh'].append((r, [i]))
        elif k == '.' and len(m) >= 2 and sum(g <= 3 for g in gap[1:]) >= 2 and w <= 26: C['li'].append((r, [i]))
        elif k == '.' and 8 <= w <= 22: C['st'].append((r, [i]))
    P = collections.defaultdict(dict); [P[r, i.rsplit('_', 1)[0]].__setitem__(int(i.rsplit('_', 1)[1]), i) for r, i in U if r in good]; C['pa'] = []
    for (r, p), v in P.items():
        L = [v[z] for z in sorted(v)]; s = sum(len(U[r, i]) for i in L); d = sum(U[r, i][-1]['to'] - U[r, i][0]['from'] for i in L)
        if 3 <= s <= 6 and 10 <= d <= 22 and len(L) >= 2 and max(v) - min(v) == len(L) - 1: C['pa'].append((r, L))
    used = collections.Counter(); O = {}
    for k, c in zip(('yn', 'wh', 'li', 'pa', 'st'), (counts[1], counts[2], counts[3], counts[4], counts[0])):
        z = 0
        for limit in (1, 2, 3, 6): # each reader once, then twice ...
            for a in rng.permutation(len(C[k])):
                r, L = C[k][a]; g = T.sex[r]
                if z >= c or used[r] >= 6 or sum(v['reader'] == r and v['kind'] == k for v in O.values()) >= limit or any(L == v['ids'] for v in O.values()) or sum(v['kind'] == k and T.sex[v['reader']] == g for v in O.values()) >= (c + 1) // 2: continue
                O[f'{k}{z + 1:02d}'] = dict(reader=r, ids=L, kind=k, sex=g, text=' '.join(' '.join(w + e for w, e in zip(q['words'], q['ends'])) for i in L for q in U[r, i])); used[r] += 1; z += 1
    print({k: len(v) for k, v in C.items()}, 'chosen', collections.Counter((v['kind'], v['sex']) for v in O.values()), len(used), 'readers'); os.makedirs(out, exist_ok=True); json.dump(O, open(out + '/clips.json', 'w'), indent=0); return {i for v in O.values() for i in v['ids']}
if __name__ == '__main__':
    need = main(sys.argv[1], sys.argv[2], sys.argv[3], list(map(int, sys.argv[4].split(',')))); need = {i for i in need if not os.path.exists(f'{sys.argv[3]}/{i}.wav')}
    import pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; fs = HfFileSystem()
    for f in sorted(fs.glob(f'datasets/mythicinfinity/libritts/data/{sys.argv[2]}/*.parquet')):
        if not need: break
        P = pq.ParquetFile(fs.open(f, block_size=2 ** 22)); ids = P.read(columns=['id']).column(0).to_pylist(); a = 0
        for g in range(P.num_row_groups):
            m = P.metadata.row_group(g).num_rows; k = [z for z in range(m) if ids[a + z] in need]; a += m
            if not k: continue
            A = P.read_row_group(g, columns=['audio']).column('audio')
            for z in k: x, sr = sf.read(io.BytesIO(A[z].as_py()['bytes'])); sf.write(f'{sys.argv[3]}/{ids[a - m + z]}.wav', x, sr, subtype='PCM_16'); need.discard(ids[a - m + z])
        print(os.path.basename(f), 'still', len(need), flush=True)
