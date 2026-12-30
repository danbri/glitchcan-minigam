"""Readers of LibriTTS (CC BY 4.0) -> numbers only, with the borders of align.py. The sound is read, measured and thrown away.
  python3 collect.py <part, e.g. dev.clean> <out folder> <most utterances of a reader> <shards, e.g. 0,1,2> [folder for 16 kHz wav files, only for this machine]     JOBS; SKIP = file with readers to leave out; WORDS = 5,30
<out>/<part>-<shard>.pkl: list of dict(id, reader, text, phrases, b [[t0, t1]], quiet [s] and gap [s] after each word, hz10 (pitch each 10 ms), floor (dB))."""
import io, json, os, pickle, subprocess, sys, time, zlib, numpy as np, pyarrow.parquet as pq, soundfile as sf, parselmouth, librosa; from multiprocessing import get_context; from scipy.signal import butter, sosfiltfilt
H = os.path.dirname(os.path.abspath(__file__)); SAY = H + '/../../real-rhythm-20261230/repair/say.mjs'
from align import align
def tool(U, tmp=None):
    """FRAMES = network of frames.py: the aligner finds the place, the network the border. Else only the aligner."""
    if not os.environ.get('FRAMES'): return align(U, tmp)
    from frames import Net, both; global NET; NET = globals().get('NET') or Net(os.environ['FRAMES']); return both(NET, U, tmp)
runs = lambda q: np.flatnonzero(np.diff(np.r_[False, q, False])).reshape(-1, 2)
def sound(a):
    """16 kHz, pitch, loudness each 5 ms"""
    try:
        i, raw = a; x, fs = sf.read(io.BytesIO(raw)); x = x if x.ndim == 1 else x[:, 0]; y = librosa.resample(x, orig_sr=fs, target_sr=16000, res_type='soxr_hq'); z = sosfiltfilt(butter(4, 75, 'hp', fs=16000, output='sos'), y); z /= np.sqrt((z ** 2).mean()); e = 10 * np.log10(np.convolve(sosfiltfilt(butter(4, (300, 6000), 'bp', fs=16000, output='sos'), z) ** 2, np.ones(160) / 160, 'same')[::80] + 1e-14)
        s = parselmouth.Sound(z, 16000); g = lambda lo, hi: s.to_pitch_ac(time_step=.01, pitch_floor=lo, pitch_ceiling=hi, octave_jump_cost=.6); p = g(65, 420); f = p.selected_array['frequency']; m = np.median(f[f > 0]); p = g(max(60, m * .55), min(500, m * 2.1)); f = p.selected_array['frequency']; o = np.zeros(int(len(z) / 160) + 2); n = np.round(p.xs() / .01 - .5).astype(int).clip(0, len(o) - 1); o[n] = f; return i, y.astype(np.float32), e, np.round(o, 1).astype(np.float32)
    except Exception as x: return a[0], None, repr(x), None
def pool():
    global POOL; POOL = globals().get('POOL') or get_context('spawn').Pool(int(os.environ.get('JOBS', 2))); return POOL # spawn: jax has threads
def numbers(b, words, e):
    top = np.quantile(e[max(0, int(b[0][0] / .005)):int(b[-1][1] / .005)], .95); Q = e < top - 32; k = 0; quiet = []; gap = []
    for w in words[:-1]: k += len(w); c, d = np.mean(b[k - 1]), np.mean(b[k]); r = runs(Q[int(c / .005):int(d / .005) + 1]); quiet.append(float(max((v - u for u, v in r), default=0) * .005)); gap.append(float(b[k][0] - b[k - 1][1]))
    return dict(quiet=quiet, gap=gap, floor=float(np.quantile(e, .03) - top))
def phrases(T): return json.loads(subprocess.run(['node', SAY], input=json.dumps(T), capture_output=True, text=True, check=True).stdout)
def measure(J, P, meta, tmp=None):
    """J: [(id, bytes)]; meta(id) -> dict(reader=...)"""
    S = [s for s in pool().imap(sound, J, chunksize=4)]
    U = [dict(spk=meta(i)['reader'], id=i, y=y, words=[w['phones'] for q in P[i] for w in q['words']], e=e, hz=hz) for i, y, e, hz in S if y is not None]; B = tool(U, tmp); R = []
    for u in U:
        if u['id'] in B: b = B[u['id']]; R.append(dict(id=u['id'], **meta(u['id']), phrases=P[u['id']], b=np.round(b, 4).astype(np.float32), hz10=u['hz'], **numbers(b, u['words'], u['e'])))
    return R, {u['id']: u['y'] for u in U}
if __name__ == '__main__':
    part, out, most, shards = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; keep = sys.argv[5] if len(sys.argv) > 5 else None; U = 'https://huggingface.co/datasets/mythicinfinity/libritts/resolve/main/'; N = {'dev.clean': 3, 'test.clean': 4, 'train.clean.100': 18, 'train.clean.360': 69, 'dev.other': 2, 'test.other': 3}; os.makedirs(out, exist_ok=True); tmp = out + f'/now-{os.getpid()}.parquet'; skip = set(json.load(open(os.environ['SKIP']))) if os.environ.get('SKIP') else set(); lo, hi = map(int, os.environ.get('WORDS', '5,30').split(',')); t0 = time.time(); had = {}
    for f in os.listdir(out):
        if f.endswith('.pkl'):
            for r in pickle.load(open(f'{out}/{f}', 'rb')): had[r['reader']] = had.get(r['reader'], 0) + 1
    for j in map(int, shards.split(',')):
        f = f'{out}/{part}-{j:02d}.pkl'
        if os.path.exists(f): continue
        subprocess.run(['curl', '-sfL', '--retry', '5', '--retry-delay', '20', '-o', tmp, f'{U}data/{part}/{part}-{j:05d}-of-{N[part]:05d}.parquet'], check=True); q = pq.ParquetFile(tmp); by = {}
        for g in range(q.num_row_groups):
            for k, r in enumerate(q.read_row_group(g, columns=['id', 'speaker_id', 'text_normalized']).to_pylist()):
                if r['speaker_id'] not in skip and lo <= len(r['text_normalized'].split()) <= hi and not any(c.isdigit() for c in r['text_normalized']): by.setdefault(r['speaker_id'], []).append((g, k, r))
        take = {}; T = {}; who = {}
        for s, v in by.items():
            r = np.random.default_rng(zlib.crc32(s.encode())); v.sort(key=lambda a: a[2]['id'])
            for z in r.permutation(len(v))[:max(0, most - had.get(s, 0))]: g, k, w = v[z]; take.setdefault(g, {})[k] = w['id']; T[w['id']] = w['text_normalized']; who[w['id']] = s; had[s] = had.get(s, 0) + 1
        P = phrases(T); J = []
        for g, v in take.items():
            A = q.read_row_group(g, columns=['audio']).column('audio'); J += [(i, A[k].as_py()['bytes']) for k, i in v.items() if P.get(i) and any(c['words'] for c in P[i])]
        os.remove(tmp); R, Y = measure(J, P, lambda i: dict(reader=who[i], text=T[i]), out)
        if keep:
            os.makedirs(keep, exist_ok=True); [sf.write(f'{keep}/{r["id"]}.wav', Y[r['id']], 16000, 'PCM_16') for r in R]
        pickle.dump(R, open(f, 'wb')); print(part, j, len(R), 'of', len(T), len({r['reader'] for r in R}), 'readers', f'{time.time() - t0:.0f} s', flush=True)
