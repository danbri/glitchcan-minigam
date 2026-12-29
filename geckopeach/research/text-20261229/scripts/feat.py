"""Inputs of the network T (text -> sound picture) and the file of the pictures.
 inputs(d) -> idx (n, 5) phone numbers, flt (n, 26): the 23 numbers of ctrl/cdata.py features() with the pitch from the pitch track only (no recording, no pulses of a recording), voiced or not, and the level of the vowels (dB / 10, relative to the sentence)
 savepics / loadpics: one file for many texts: phone times, pitch, energy (labels.py) and 40 bands in steps of 1 dB, about 6 MB for an hour of speech"""
import json, lzma, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); N0 = H + '/../../natural-20261222'; sys.path[:0] = [N0 + '/ctrl', N0 + '/diff/scripts']
from cdata import features, close, words_of, PHONES, FV
HALF, LATE, LOW, UNIT = .0125, .004, -70., 1.; VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
import synth
_w = np.hanning(401)[:-1]; _B = np.asarray(synth.melbank(512, 40), np.float64)
def raw(x, n):
    """the same as raw() of ../../../ci/sound/hear.py, without jax"""
    y = np.pad(np.asarray(x, np.float64), (200, 400 + 160 * n)); j = np.arange(n)[:, None] * 160 + np.arange(400); return 10 * np.log10(np.abs(np.fft.rfft(y[j] * _w, 512)) ** 2 / 150 @ _B.T + 1e-7)
def level(x): e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); return x * .08 / np.sqrt(np.mean(x[e > e.max() * .05] ** 2))
def wordlist(phrases): return [dict(func=w['func'], phones=[[p, -1 if s is None else s] for p, s in w['phones']], last=(2 if k == len(phrases) - 1 else 1) if i == len(p_['words']) - 1 else 0) for k, p_ in enumerate(phrases) for i, w in enumerate(p_['words'])]
def segments(d, dur):
    """phone times without gaps, as person.py"""
    al, t = [], 0.
    for k, (p, a0, a1) in enumerate(zip(d['p'], d['t0'], d['t1'])):
        if a0 - t > .02 or not k: al.append(['_', [t, t, a0, a0], -1])
        else: a0 = t
        al.append([p, [a0, 0, 0, a1], k]); t = a1
    al.append(['_', [t, t, max(dur, t + .02), max(dur, t + .02)], -1]); return close(al)
def pitch(d, dur): hz = np.array(d['hz'], float); tk = (np.arange(len(hz)) + .5) * HALF - LATE; on = hz > 0; return tk, on, hz
def pulses(d, dur):
    """pulse instants from the pitch track alone (what the page has): periods without any change by chance"""
    tk, on, hz = pitch(d, dur); g = [-.02]
    while g[-1] < dur + .02: g.append(g[-1] + 1 / np.interp(g[-1], tk[on], hz[on]))
    g = np.array(g); return g, (np.interp(g, tk, on.astype(float)) > .5).astype(int)
def inputs(d, dur, shift):
    al = segments(d, dur); W = wordlist(d['phrases']); g, _ = pulses(d, dur); z = np.zeros((2, 11)); w = words_of(dict(w=W), dict(phones=d['p'], id='')); idx, flt, _ = features(al, w, g, None, dict(x=z, src=z), dur); flt = flt.copy(); flt[:, 12] -= shift; n = len(idx); t = np.arange(n) * .01; tk, on, _ = pitch(d, dur)
    en = np.array(d['en'], float); te = (np.arange(len(en)) + .5) * HALF - LATE; T, V = [], []
    for p, a, b in zip(d['p'], d['t0'], d['t1']):
        if p in VOW: m = (te >= a + .2 * (b - a)) & (te <= b - .2 * (b - a)); T.append((a + b) / 2); V.append(en[m].mean() if m.any() else np.interp((a + b) / 2, te, en))
    V = (np.array(V) - np.mean(V)) * .8686 / 2 if V else np.zeros(1); T = T or [0.]
    return idx.astype(np.uint8), np.concatenate([flt, np.interp(t, tk, on.astype(float))[:, None], np.interp(t, T, V)[:, None]], 1).astype(np.float32)
KEEP = ('p', 'w', 't0', 't1', 'pause', 'hz', 'en', 'phrases', 'text')
def savepics(f, O):
    """O: {id: dict(KEEP fields, dur, pic (n, 40) dB)}"""
    ids = list(O); Q = [np.clip(np.round((O[i]['pic'] - LOW) / UNIT), 0, 255).astype(np.uint8) for i in ids]; h = json.dumps(dict(form=1, ids=ids, n=[len(q) for q in Q], d=[{**{k: O[i][k] for k in KEEP}, 'dur': O[i]['dur']} for i in ids]), separators=(',', ':'), ensure_ascii=False).encode(); b = np.diff(np.concatenate(Q), axis=0, prepend=np.uint8(0)).T.tobytes(); open(f + '.t', 'wb').write(lzma.compress(len(h).to_bytes(4, 'little') + h + b, preset=6)); os.replace(f + '.t', f); return os.path.getsize(f)
def loadpics(f):
    b = lzma.decompress(open(f, 'rb').read()); n = int.from_bytes(b[:4], 'little'); h = json.loads(b[4:4 + n]); q = np.cumsum(np.frombuffer(b, np.uint8, sum(h['n']) * 40, 4 + n).reshape(40, -1).T, 0, dtype=np.uint8); j = np.cumsum([0] + h['n']); return {i: {**d, 'pic': q[j[k]:j[k + 1]]} for k, (i, d) in enumerate(zip(h['ids'], h['d']))}
