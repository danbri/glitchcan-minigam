"""Reference data for the ceiling experiment (tools/ceiling.mjs): CMU ARCTIC sentences, their phone times and f0.
  python3 -I geckopeach/tools/ceiling-ref.py <bdl.parquet> <outdir> [--n 10] [--speaker bdl]
<bdl.parquet>: https://huggingface.co/datasets/MikhailT/cmu-arctic/resolve/main/data/bdl-00000-of-00001-0c683a89629915f1.parquet
(dataset card: licence MIT; the original CMU ARCTIC release is under a BSD-style free licence). Do not commit audio.
Picks the first N sentences (file order) whose words are all in our lexicon and that have 6 or more words; writes
<outdir>/<id>.wav (16 kHz) and <outdir>/ref.json. Phone times: PocketSphinx forced alignment (en-us model), with
each word's pronunciation set to OUR g2p phones (src/g2p.js, stress removed), so the recorded phone list is the
planner's. A pause of 100 ms or more between words becomes a phrase break (',') in the 'phrased' text; a comma with
no pause is removed. f0: YIN (de Cheveigne and Kawahara 2002), 10 ms hop, 60-300 Hz, threshold 0.15, energy gate.
Method and results: docs/geckopeach-control-model-20261215.md.
"""
import argparse, io, json, os, subprocess
import numpy as np
import pyarrow.parquet as pq
import soundfile as sf
from pocketsphinx import Decoder

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('parquet')
ap.add_argument('out')
ap.add_argument('--n', type=int, default=10)
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)

t = pq.read_table(a.parquet)
rows = t.slice(0, max(120, 2 * a.n)).to_pylist()
texts = [r['text'] for r in rows]
tf = os.path.join(a.out, 'texts.json')
json.dump(texts, open(tf, 'w'))
ph = json.loads(subprocess.run(['node', os.path.join(HERE, 'ceiling.mjs'), 'phones', tf], capture_output=True, text=True, check=True).stdout)


def yin(x, fs, hop=0.01, fmin=60, fmax=300, thr=0.15):
    w = int(0.04 * fs)
    tmin, tmax = int(fs / fmax), int(fs / fmin)
    nfr = int(len(x) / fs / hop)
    e = np.array([np.sqrt(np.mean(x[max(0, int(i * hop * fs) - w // 2):int(i * hop * fs) + w // 2] ** 2) + 1e-12) for i in range(nfr)])
    gate = e.max() * 10 ** (-35 / 20)
    out = []
    for i in range(nfr):
        c = int(i * hop * fs) - w // 2
        if c < 0 or c + w + tmax > len(x) or e[i] < gate:
            out.append([round(i * hop, 3), 0]); continue
        fr = x[c:c + w + tmax]
        d = np.array([np.sum((fr[:w] - fr[tau:tau + w]) ** 2) for tau in range(tmax + 1)])
        cm = d[1:] * np.arange(1, tmax + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)
        cm = np.concatenate([[1], cm])
        tau = next((k for k in range(tmin, tmax) if cm[k] < thr and cm[k] <= cm[k + 1]), None)
        if tau is None:
            out.append([round(i * hop, 3), 0]); continue
        a_, b_, c_ = cm[tau - 1], cm[tau], cm[tau + 1]
        den = a_ - 2 * b_ + c_
        tt = tau + (0.5 * (a_ - c_) / den if abs(den) > 1e-12 else 0)
        out.append([round(i * hop, 3), round(fs / tt, 2)])
    # Median smoothing of voiced runs (3 frames) and removal of isolated voiced frames.
    f = np.array([o[1] for o in out], float)
    g = f.copy()
    for i in range(1, len(f) - 1):
        if f[i] > 0:
            nb = [v for v in f[i - 1:i + 2] if v > 0]
            g[i] = np.median(nb) if len(nb) >= 2 else 0
    return [[out[i][0], float(round(g[i], 2))] for i in range(len(out))]


dec = Decoder(samprate=16000, lm=None, logfn='/dev/null')
dec.add_word('pz', 'SIL', True)
refs, skipped = [], 0
for r, phr in zip(rows, ph):
    words = [w for p in phr for w in p['words']]
    if len(words) < 6 or any(w['source'] != 'lexicon' for w in words):
        continue
    x, fs = sf.read(io.BytesIO(r['audio']['bytes']), dtype='float64')
    assert fs == 16000
    rid = r['file'].replace('.wav', '')
    sf.write(os.path.join(a.out, rid + '.wav'), x, fs, subtype='PCM_16')
    toks = []
    for k, w in enumerate(words):
        tok = f'w{len(refs) + skipped}n{k}x'
        pr = ' '.join('AH' if p == 'AX' else p for p in w['phones'])
        dec.add_word(tok, pr, True)
        toks.append(tok)
    raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    # Pass 1: a grammar with an optional pause token between words finds where the speaker paused.
    gname = f'g{len(refs) + skipped}'
    dec.add_jsgf_string(gname, f'#JSGF V1.0; grammar {gname}; public <s> = [pz] ' + ' [pz] '.join(toks) + ' [pz];')
    dec.activate_search(gname)
    dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
    seq = [s.word for s in (dec.seg() or []) if s.word == 'pz' or s.word in toks]
    if [w for w in seq if w != 'pz'] != toks:
        seq = toks  # grammar pass failed: align without pauses
    # Pass 2: phone alignment of that word sequence.
    dec.set_align_text(' '.join(seq))
    dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
    try:
        dec.set_alignment()
        dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
        al = dec.get_alignment()
    except RuntimeError:
        al = None
    if al is None:
        print('SKIPPED, no alignment:', rid, '|', r['text'], flush=True)
        os.remove(os.path.join(a.out, rid + '.wav'))
        skipped += 1
        continue
    phones, wspan = [], []
    k = 0
    for wseg in al:
        if wseg.name.startswith('w') and wseg.name.endswith('x'):
            if k >= len(words):
                k = -1
                break
            w = words[k]
            segs = list(wseg)
            if len(segs) != len(w['phones']):
                k = -1
                break
            for p, s in zip(w['phones'], segs):
                phones.append({'p': p, 't0': round(s.start * 0.01, 3), 't1': round((s.start + s.duration) * 0.01, 3), 'word': w['text']})
            wspan.append((wseg.start * 0.01, (wseg.start + wseg.duration) * 0.01))
            k += 1
    if k != len(words):
        print('SKIPPED, words or phones lost:', rid, '|', r['text'], flush=True)
        os.remove(os.path.join(a.out, rid + '.wav'))
        skipped += 1
        continue
    # Phrasing from the recording.
    phrased = []
    for i, w in enumerate(words):
        phrased.append(w['text'])
        if i + 1 < len(words) and wspan[i + 1][0] - wspan[i][1] >= 0.1:
            phrased[-1] += ','
    end = phr[-1]['end'] or '.'
    phrased = ' '.join(phrased) + end
    refs.append({'id': rid, 'text': r['text'], 'phrased': phrased, 'wav': rid + '.wav', 'phones': phones,
                 'pauses': [round(wspan[i + 1][0] - wspan[i][1], 3) for i in range(len(words) - 1)], 'f0': yin(x, fs)})
    v = [f for _, f in refs[-1]['f0'] if f > 0]
    print(rid, '|', r['text'], '|', phrased, '| f0 median', round(float(np.median(v)), 1), flush=True)
    if len(refs) >= a.n:
        break
json.dump(refs, open(os.path.join(a.out, 'ref.json'), 'w'))
print(len(refs), 'sentences')
