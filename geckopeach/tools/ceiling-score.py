"""Score the ceiling experiment (tools/ceiling.mjs): Whisper WER and log-mel distance to the recording.
  python3 -I geckopeach/tools/ceiling-score.py <dir> [--conds A,B,C] [--model base.en]
<dir>: from tools/ceiling-ref.py, with <dir>/<cond>/<id>.wav from `ceiling.mjs render`. The recordings
themselves are scored as condition 'rec'. WER: the Judge and wer() of tools/tune.py (faster-whisper, int8, greedy).
Log-mel: 40 bands 60-7600 Hz, 25 ms Hann, 10 ms hop, dB, floor 60 dB below the loudest frame, per-band mean over
frames within 50 dB of the loudest removed (speaker and channel). 'lm_dtw' = mean RMS band difference along a DTW
path (any timing); 'lm_direct' = frame by frame on the recording's clock (only fair for B and C, which have the
recorded timing). Prints one JSON line per condition, then the transcripts; writes <dir>/scores.json.
Method and results: docs/geckopeach-control-model-20261215.md.
"""
import argparse, importlib.util, json, os, sys
import numpy as np
import soundfile as sf

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location('tune', os.path.join(HERE, 'tune.py'))
tune = importlib.util.module_from_spec(_s)
_s.loader.exec_module(tune)


def logmel(x, fs, n_mel=40, fmin=60, fmax=7600, hop=0.01, win=0.025):
    w = int(round(win * fs)); nfft = 1 << (w - 1).bit_length()
    han = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(w) / (w - 1))
    nfr = int(len(x) / fs / hop)
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    inv = lambda m: 700 * (10 ** (m / 2595) - 1)
    pts = inv(np.linspace(mel(fmin), mel(fmax), n_mel + 2))
    f = np.arange(nfft // 2 + 1) * fs / nfft
    bank = np.zeros((n_mel, len(f)))
    for m in range(n_mel):
        up = (f - pts[m]) / (pts[m + 1] - pts[m]); dn = (pts[m + 2] - f) / (pts[m + 2] - pts[m + 1])
        bank[m] = np.clip(np.minimum(up, dn), 0, None) * ((f > pts[m]) & (f < pts[m + 2]))
    xp = np.concatenate([np.zeros(w), x, np.zeros(w)])
    fr = np.stack([xp[int(round(i * hop * fs)) - w // 2 + w: int(round(i * hop * fs)) - w // 2 + 2 * w] * han for i in range(nfr)])
    pw = np.abs(np.fft.rfft(fr, nfft)) ** 2
    L = 10 * np.log10(pw @ bank.T + 1e-10)
    lvl = L.max(1); top = lvl.max()
    L = np.maximum(L, top - 60)
    return L - L[lvl > top - 50].mean(0)


def frame_d(a, b):
    return np.sqrt(((a[:, None, :] - b[None, :, :]) ** 2).mean(2))


def dtw(a, b):
    D = frame_d(a, b); n, m = D.shape
    C = np.full((n + 1, m + 1), np.inf); C[0, 0] = 0
    L = np.zeros((n + 1, m + 1))
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            k = np.argmin([C[i - 1, j - 1], C[i - 1, j], C[i, j - 1]])
            pi, pj = [(i - 1, j - 1), (i - 1, j), (i, j - 1)][k]
            C[i, j] = C[pi, pj] + D[i - 1, j - 1]; L[i, j] = L[pi, pj] + 1
    return C[n, m] / L[n, m]


ap = argparse.ArgumentParser()
ap.add_argument('dir')
ap.add_argument('--conds', default='A,B,C')
ap.add_argument('--model', default='base.en')
a = ap.parse_args()
refs = json.load(open(os.path.join(a.dir, 'ref.json')))
judge = tune.Judge(a.model)
res = {}
for cond in ['rec'] + a.conds.split(','):
    rows = []
    for r in refs:
        rx, rfs = sf.read(os.path.join(a.dir, r['wav']))
        R = logmel(rx, rfs)
        path = os.path.join(a.dir, r['wav']) if cond == 'rec' else os.path.join(a.dir, cond, r['id'] + '.wav')
        y, fs = sf.read(path)
        Y = logmel(y, fs)
        hyp = judge.text(tune.load16k(path))
        row = {'id': r['id'], 'text': r['text'], 'hyp': hyp, 'wer': tune.wer(r['text'], hyp)}
        if cond != 'rec':
            row['lm_dtw'] = float(dtw(Y, R))
            n = min(len(Y), len(R))
            row['lm_direct'] = float(frame_d(Y[:n], R[:n]).diagonal().mean())
        rows.append(row)
    res[cond] = rows
    out = {'cond': cond, 'wer': round(float(np.mean([x['wer'] for x in rows])), 4)}
    for k in ('lm_dtw', 'lm_direct'):
        if k in rows[0]:
            out[k] = round(float(np.mean([x[k] for x in rows])), 3)
    print(json.dumps(out), flush=True)
json.dump(res, open(os.path.join(a.dir, 'scores.json'), 'w'), indent=1)
for cond, rows in res.items():
    for x in rows:
        print(f"{cond:4s} {x['wer']:.2f}  {x['text']} -> {x['hyp']}")
