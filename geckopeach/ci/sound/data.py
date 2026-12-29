"""The training data on a runner: the kit of the repository (kit.py) + the public recordings -> the folders that the research programs read (/home/user/wt-diff-dl).
  python3 data.py [--dl <folder of the parquet files>]     CMU ARCTIC, copy MikhailT/cmu-arctic on Hugging Face at a fixed revision; HuBERT base (facebook/hubert-base-ls960). Each file is checked by its sha256.
Rows of sentences after b0148 and all rows that are not in the kit are dropped by their file name before text or sound is read. T20 is not made here."""
import hashlib, io, json, lzma, os, pickle, subprocess, sys, time
import numpy as np, pyarrow.parquet as pq, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../research/natural-20261222'; sys.path[:0] = [R + '/ctrl', R + '/diff/scripts']
from cdata import features, words_of
W = '/home/user/wt-diff-dl/'; S = W + 'r3spk/'; DL = sys.argv[sys.argv.index('--dl') + 1] if '--dl' in sys.argv else os.path.expanduser('~/.cache/geckospeach-sound'); HF = 'https://huggingface.co/'
A = HF + 'datasets/MikhailT/cmu-arctic/resolve/b88ad416e092c4dfdffc6071f4b8e2d057a160f9/data/'
F = dict(bdl=('bdl-00000-of-00001-0c683a89629915f1.parquet', '1b2a86eaed50ea338325ad718e3f2e8e91acf32105aa2eeef08a3c2aa60723c6'), rms=('rms-00000-of-00001-0f0762376a6ef8cc.parquet', '3fe0351a4c038f54306b34f0037f5a778dd047604c8fc403dfc7139fafa00e5b'), slt=('slt-00000-of-00001-3dd3ad8fa62951ad.parquet', '9f76b0da2b34679c65b4d55014377a9f6a04f8f9a73dc8af9134f9481a4d6ad7'), clb=('clb-00000-of-00001-8f46506de584c7ae.parquet', '4cc4b4342d49d542b1c4c4f2684bb02aab1eb9c8a654c186639ef7b692c508bf'))
def get(url, path, sha):
    ok = lambda: os.path.exists(path) and hashlib.sha256(open(path, 'rb').read()).hexdigest().startswith(sha)
    if not ok(): subprocess.run(['curl', '-sSfL', '--retry', '8', '--retry-all-errors', '--retry-delay', '10', '-o', path + '.t', url], check=True); os.replace(path + '.t', path)
    assert ok(), 'wrong sha256: ' + path; return path
def speaker(s):
    z = lzma.decompress(open(f'{H}/kit/{s}.xz', 'rb').read()); n = int.from_bytes(z[:4], 'little'); h = json.loads(z[4:4 + n]); a = 4 + n; m = sum(h['instants']); G = np.frombuffer(z, '<f8', m, a); V = np.frombuffer(z, 'i1', m, a + 8 * m).astype(np.int64); Q = np.cumsum(np.frombuffer(z, '<i4', sum(h['frames']) * h['cols'], a + 9 * m).reshape(h['cols'], -1).T, 0) / 1e4; ids = h['ids']; assert max(i[4:] for i in ids) <= 'b0148' and set(h['split']) == {'train', 'V'}
    p = get(A + F[s][0], f'{DL}/{s}.parquet', F[s][1]); want = {i.split('-')[1] for i in ids}; names = pq.read_table(p, columns=['file'])['file'].to_pylist(); key = lambda f: f.replace('.wav', ''); keep = [f for f in names if key(f) in set(ids)]; assert len(keep) == len(ids), (len(keep), len(ids))
    T = pq.read_table(p, columns=['file', 'audio'], filters=[('file', 'in', keep)]); X = {key(f): b['bytes'] for f, b in zip(T['file'].to_pylist(), T['audio'].to_pylist())}; D, P, g0, f0 = {}, {}, 0, 0; gs = np.cumsum([0] + h['instants']); fs_ = np.cumsum([0] + h['frames'])
    for k, i in enumerate(ids):
        x, fs = sf.read(io.BytesIO(X[i]), dtype='float64'); assert fs == 16000 and len(x) == h['samples'][k], i; b = io.BytesIO(); sf.write(b, x, fs, subtype='PCM_16', format='WAV'); b.seek(0); x, _ = sf.read(b); x = x * h['polarity']; dur = len(x) / 16000  # as speakers/prep.py and make.py
        e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); x = x * .08 / np.sqrt(np.mean(x[e > e.max() * .05] ** 2)); g, v = G[gs[k]:gs[k + 1]].copy(), V[gs[k]:gs[k + 1]].copy(); q = Q[fs_[k]:fs_[k + 1]]; P[i] = dict(x=q[:, :11], src=q[:, 11:], w=h['w'][k]); idx, flt, pr = features(h['al'][k], words_of(P[i], dict(phones=[0] * sum(len(u['phones']) for u in h['w'][k]), id=i)), g, v, P[i], dur)
        D[i] = dict(x=x.astype(np.float32), dur=dur, idx=idx, flt=flt, pr=pr, gci=g, vo=v, al=h['al'][k], speaker=s, split=h['split'][k])
    os.makedirs(S + s, exist_ok=True); pickle.dump(D, open(S + f'data/{s}.pkl', 'wb')); json.dump({i: dict(x=np.round(p['x'], 4).tolist(), src=np.round(p['src'], 4).tolist(), w=p['w']) for i, p in P.items()}, open(S + f'{s}/plan-man.json', 'w')); print(s, len(D), 'sentences, %.1f min' % (sum(d['dur'] for d in D.values()) / 60), flush=True); return dict(zip(ids, h['rel']))
if __name__ == '__main__':
    t = time.time(); [os.makedirs(p, exist_ok=True) for p in (DL, S + 'data', S + 'consts', W + 'signal/hubert')]; rel = {}
    for s in F: rel |= speaker(s)
    pickle.dump(rel, open(S + 'rel.pkl', 'wb')); [json.dump(c, open(S + f'consts/{k}.json', 'w')) for k, c in json.load(open(H + '/kit/tubes.json')).items()]
    for a, b in (('spk-shift.json', S), ('stats.npz', W + 'signal/')): open(b + a, 'wb').write(open(f'{H}/kit/{a}', 'rb').read())
    open(W + 't20.txt', 'w').write(' '.join(open(H + '/kit/t20-ids.txt').read().split())); b = W + 'signal/hubert/pytorch_model.bin'; q = get(HF + 'facebook/hubert-base-ls960/resolve/dba3bb02fda4248b6e082697eee756de8fe8aa8a/pytorch_model.bin', DL + '/hubert.bin', '062249fffb353eab67547a2fbc129f7c31a2f459faf641b19e8fb007cc5c48ad')
    if not os.path.exists(b): os.symlink(q, b)
    print('data ready, %.0f s' % (time.time() - t))
