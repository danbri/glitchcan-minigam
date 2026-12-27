"""How far does the network follow the level input?  python3 response.py   (V, recorded times and pitch; reclev.py + play.mjs -> rv/L1-*)"""
import json, numpy as np, soundfile as sf, data as DT, direct as D, levdata as LD
S = LD.S; m = json.load(open(S + '/levmean.json')); lev = lambda d, i, t: (lambda x: np.array([DT.colour(x, a, b)[0] for a, b in t]))(D.prep(*sf.read(f'{S}/rv/{d}/{i}.wav'))); X, Y, N, H, R = [], [], [], [], []
for i in [i for i in LD.M if LD.M[i]['split'] == 'V']:
    k, x = LD.levels(i, m); t = LD.M[i]['t'][k]; n, y, h = (lev('L1-' + z, i, t) for z in ('none', 'true', 'half')); l = LD.M[i]['lev'][k]; c = lambda v: v - v.mean(); X.append(c(4 * x)); Y.append(c(y - n)); H.append(c(h - n)); N.append(c(n)); R.append(c(l))
X, Y, N, H, R = map(np.concatenate, (X, Y, N, H, R)); f = lambda a, b: (a @ b / (a @ a), np.corrcoef(a, b)[0, 1])
print('n %d vowels; dB of sound for each dB of input: whole %.2f (r %.2f), half %.2f; the same for input under 0 %.2f, over 0 %.2f' % (len(X), *f(X, Y), f(X / 2, H)[0], f(X[X < 0], Y[X < 0])[0], f(X[X > 0], Y[X > 0])[0]))
print('SD of the vowel levels: man %.2f, voice with input 0 %.2f, with the true level %.2f; error against the man %.2f -> %.2f dB' % (R.std(), N.std(), (N + Y).std(), (N - R).std(), (N + Y - R).std()))
print('best factor on the input (least error of the level against the man): %.2f; share of the wanted change that comes: %.2f' % (((R - N) @ Y) / (Y @ Y), f(R - N, Y)[0]))
