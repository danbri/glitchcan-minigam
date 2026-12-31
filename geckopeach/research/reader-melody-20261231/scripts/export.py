"""net.pkl of train.py -> new-voice-tune.json and .bin for reader-melody.js.   python3 export.py <net.pkl> <words.json> <out folder> <chance> <chance inside> <readings> [words in the table]"""
import json, pickle, sys, gzip, numpy as np
P, W, out, T, T1, N = pickle.load(open(sys.argv[1], 'rb')), json.load(open(sys.argv[2])), sys.argv[3], float(sys.argv[4]), float(sys.argv[5]), int(sys.argv[6]); w = P['w']; blob = []; at = 0; num = lambda v: [float('%.5g' % x) for x in np.asarray(v, float).ravel()]
def put(m, bias):
    """m: (inputs, outputs)"""
    global at; m = np.asarray(m, float).T; s = np.maximum(np.abs(m).max(1), 1e-9) / 127; r, c = m.shape; o = {'from': at, 'rows': r, 'cols': c, 'scale': num(s), 'bias': num(bias)}; blob.append(np.round(m / s[:, None]).astype(np.int8).tobytes()); at += r * c; return o
def memory(W, U, b): d = U.shape[0]; return dict(input=put(W, b), gates=put(U[:, :2 * d], np.zeros(2 * d)), state=put(U[:, 2 * d:], np.zeros(d)))
side = lambda j: memory(w[f'W{j}'], w[f'U{j}'], w[f'b{j}'])
enc = dict(first=put(w['a'], w['ab']), layers=[[side(0), side(1)], [side(2), side(3)]], last=put(w['o'], w['ob']), direct=put(w['l'], np.zeros(len(w['ob']))))
dec = dict(**memory(w['DW'], w['DU'], w['Db']), **{k: put(w[k], w[k + 'b']) for k in ('h1', 'p0', 'h2', 'p1', 'h3', 'p2')}); n = int(sys.argv[7]) if len(sys.argv) > 7 else len(W['words'])
o = dict(about='Made by geckopeach/research/reader-melody-20261231/scripts/export.py. How the melodies of many readers of LibriTTS (H. Zen and others, 2019; CC BY 4.0) differ; no reader is copied, no sound is here. words: from Common Voice sentences (CC0) and texts of LibriTTS. A part with "from" is a matrix in the .bin file.', chance=T, chanceInside=T1, readings=N, enc=enc, dec=dec, words=dict(words=' '.join(W['words'][:n]), log=[round(v, 1) for v in W['log'][:n]], rare=W['rare'], code=put(np.array(W['code'])[:n], np.zeros(len(W['code'][0])))))
json.dump(o, open(out + '/new-voice-tune.json', 'w'), separators=(',', ':')); open(out + '/new-voice-tune.bin', 'wb').write(b''.join(blob)); print('bytes', [len(open(f'{out}/new-voice-tune.{e}', 'rb').read()) for e in ('json', 'bin')], 'gzip', [len(gzip.compress(open(f'{out}/new-voice-tune.{e}', 'rb').read(), 9)) for e in ('json', 'bin')])
