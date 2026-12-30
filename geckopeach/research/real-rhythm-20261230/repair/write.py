"""new-voice-readers.json and .bin from the networks of train.py and the numbers of a form.   python3 write.py <nets.pkl> <numbers.json> <middle.json> <out folder>
numbers: { pauses: { pauseLimit, pauseSpread, longest, longestWithoutMark, most (s), longer (ln) }, woman: { width, weight, life [5], move, strong (semitones) }, man: { ... } }. middle: the middle pitch of the voices now, semitones over 100 Hz: { woman, man }. The width makes the common line of the readers steeper too: the usual slope and the usual last syllable are set back for that."""
import json, pickle, sys, numpy as np
P, N, M = pickle.load(open(sys.argv[1], 'rb')), json.load(open(sys.argv[2])), json.load(open(sys.argv[3])); blob = []; at = 0; num = lambda v: [float('%.5g' % x) for x in np.asarray(v, float).ravel()]
def put(m, bias):
    """m: (inputs, outputs)"""
    global at; m = np.asarray(m, float).T; s = np.maximum(np.abs(m).max(1), 1e-9) / 127; r, c = m.shape; o = {'from': at, 'rows': r, 'cols': c, 'scale': num(s), 'bias': num(bias)}; blob.append(np.round(m / s[:, None]).astype(np.int8).tobytes()); at += r * c; return o
def gru(w):
    d = w['U0'].shape[0]; side = lambda j: dict(input=put(w[f'W{j}'], w[f'b{j}']), gates=put(w[f'U{j}'][:, :2 * d], np.zeros(2 * d)), state=put(w[f'U{j}'][:, 2 * d:], np.zeros(d)))
    return dict(first=put(w['a'], w['ab']), layers=[[side(0), side(1)], [side(2), side(3)]], last=put(w['o'], w['ob']), direct=put(w['l'], np.zeros(len(w['ob']))))
line = lambda c: (lambda c: put(c[:-1], c[-1]))(np.asarray(c).reshape(len(c), -1)); n = N['pauses']
o = dict(about='Made by geckopeach/research/real-rhythm-20261230/repair/write.py. Pauses and melody, learned from many readers of LibriTTS (H. Zen and others, 2019; CC BY 4.0), as a common habit; no reader is copied, no sound is here. A part with "from" is a matrix in the .bin file.', pauses=dict(pause=gru(P['pause']), pauseLength=line(np.r_[P['pauseLength'][:-1], P['pauseLength'][-1:] + n['longer']]), pauseLimit=n['pauseLimit'], limitAtMark=n['limitAtMark'], limitInList=n['limitInList'], pauseSpread=n['pauseSpread'], longest=n['longest'], longestWithoutMark=n['longestWithoutMark'], most=n['most']))
for name, g in (('woman', 'F'), ('man', 'M')):
    S, q = P['style'][g], N[name]; c = np.array(S['c'], float); c[-1, 2:4] += (S['mu'][2:4] / q['width'] - S['mu'][2:4]) / S['sd'][2:4]; o[name] = dict(middle=M[name], width=q['width'], weight=q['weight'], move=q['move'], strong=round(q['strong'] / 3, 4), life=q['life'], pitch=gru(P['pitch'][g]), style=dict(usual=line(c), together=put(S['L'].T, np.zeros(5)), keep=num(S['keep']), speed=float('%.4g' % (S['sd'][4] * q.get('speed', 1)))))
json.dump(o, open(sys.argv[4] + '/new-voice-readers.json', 'w'), separators=(',', ':')); open(sys.argv[4] + '/new-voice-readers.bin', 'wb').write(b''.join(blob)); import gzip; print(at, 'bytes; gzip', sum(len(gzip.compress(open(f'{sys.argv[4]}/new-voice-readers.{e}', 'rb').read(), 9)) for e in ('json', 'bin')))
