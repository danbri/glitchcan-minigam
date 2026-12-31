"""Control with real men: other melodies in their own recordings (WORLD), only for the judges. The recordings are never published and are no goal.
  python3 men.py <melodies of melody.py for the ARCTIC texts> <folder of our sounds <id>.wav, 16 kHz> <out folder> <reader,reader>
For each reader and sentence: the times of our sound go to the recording by dynamic time warping of 13 cepstra (as check/scripts/people.py of the text side). own: his own pitch; o ours; a middle (manboth); h older Kokoro network; m am_michael's answer for our lengths; x am_fenrir's answer; k the pitch of his next sentence (wrong). Each melody gets the middle and the spread of the reader. Voice on and off as in the recording.
Prints how alike the curves are: with his own, and with the other readers."""
import json, os, sys, numpy as np, soundfile as sf, parselmouth, pyworld as pw
J, ours, out, readers = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3], sys.argv[4].split(','); st = lambda h: 12 * np.log2(np.maximum(np.asarray(h, float), 40) / 100); tt = lambda n: (np.arange(n) + .5) * .0125 - .004; K = 'own o a h m x k'.split()
def track(x):
    p = parselmouth.Sound(np.asarray(x, float), 16000).to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=300, octave_jump_cost=.6, voiced_unvoiced_cost=.2); f = p.selected_array['frequency']; t = p.xs(); on = f > 0; s = st(f[on]); t = t[on]; k = np.abs(s - np.array([np.median(s[max(0, i - 40):i + 41]) for i in range(len(s))])) < 6; return t[k], np.convolve(np.pad(s[k], 3, 'edge'), np.ones(7) / 7, 'valid')
def cep(x):
    F = np.lib.stride_tricks.sliding_window_view(np.pad(x, 200), 400)[::160] * np.hanning(400); S = np.abs(np.fft.rfft(F, 512)) ** 2; m = lambda f: 2595 * np.log10(1 + f / 700); f = np.fft.rfftfreq(512, 1 / 16000); c = np.linspace(m(80), m(7000), 28); W = np.maximum(0, 1 - np.abs(m(f)[:, None] - c[1:-1]) / (c[1] - c[0])); L = np.log(S @ W + 1e-6 * S.sum(1).max()); k = np.arange(26); C = L @ np.cos(np.pi * (k[:, None] + .5) * np.arange(1, 14) / 26); return np.c_[(C - C.mean(0)) / C.std(0), (lambda e: 2 * (e - e.mean()) / e.std())(L.mean(1))]
def warp(a, b):  # for each 10 ms of b the time in a
    A, B = cep(a), cep(b); D = ((A[:, None] - B[None]) ** 2).sum(2) ** .5; n, m = D.shape; q = np.full((n + 1, m + 1), np.inf); q[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1): q[i, j] = D[i - 1, j - 1] + min(q[i - 1, j - 1], q[i - 1, j] + .5, q[i, j - 1] + .5)
    i, j = n, m; R = [[] for _ in range(m)]
    while i and j: R[j - 1].append(i - 1); k = np.argmin([q[i - 1, j - 1], q[i - 1, j] + .5, q[i, j - 1] + .5]); i, j = i - (k != 2), j - (k != 1)
    y = np.array([np.mean(r) for r in R]) * .01; return np.maximum.accumulate(np.convolve(np.pad(y, 2, 'edge'), np.ones(5) / 5, 'valid'))
OWN, U = {}, {}
for r in readers:
    X, S, V = {}, {k: {} for k in K}, {}
    for i, d in J.items():
        x = sf.read(f'/home/user/wt-diff-dl/r3spk/real/{r}/{i}.wav')[0].astype(np.float64); y = warp(x, sf.read(f'{ours}/{i}.wav')[0]) + np.arange(10 ** 4)[:len(sf.read(f'{ours}/{i}.wav')[0]) // 160 + 1] * 1e-7; f0, t = pw.harvest(x, 16000, 60, 300, 5.); f0 = pw.stonemask(x, f0, t, 16000); X[i] = (x, f0, t); V[i] = f0 > 0; u = np.interp(t, y, np.arange(len(y)) * .01) - .0055; tk, sk = track(x); S['own'][i] = np.interp(t, tk, sk)
        for k in 'oahmx': h = st(d['hz'][k]); S[k][i] = np.interp(u, tt(len(h)), h)
        n = len(d['hz']['o']); OWN[r, i] = np.interp(np.interp(tt(n) + .0055, np.arange(len(y)) * .01, y), tk, sk)
    I = list(X); [S['k'].__setitem__(i, np.interp(np.linspace(0, 1, len(V[i])), np.linspace(0, 1, len(V[j])), S['own'][j])) for i, j in zip(I, I[1:] + I[:1])]; size = lambda D: (np.concatenate([D[i][V[i]] for i in I]).mean(), np.mean([D[i][V[i]].std() for i in I])); m0, w0 = size(S['own'])
    env = {i: (pw.cheaptrick(x, f0, t, 16000), pw.d4c(x, f0, t, 16000)) for i, (x, f0, t) in X.items()}
    for k in K:
        m, w = size(S[k]); os.makedirs(f'{out}/{k}/1', exist_ok=True)
        for i in I: f = np.where(V[i], 100 * 2 ** ((m0 + (S[k][i] - m) * w0 / w) / 12), 0.); sf.write(f'{out}/{k}/1/{r}-{i}.wav', pw.synthesize(f, *env[i], 16000), 16000, subtype='PCM_16')
    print(r, 'middle %.1f spread %.2f st | likeness to his own pitch:' % (m0, w0), *('%s %.2f' % (k, np.mean([np.corrcoef(S[k][i][V[i]], S['own'][i][V[i]])[0, 1] for i in I])) for k in K[1:]), flush=True)
print('on our time axis, mean of the readers, 20 sentences:')
C = lambda a, b, v: np.corrcoef(a[v], b[v])[0, 1]; vv = {i: np.array(d['o']['voiced'][:len(d['hz']['o'])]) > 0 for i, d in J.items()}
P = {k: np.array([np.mean([C(st(d['hz'][k]), OWN[r, i], vv[i]) for r in readers]) for i, d in J.items()]) for k in 'oahmx'}; P['readers with each other'] = np.array([np.mean([C(OWN[r, i], OWN[q, i], vv[i]) for r in readers for q in readers if r < q]) for i in J])
for k, v in P.items(): print(k, '%.3f; minus ours %+.3f (%.3f)' % (v.mean(), (v - P['o']).mean(), (v - P['o']).std(ddof=1) / len(v) ** .5))
