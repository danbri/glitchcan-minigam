"""Other melodies in the recordings of real women (WORLD), only for the judges, never published.   python3 recorded.py <melodies of people.py> <out folder> <reader,reader>
The melodies go to the times of the recording (the .warp file) and to the middle and the spread of the reader herself; voice on and off as in the recording. own: her own pitch on the same way (Praat, WORLD); o ours; a the repair; h older network; t the teacher's answer; w the teacher's own reading; k: the next sentence of the reader (wrong melody)."""
import json, os, sys, numpy as np, soundfile as sf, pyworld as pw; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv, A = [sys.argv[0], *['/dev/null'] * 0], sys.argv
src = open(os.path.dirname(os.path.abspath(__file__)) + '/people.py').read(); a = src.index("st = lambda"); exec(src[src.index('import json'):src.index('\nM, P, T')] + '\n' + src[src.index('st = lambda h'):src.index('\ndef cep')])
J, W = json.load(open(A[1])), json.load(open(A[1] + '.warp')); K = 'own o a h t w k'.split()
for r in A[3].split(','):
    X, S, V = {}, {k: {} for k in K}, {}
    for i, d in J.items():
        x = sf.read(f'/home/user/wt-diff-dl/r3spk/real/{r}/{i}.wav')[0].astype(np.float64); f0, t = pw.harvest(x, 16000, 110, 420, 5.); f0 = pw.stonemask(x, f0, t, 16000); X[i] = (x, f0, t, pw.cheaptrick(x, f0, t, 16000), pw.d4c(x, f0, t, 16000)); V[i] = f0 > 0; y = np.array(W[f'{r} {i}']); y = y + np.arange(len(y)) * 1e-7; u = np.interp(t, y, np.arange(len(y)) * .01) - .0055; tk, sk = track(x); S['own'][i] = np.interp(t, tk, sk)
        for k in 'oahtw': h = st(d['hz'][k]); S[k][i] = np.interp(u, tt(len(h)), h)
    I = list(X); [S['k'].__setitem__(i, np.interp(np.linspace(0, 1, len(V[i])), np.linspace(0, 1, len(V[j])), S['own'][j])) for i, j in zip(I, I[1:] + I[:1])]
    m0 = np.concatenate([S['own'][i][V[i]] for i in I]).mean(); w0 = np.mean([S['own'][i][V[i]].std() for i in I])
    for k in K:
        m = np.concatenate([S[k][i][V[i]] for i in I]).mean(); w = np.mean([S[k][i][V[i]].std() for i in I]); os.makedirs(f'{A[2]}/{k}/1', exist_ok=True)
        for i in I: x, f0, t, sp, ap = X[i]; f = np.where(V[i], 100 * 2 ** ((m0 + (S[k][i] - m) * w0 / w) / 12), 0.); sf.write(f'{A[2]}/{k}/1/{r}-{i}.wav', pw.synthesize(f, sp, ap, 16000), 16000, subtype='FLOAT')
        print(r, k, 'spread before %.2f' % w, 'likeness to her own %.2f' % np.mean([np.corrcoef(S[k][i][V[i]], S['own'][i][V[i]])[0, 1] for i in I]))
    os.makedirs(A[2] + '/recording/1', exist_ok=True); [sf.write(f'{A[2]}/recording/1/{r}-{i}.wav', X[i][0], 16000, subtype='FLOAT') for i in I]
