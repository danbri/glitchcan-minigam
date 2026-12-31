"""Readers of LibriTTS (CC BY 4.0, H. Zen and others 2019) -> numbers only: words, times of the sounds (labels.py), pitch and level each 10 ms. The sound is read, measured and thrown away.
  python3 collect.py <folder of labels.py> <out folder> <part, e.g. train.clean.100> <first file> <step>      -> <out>/<part>-<file>.pkl
Why again: the numbers of real-rhythm-20261230 were deleted, had only a part of the sentences of a reader, and so few whole paragraphs."""
import io, os, pickle, sys, time, numpy as np, pyarrow.parquet as pq, soundfile as sf, parselmouth
from huggingface_hub import HfFileSystem
from scipy.signal import butter, sosfiltfilt
lab, out, part, a, step = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
def pitch(x, fs):
    """semitones over 100 Hz, nan = no voice; the second run looks only near the middle pitch of the first"""
    s = parselmouth.Sound(x, fs); f = s.to_pitch_ac(.01, 60, very_accurate=False, octave_jump_cost=.5, voicing_threshold=.45, pitch_ceiling=500).selected_array['frequency']; v = f[f > 0]
    if len(v) < 20: return None
    q1, q3 = np.percentile(v, [25, 75]); p = s.to_pitch_ac(.01, max(50, .7 * q1), very_accurate=False, octave_jump_cost=.8, voiced_unvoiced_cost=.2, pitch_ceiling=min(700, 2.2 * q3)); f = p.selected_array['frequency']
    return p.xs()[0], np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 100), np.nan).astype(np.float16)
def level(x, sr, t0, n):
    """dB each 10 ms, 30 ms Hann window, 60 to 4000 Hz"""
    x = sosfiltfilt(butter(2, [60, 4000], 'bandpass', fs=sr, output='sos'), x); w = np.hanning(int(.03 * sr)); e = np.convolve(x ** 2, w / w.sum(), 'same'); i = np.clip(((t0 + .01 * np.arange(n)) * sr).astype(int), 0, len(x) - 1); return np.maximum(-120, 10 * np.log10(e[i] + 1e-12)).round().astype(np.int8)
if __name__ == '__main__':
    fs = HfFileSystem(); F = sorted(fs.glob(f'datasets/mythicinfinity/libritts/data/{part}/*.parquet')); L = pickle.load(open(f'{lab}/{part.replace(".", "-")}.pkl', 'rb')); os.makedirs(out, exist_ok=True)
    for n in range(a, len(F), step):
        dst = f'{out}/{part}-{n:02d}.pkl'
        if os.path.exists(dst): continue
        t = time.time(); o = []; seen = none = 0; P = pq.ParquetFile(fs.open(F[n], block_size=2 ** 25))
        for g in range(P.num_row_groups):
            for k in range(5):
                try: Q = P.read_row_group(g, columns=['text_normalized', 'id', 'speaker_id', 'audio']).to_pylist(); break
                except Exception as e: print('again', repr(e)[:100], flush=True); time.sleep(5 * (k + 1)); P = pq.ParquetFile(fs.open(F[n], block_size=2 ** 25))
            for q in Q:
                seen += 1
                if q['id'] not in L: none += 1; continue
                x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); y = pitch(x, sr)
                if y is None: none += 1; continue
                w, p = L[q['id']]; o.append(dict(id=q['id'], reader=q['speaker_id'], text=q['text_normalized'], words=[v for v in w if v[2]], phones=[v for v in p if v[2] not in ('', 'sil', 'sp', 'spn')], t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr))
            del Q
        pickle.dump(o, open(dst + '.part', 'wb')); os.replace(dst + '.part', dst); print(part, n, 'seen', seen, 'kept', len(o), 'left out', none, '%.0f s' % (time.time() - t), flush=True)
