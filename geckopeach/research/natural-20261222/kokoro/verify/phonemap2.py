"""V2, second part (written after phonemap.py: its word test and its hiss test did not agree): how good are the two judges on real men, and a third judge, PocketSphinx.   python3 phonemap2.py <texts.json>
wav2vec2 gives a letter at one moment inside its sound, not at its start. So on bdl and rms its moment is compared with the start and with the middle of the first phone (their own aligner), then the same for Kokoro."""
import json, sys, re, numpy as np, soundfile as sf
sys.argv = [sys.argv[0], sys.argv[1], '0']; import phonemap as M; sys.path.insert(0, M.os.path.dirname(M.os.path.abspath(__file__)) + '/../../../controller-20261223/measure2')
import direct as D
from scipy.signal import resample_poly
S = '/home/user/wt-diff-dl/r3spk/'; X = json.load(open(M.os.path.dirname(M.os.path.abspath(__file__)) + '/../texts50.json')); L = json.load(open('/home/user/wt-diff-dl/kokoro/l50.json')); I = list(X)[:30]
def say(n, v): v = 1e3 * np.array(v); s = np.median(v); r = np.abs(v - s); print(f'{n}: {len(v)}, shift {s:+.0f} ms, then median {np.median(r):.1f}, 90 % {np.percentile(r, 90):.0f}, over 40 ms {100 * (r > 40).mean():.0f} %', flush=True)
def two(n, get):
    a = []; b = []
    for i, y, t0, t1, w in get():
        ws = M.words(y, X[i] if i in X else M.T[i]['text']); w = np.array(w)
        if len(ws) != w[-1] + 1: continue
        for j, c in enumerate(ws):
            k = np.where(w == j)[0][0]
            if c is not None: a.append(c - t0[k]); b.append(c - (t0[k] + t1[k]) / 2)
    say(f'wav2vec2, {n}: letter minus start of the first phone ', a); say(f'wav2vec2, {n}: letter minus middle of the first phone', b)
def man(s):
    A = json.load(open(S + s + '/al.json'))
    for i in I: q = {z[2]: z[1] for z in A[f'{s}-{i}'] if z[2] >= 0}; x, fs = sf.read(f'{S}{s}/wav/{s}-{i}.wav'); yield i, x if fs == 24000 else resample_poly(x, 24000 // np.gcd(fs, 24000), fs // np.gcd(fs, 24000)), [q[k][0] for k in range(len(q))], [q[k][3] for k in range(len(q))], L[i]['w']
def kok():
    for i in I: yield i, sf.read(f'/home/user/wt-diff-dl/kokoro/k50/{i}.wav')[0], L[i]['t0'], L[i]['t1'], L[i]['w']
for n, g in (('bdl', lambda: man('bdl')), ('rms', lambda: man('rms')), ('Kokoro with labels.py', kok)): two(n, g)
# PocketSphinx on new sentences of Kokoro, and on the men against their own aligner
H = [i for i in M.T if i[0] == 'h' and 6 <= len(M.T[i]['text'].split()) <= 14][60:90]; DROP = ('SIL', '<s>', '</s>', '<sil>', '(NULL)')
def ps(x, text, P, t): a = D.align(D.prep(x, 24000), text); a = a and [z for z in a if z[0] not in DROP and z[0][0] != '+']; return None if not a or [z[0] for z in a] != P else [z[1] - q for z, q in zip(a, t)]
for s in ('bdl', 'rms'):
    v = [q for i, x, t0, t1, w in man(s) for q in ps(x, X[i], L[i]['p'], t0) or []]; say(f'PocketSphinx, {s} against his own aligner', v)
a = []; b = []; a2 = []; b2 = []; K = M.K
for i in H:
    p = M.T[i]['phrases']; u = K.units(p); d, f, e = K.front(u); y = K.sound(u, d, f, e); l = M.label(u, p, d, f, e); s, _ = M.places(u); E = np.r_[0, np.cumsum(d)] * .025; raw = [E[s[k]] for k in range(len(l['p']))]; q = ps(y, M.T[i]['text'], l['p'], l['t0'])
    if q: a += q; r = ps(y, M.T[i]['text'], l['p'], raw); b += r; first = [k for k in range(len(l['w'])) if k and l['w'][k] != l['w'][k - 1]]; a2 += [q[k] for k in first]; b2 += [r[k] for k in first]
say('PocketSphinx, Kokoro on 30 new sentences, labels.py ', a); say('PocketSphinx, Kokoro on 30 new sentences, edges only', b); say('   the same, only the starts of words, labels.py ', a2); say('   the same, only the starts of words, edges only', b2)
