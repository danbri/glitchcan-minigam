"""Readers of LibriTTS (CC BY 4.0) -> numbers only: words of our front end, borders of the sounds (PocketSphinx), quiet parts, pitch. The sound is read, measured and thrown away.
  python3 collect.py <part, e.g. train.clean.100> <out folder> <most utterances of a reader> [shard numbers, e.g. 3,11]    JOBS = processes; SKIP = file with readers to leave out
One file for each part of the corpus file: a list of dict(id, reader, text, phrases, b [[t0, t1]] of each sound, quiet [s] after each word, gap [s] of PocketSphinx after each word, hz10 (pitch each 10 ms, 0 = none), floor (dB))."""
import io, json, os, pickle, subprocess, sys, time, zlib, numpy as np, pyarrow.parquet as pq, soundfile as sf, parselmouth, librosa; from multiprocessing import Pool; from scipy.signal import butter, sosfiltfilt, resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../scripts'); import borders
def runs(q): return np.flatnonzero(np.diff(np.r_[False, q, False])).reshape(-1, 2)
def one(a):
    i, reader, text, P, raw = a
    try:
        x, fs = sf.read(io.BytesIO(raw)); x = x if x.ndim == 1 else x[:, 0]; x = librosa.resample(x, orig_sr=fs, target_sr=48000, res_type='soxr_hq'); W = [[p for p, _ in w['phones']] for q in P for w in q['words']]; b = borders.sphinx(x, W)
        if not b: return None
        y = resample_poly(sosfiltfilt(butter(4, 75, 'hp', fs=48000, output='sos'), x), 1, 3); y /= np.sqrt((y ** 2).mean()); e = 10 * np.log10(np.convolve(sosfiltfilt(butter(4, (300, 6000), 'bp', fs=16000, output='sos'), y) ** 2, np.ones(160) / 160, 'same')[::80] + 1e-14)
        top = np.quantile(e[max(0, int(b[0][0] / .005)):int(b[-1][1] / .005)], .95); Q = e < top - 32; k = 0; quiet = []; gap = []
        for w in W[:-1]:
            k += len(w); c, d = np.mean(b[k - 1]), np.mean(b[k]); r = runs(Q[int(c / .005):int(d / .005) + 1]); quiet.append(float(max((v - u for u, v in r), default=0) * .005)); gap.append(b[k][0] - b[k - 1][1])
        s = parselmouth.Sound(y, 16000); z = lambda lo, hi: s.to_pitch_ac(time_step=.01, pitch_floor=lo, pitch_ceiling=hi, octave_jump_cost=.6); p = z(65, 420); f = p.selected_array['frequency']; m = np.median(f[f > 0]); p = z(max(60, m * .55), min(500, m * 2.1)); f = p.selected_array['frequency']; o = np.zeros(int(len(y) / 160) + 2); n = np.round(p.xs() / .01 - .5).astype(int).clip(0, len(o) - 1); o[n] = f
        return dict(id=i, reader=reader, text=text, phrases=P, b=np.round(b, 3).astype(np.float32), quiet=quiet, gap=gap, hz10=np.round(o, 1).astype(np.float32), floor=float(np.quantile(e, .03) - top))
    except Exception as x: return None
if __name__ == '__main__':
    part, out, most = sys.argv[1], sys.argv[2], int(sys.argv[3]); U = 'https://huggingface.co/'; D = 'datasets/mythicinfinity/libritts/'; N = {'dev.clean': 3, 'test.clean': 4, 'train.clean.100': 18}; os.makedirs(out, exist_ok=True)
    L = [f'data/{part}/{part}-{k:05d}-of-{N[part]:05d}.parquet' for k in range(N[part])]; tmp = out + '/now.parquet'; n = {}; skip = set(json.load(open(os.environ['SKIP']))) if os.environ.get('SKIP') else set(); t0 = time.time(); total = 0
    for j in (map(int, sys.argv[4].split(',')) if len(sys.argv) > 4 else range(len(L))):
        f = f'{out}/{part}-{j:02d}.pkl'
        if os.path.exists(f): continue
        subprocess.run(['curl', '-sfL', '--retry', '5', '--retry-delay', '30', '-o', tmp, U + D + 'resolve/main/' + L[j]], check=True); q = pq.ParquetFile(tmp); R = []
        ids = [(g, k, r) for g in range(q.num_row_groups) for k, r in enumerate(q.read_row_group(g, columns=['id', 'speaker_id', 'text_normalized']).to_pylist())]; byr = {}
        for g, k, r in ids:
            if r['speaker_id'] not in skip and 3 <= len(r['text_normalized'].split()) <= 45 and not any(c.isdigit() for c in r['text_normalized']): byr.setdefault(r['speaker_id'], []).append((g, k, r))
        take = {}
        for s, v in byr.items(): # half of them in two runs of neighbours, the others anywhere
            m = max(0, most - n.get(s, 0)); v.sort(key=lambda a: a[2]['id']); r = np.random.default_rng(zlib.crc32(s.encode())); c = set(range(len(v)))
            if len(v) > m: a = int(r.integers(0, len(v) - m // 2)) if len(v) > m // 2 else 0; c = set(range(a, a + m // 2)); c |= set(r.permutation([z for z in range(len(v)) if z not in c])[:m - len(c)].tolist())
            n[s] = n.get(s, 0) + len(c)
            for z in c: g, k, w = v[z]; take.setdefault(g, {})[k] = w
        T = {w['id']: w['text_normalized'] for v in take.values() for w in v.values()}; P = json.loads(subprocess.run(['node', H + '/say.mjs'], input=json.dumps(T), capture_output=True, text=True, check=True).stdout)
        def items():
            for g, v in take.items():
                A = q.read_row_group(g, columns=['audio']).column('audio')
                for k, w in v.items():
                    if P.get(w['id']) and any(c['words'] for c in P[w['id']]): yield w['id'], w['speaker_id'], T[w['id']], P[w['id']], A[k].as_py()['bytes']
        with Pool(int(os.environ.get('JOBS', 2))) as p: R = [r for r in p.imap_unordered(one, items(), chunksize=4) if r]
        pickle.dump(R, open(f + '.part', 'wb')); os.replace(f + '.part', f); os.remove(tmp); total += len(R); print(f'{part} {j}: {len(R)} of {len(T)}, {len({r["reader"] for r in R})} readers; {total} in {time.time() - t0:.0f} s', flush=True)
