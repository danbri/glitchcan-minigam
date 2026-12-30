"""Speech -> what the learned source needs, only numbers: the source without the envelope ("white"), 8 kHz; the pulses; what the network sees at each pulse. Record: ../learned.md
  python3 data.py readers <out folder> <shards, e.g. 0,1,2> [row groups of a shard] [sentences of a reader]      LibriTTS train.clean.100, read over the net, no sound is kept
  python3 data.py say <out folder> <file of say.py> <name>                                                       Kokoro
Output: a list of dict(who, id, s (white source, 8 kHz, float16), on (is s a voiced source here?, uint8), t (time of the closing, s), line, run, c (one row of SEEN for each pulse))"""
import io, os, pickle, sys, time; os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../scripts', H + '/../../natural-20261222/plansound', H + '/../../natural-20261222/diff/scripts', H + '/../../men-clear-20261230/scripts', H + '/../../../ci/sound']
import numpy as np, json, soundfile as sf, librosa, source as S, lack as L, real as R; from scipy.signal import resample_poly
Z = json.load(open(H + '/../../../ci/sound/hear.json')); BANDS = ((0, 6), (6, 12), (12, 19), (19, 27), (27, 34)) # of the 40 bands of the picture
import hear
SEEN = ['loud', 'rise', 'fall', *('band%d' % k for k in range(5)), 'pitch', 'since', 'left']
def picture(x): return hear.raw(x, len(x) // 160)
def seen(pic, t, T, start, stop):
    """pic: 40 bands, dB, each 10 ms, loud voice = 0 (see loud()); t: closings; T: periods; start, stop: s of the voice round each pulse -> rows of SEEN"""
    at = lambda q: np.stack([np.interp(q, np.arange(len(pic)) * .01, b) for b in pic.T], 1); p = at(t); e = lambda q: 10 * np.log10((10 ** (q[:, :34] / 10)).mean(1) + 1e-9); a, b, c = e(p), e(at(t - .03)), e(at(t + .03)); z = np.stack([p[:, i:j].mean(1) for i, j in BANDS], 1)
    return np.c_[np.clip(a, -40, 10) / 10, np.clip(a - b, -12, 12) / 6, np.clip(c - a, -12, 12) / 6, np.clip(z - a[:, None], -40, 12) / 10, np.log2(1 / T / 150), np.minimum(t - start, .15) / .05, np.minimum(stop - t, .15) / .05].astype(np.float32)
def loud(pic): e = 10 * np.log10((10 ** (pic[:, :34] / 10)).mean(1) + 1e-9); return pic - np.percentile(e, 95)
def one(a):
    who, i, x, fs, sg = a
    try:
        x = x if x.ndim == 1 else x[:, 0]; x = librosa.resample(x.astype(float), orig_sr=fs, target_sr=16000, res_type='soxr_hq') if fs != 16000 else x.astype(float); x = x / np.sqrt((x ** 2).mean()) * .05; e = np.convolve(x ** 2, np.ones(320) / 320, 'same')[::160]; quiet = 10 * np.log10(np.percentile(e, 5) / np.percentile(e, 95)); y = S.sosfiltfilt(L.lp, x); g, v, sg = R.pulses(y, sg); p = S.cut(y, g, v)
        if len(p['k']) < 40: return None
        n = len(y); o = np.zeros(n + 2 * S.NF); c = np.round(p['at'] * S.FS).astype(int); Y = np.roll(np.fft.irfft(p['R'] * np.exp(-1j * S.W * (p['at'] * S.FS - c)[:, None])), S.NF // 2, axis=1)
        for j in range(len(Y)): o[c[j] - S.NF // 2 + S.NF:c[j] + S.NF // 2 + S.NF] += Y[j]
        s = resample_poly(o[S.NF:S.NF + n], 1, 2); on = p['w0'][::2] > .999; r = p['run']; st, en = np.zeros(len(r)), np.zeros(len(r)); d = np.flatnonzero(np.diff(np.r_[False, v, False])).reshape(-1, 2)
        for a_, b_ in d: m = (g[p['k']] >= g[a_]) & (g[p['k']] <= g[b_ - 1]); st[m], en[m] = g[a_], g[b_ - 1]
        return dict(who=who, id=i, quiet=float(quiet), sg=float(sg), s=s.astype(np.float32), on=on.astype(np.uint8), t=p['at'].astype(np.float64), line=p['line'].astype(np.float64), run=r.astype(np.int16), c=seen(loud(picture(x)), p['at'], p['T'], st, en), num={k: w for k, w in R.rows(y, p).items() if k != 'beat'})
    except Exception as z: print('left out', i, repr(z)[:90]); return None
def readers(out, shards, groups, most):
    from fetch import Web; from huggingface_hub import hf_hub_url; import pyarrow.parquet as pq; from multiprocessing import Pool; have = {}
    for j in shards:
        f = f'{out}/r{j:02d}.pkl'
        if os.path.exists(f): continue
        t0 = time.time(); h = pq.ParquetFile(Web(hf_hub_url('mythicinfinity/libritts', f'data/train.clean.100/train.clean.100-{j:05d}-of-00018.parquet', repo_type='dataset'))); A = []; n = h.num_row_groups
        for g in np.linspace(0, n - 1, groups).round().astype(int):
            q = h.read_row_group(int(g), columns=['audio', 'speaker_id', 'id', 'text_normalized']).to_pylist(); by = {}
            for r in q:
                if 25 < len(r['text_normalized']) < 170: by.setdefault(r['speaker_id'], []).append(r)
            for w, v in by.items():
                for r in v[::max(1, len(v) // most)][:most]:
                    if have.get(w, 0) < most: have[w] = have.get(w, 0) + 1; A.append((w, r['id'], *sf.read(io.BytesIO(r['audio']['bytes'])), None))
        with Pool(int(os.environ.get('JOBS', 1))) as p:
            by = {}; [by.setdefault(a[0], []).append(a) for a in A]; O = []
            for w, v in by.items(): # one polarity for one reader
                q = [r for r in p.map(one, v[:3]) if r]; sg = np.sign(sum(r['sg'] for r in q) + .1); O += [r for r in p.map(one, [(*a[:4], sg) for a in v], chunksize=2) if r]
        pickle.dump(O, open(f + '.t', 'wb'), protocol=4); os.replace(f + '.t', f); print(j, len(A), 'sentences', len(by), 'readers, pulses', sum(len(r['t']) for r in O), '%.0f s' % (time.time() - t0), flush=True)
if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    if sys.argv[1] == 'readers': readers(sys.argv[2], [int(v) for v in sys.argv[3].split(',')], int(sys.argv[4]) if len(sys.argv) > 4 else 4, int(sys.argv[5]) if len(sys.argv) > 5 else 10)
    else:
        D = pickle.load(open(sys.argv[3], 'rb')); n = sys.argv[4]; O = [one((n, i, d['x'].astype(float), 16000, None)) for i, d in list(D.items())]; sg = np.sign(sum(r['sg'] for r in O if r) + .1); O = [r if r['sg'] == sg else one((n, i, d['x'].astype(float), 16000, sg)) for r, (i, d) in zip(O, D.items()) if r]; pickle.dump([r for r in O if r], open(f'{sys.argv[2]}/{n}.pkl', 'wb'), protocol=4); print(n, len(O))
