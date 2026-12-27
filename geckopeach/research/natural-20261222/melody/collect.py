"""Measurements of pitch and phone times from LibriTTS (CC BY 4.0), many speakers. The sound is read, measured and thrown away.
  python3 collect.py <dir with textgrid/ of kan-bayashi/LibriTTSLabel> <out dir> <first file> <step>
For each file of the corpus (Hugging Face mythicinfinity/libritts, streamed): all utterances that end in "?" and have 3 to 30 words, and for each of them 1.5 other ones of the same length class
(those with a comma or a list first). Kept: words, marks, phone times (Montreal Forced Aligner labels), pitch (semitones over 100 Hz; Praat, through parselmouth) and level (dB) each 10 ms. Writes <out>/<file>.pkl."""
import sys, io, os, re, pickle, time, zlib, numpy as np, pyarrow.parquet as pq, soundfile as sf, parselmouth
from huggingface_hub import HfFileSystem
from scipy.signal import butter, sosfiltfilt
tg, out, a, step = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
R = 'datasets/mythicinfinity/libritts/data/'; ORD = 'dev.clean test.clean dev.other test.other train.clean.100'.split()
def grid(p):
    """[(name, [(t0, t1, text)])] of a TextGrid in the long form"""
    s = open(p, encoding='utf8').read(); o = {}
    for t in s.split('item [')[2:]:
        n = re.search(r'name = "(\w+)"', t)[1]; o[n] = [(float(a), float(b), c) for a, b, c in re.findall(r'xmin = ([\d.]+)\s+xmax = ([\d.]+)\s+text = "([^"]*)"', t)]
    return o
norm = lambda w: re.sub(r"[^a-z']", '', w.lower()).strip("'")
def words(text, G):
    """words of the text with their marks and the phones of the aligner; None if the two do not agree"""
    W = [(t0, t1, norm(w)) for t0, t1, w in G['words'] if w]; T = []
    for raw in re.sub(r'[-\u2014]+', ' ', text.replace('\u2019', "'")).split():
        w = norm(raw); m = re.search(r'[.,;:?!]', raw[len(raw.rstrip('.,;:?!"\')')):] if w else raw); m = m[0] if m else ''
        if w: T.append([w, m])
        elif m and T: T[-1][1] = m
    if len(T) != len(W): return None
    P = [(t0, t1, p) for t0, t1, p in G['phones'] if p and p not in ('sil', 'sp', 'spn')]; o = []
    for (w, m), (t0, t1, v) in zip(T, W):
        if w.replace("'", '') != v.replace("'", '') and v != 'unk': return None
        q = [p for p in P if p[0] > t0 - .002 and p[1] < t1 + .002]
        if not q or v in ('<unk>', 'unk', ''): return None
        o.append(dict(t=w, end=m, phones=[[re.sub(r'\d', '', p), int(p[-1]) if p[-1].isdigit() else -1, a, b] for a, b, p in q]))
    return o
def pitch(x, fs):
    s = parselmouth.Sound(x, fs); f = s.to_pitch_ac(.01, 60, very_accurate=False, octave_jump_cost=.5, voicing_threshold=.45, pitch_ceiling=500).selected_array['frequency']; v = f[f > 0]
    if len(v) < 20: return None
    q1, q3 = np.percentile(v, [25, 75]); p = s.to_pitch_ac(.01, max(50, .7 * q1), very_accurate=False, octave_jump_cost=.8, voiced_unvoiced_cost=.2, pitch_ceiling=min(700, 2.2 * q3))
    return p.xs()[0], np.where(p.selected_array['frequency'] > 0, 12 * np.log2(np.maximum(p.selected_array['frequency'], 1) / 100), np.nan).astype(np.float32)
def level(x, sr, t0, n):
    """dB each 10 ms, 30 ms Hann window, 60 to 4000 Hz"""
    x = sosfiltfilt(butter(2, [60, 4000], 'bandpass', fs=sr, output='sos'), x); w = np.hanning(int(.03 * sr)); e = np.convolve(x ** 2, w / w.sum(), 'same'); i = np.clip(((t0 + .01 * np.arange(n)) * sr).astype(int), 0, len(x) - 1); return (10 * np.log10(e[i] + 1e-9)).astype(np.float32)
fs = HfFileSystem(); F = [f for k in ORD for f in sorted(fs.glob(R + k + '/*.parquet'))]; os.makedirs(out, exist_ok=True)
for n in range(a, len(F), step):
    f = F[n]; dst = f'{out}/{os.path.basename(f)}.pkl'
    if os.path.exists(dst): continue
    t = time.time(); part = f.split('/')[-2].replace('.', '-'); o = []; bad = 0; seen = 0
    for tr in range(4):
        try:
            P = pq.ParquetFile(fs.open(f, block_size=2 ** 25)); T = P.read(columns=['text_normalized', 'id', 'speaker_id']).to_pylist(); break
        except Exception as e: print('again', repr(e)[:100], flush=True); time.sleep(5)
    j = 0
    for g in range(P.num_row_groups):
        m = P.metadata.row_group(g).num_rows; Q = T[j:j + m]; j += m; seen += m; rng = np.random.default_rng(zlib.crc32(f'{f}{g}'.encode()))
        nw = lambda q: len(q['text_normalized'].split()); ok = [i for i, q in enumerate(Q) if 3 <= nw(q) <= 30]; ends = lambda q: q['text_normalized'].rstrip('"\') ')[-1:]
        c = [i for i in ok if ends(Q[i]) == '?']; r = [i for i in ok if ends(Q[i]) in '.!']; rng.shuffle(r); r.sort(key=lambda i: Q[i]['text_normalized'].count(',') < 2); k = int(np.ceil(1.5 * len(c)))
        if not c: continue
        c = c + r[:k // 3] + r[::-1][:k - k // 3]; c = sorted(set(c))
        for tr in range(4):
            try: A = P.read_row_group(g, columns=['audio']).column(0); break
            except Exception as e: print('again', repr(e)[:100], flush=True); time.sleep(5); P = pq.ParquetFile(fs.open(f, block_size=2 ** 25))
        for i in c:
            q = Q[i]; s, ch = q['id'].split('_')[:2]; p = f'{tg}/textgrid/{part}/{s}/{ch}/{q["id"]}.TextGrid'
            if not os.path.exists(p): bad += 1; continue
            w = words(q['text_normalized'], grid(p))
            if w is None: bad += 1; continue
            x, sr = sf.read(io.BytesIO(A[i]['bytes'].as_py())); y = pitch(x, sr)
            if y is None: bad += 1; continue
            o.append(dict(spk=s, text=q['text_normalized'], words=w, t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr))
        del A
    pickle.dump(o, open(dst, 'wb')); print(os.path.basename(f), 'rows', seen, 'kept', len(o), 'questions', sum(q['words'][-1]['end'] == '?' for q in o), 'not used', bad, '%.0f s' % (time.time() - t), flush=True)
