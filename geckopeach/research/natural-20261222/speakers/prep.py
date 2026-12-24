"""Phones, first phone times and pitch of one ARCTIC speaker, the same steps as tools/ceiling-ref.py (PocketSphinx with our own phones), with a seal and a pitch range.
  python3 -I prep.py <spk.parquet> <out dir> --from a0001 --to b0450 --fmin 60 --fmax 300
Sentences after b0450 are sealed: their rows are dropped by the file name before text or sound is read. Writes ref.json, wav files and prep.json (what was dropped, why)."""
import argparse, io, json, os, subprocess, time, collections, numpy as np, pyarrow.parquet as pq, soundfile as sf
from pocketsphinx import Decoder
ap = argparse.ArgumentParser(); ap.add_argument('parquet'); ap.add_argument('out'); ap.add_argument('--from', dest='a', default='a0001'); ap.add_argument('--to', dest='b', default='b0450'); ap.add_argument('--fmin', type=float, default=60); ap.add_argument('--fmax', type=float, default=300); ap.add_argument('--n', type=int, default=0); ap.add_argument('--fresh', type=int, default=0, help='new decoder after each n sentences: faster, because its dictionary grows; its running mean of the cepstra starts again')
a = ap.parse_args(); assert a.b <= 'b0450', 'sealed'; os.makedirs(a.out, exist_ok=True); H = os.path.dirname(os.path.abspath(__file__)); key = lambda f: f.split('-')[1][:5]
def yin(x, fs=16000, hop=.01, fmin=a.fmin, fmax=a.fmax, thr=.15):
    """ceiling-ref.py yin(), the difference function by running sums and a correlation (the same values)."""
    w = int(.04 * fs); t0, t1 = int(fs / fmax), int(fs / fmin); n = int(len(x) / fs / hop); e = np.array([np.sqrt(np.mean(x[max(0, int(i * hop * fs) - w // 2):int(i * hop * fs) + w // 2] ** 2) + 1e-12) for i in range(n)]); gate = e.max() * 10 ** (-35 / 20); f = np.zeros(n)
    for i in range(n):
        c = int(i * hop * fs) - w // 2
        if c < 0 or c + w + t1 > len(x) or e[i] < gate: continue
        s = x[c:c + w + t1]; q = np.cumsum(np.r_[0, s * s]); L = np.arange(t1 + 1); d = np.maximum(0, q[w] + q[L + w] - q[L] - 2 * np.correlate(s, s[:w], 'valid')); d[0] = 0
        m = np.r_[1, d[1:] * np.arange(1, t1 + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)]; k = next((k for k in range(t0, t1) if m[k] < thr and m[k] <= m[k + 1]), None)
        if k is None: continue
        A, B, C = m[k - 1:k + 2]; z = A - 2 * B + C; f[i] = round(fs / (k + (.5 * (A - C) / z if abs(z) > 1e-12 else 0)), 2)
    g = f.copy()
    for i in range(1, n - 1):
        if f[i] > 0: nb = [v for v in f[i - 1:i + 2] if v > 0]; g[i] = np.median(nb) if len(nb) >= 2 else 0
    return [[round(i * hop, 3), float(round(g[i], 2))] for i in range(n)]
F = pq.read_table(a.parquet, columns=['file'])['file'].to_pylist(); keep = [i for i, f in enumerate(F) if a.a <= key(f) <= a.b]; assert keep == list(range(keep[0], keep[-1] + 1)); keep = keep[:a.n or None]
T = pq.read_table(a.parquet, columns=['file', 'text', 'audio'], filters=[('file', 'in', [F[i] for i in keep])]); assert T['file'].to_pylist() == [F[i] for i in keep]
tx = T['text'].to_pylist(); json.dump(tx, open(a.out + '/texts.json', 'w')); ph = json.loads(subprocess.run(['node', H + '/../../../tools/ceiling.mjs', 'phones', a.out + '/texts.json'], capture_output=True, text=True, check=True).stdout)
def new(): d = Decoder(samprate=16000, lm=None, logfn='/dev/null'); d.add_word('pz', 'SIL', True); return d
dec = new(); refs = []; drop = {}; t0 = time.time(); sec = 0; secd = collections.Counter()
for j in range(len(tx)):
    rid = T['file'][j].as_py().replace('.wav', ''); words = [w for p in ph[j] for w in p['words']]; au = T['audio'][j].as_py(); x, fs = sf.read(io.BytesIO(au['bytes']), dtype='float64'); assert fs == 16000 and x.ndim == 1; sec += len(x) / fs
    def out(why): drop[rid] = why; secd[why] += len(x) / fs
    if len(words) < 6: out('under 6 words'); continue
    if any(w['source'] != 'lexicon' for w in words): out('a word is not in our dictionary'); continue
    toks = []
    for k, w in enumerate(words): tok = f'w{j}n{k}x'; dec.add_word(tok, ' '.join('AH' if p == 'AX' else p for p in w['phones']), True); toks.append(tok)
    if a.fresh and j % a.fresh == 0: dec = new(); [dec.add_word(k, ' '.join('AH' if p == 'AX' else p for p in w['phones']), True) for k, w in zip(toks, words)]
    raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes(); g = f'g{j}'; dec.add_jsgf_string(g, f'#JSGF V1.0; grammar {g}; public <s> = [pz] ' + ' [pz] '.join(toks) + ' [pz];'); dec.activate_search(g); dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt(); seq = [s.word for s in (dec.seg() or []) if s.word == 'pz' or s.word in toks]
    if [w for w in seq if w != 'pz'] != toks: seq = toks
    dec.set_align_text(' '.join(seq)); dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
    try: dec.set_alignment(); dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt(); al = dec.get_alignment()
    except RuntimeError: al = None
    if al is None: out('no alignment'); continue
    W = [(s.start, s.duration, [(q.start, q.duration) for q in s]) for s in al if s.name.startswith('w') and s.name.endswith('x')]  # read at once: the decoder's segments die with the iterator
    if len(W) != len(words) or any(len(s[2]) != len(w['phones']) for s, w in zip(W, words)): out('alignment lost a word or a phone'); continue
    P = [dict(p=p, t0=round(s * .01, 3), t1=round((s + d) * .01, 3), word=w['text']) for ws, w in zip(W, words) for p, (s, d) in zip(w['phones'], ws[2])]; sp = [(s * .01, (s + d) * .01) for s, d, _ in W]
    pz = [round(sp[i + 1][0] - sp[i][1], 3) for i in range(len(words) - 1)]; phr = ' '.join(w['text'] + (',' if i + 1 < len(words) and sp[i + 1][0] - sp[i][1] >= .1 else '') for i, w in enumerate(words)) + (ph[j][-1]['end'] or '.')
    sf.write(f'{a.out}/{rid}.wav', x, fs, subtype='PCM_16'); refs.append(dict(id=rid, text=tx[j], phrased=phr, wav=rid + '.wav', phones=P, pauses=pz, f0=yin(x)))
    if len(refs) % 100 == 0: print(rid, len(refs), 'kept', round(time.time() - t0), 's', flush=True)
json.dump(refs, open(a.out + '/ref.json', 'w')); C = collections.Counter(drop.values()); r = dict(sentences=len(tx), minutes=round(sec / 60, 2), kept=len(refs), dropped={k: [C[k], round(secd[k] / 60, 2)] for k in C}, ids=drop, f0_median=float(np.median([f for q in refs for _, f in q['f0'] if f > 0])))
json.dump(r, open(a.out + '/prep.json', 'w'), indent=0); print({k: v for k, v in r.items() if k != 'ids'}, round(time.time() - t0), 's')
