"""new-voice-lengths.json and .bin from the network of train.py and the numbers of a form.   python3 write.py <net.pkl> <numbers.json> <out folder>
numbers: { woman: { speed (ln, against the mean of all readers; the middle woman or man of the readers if it is not there), life: { word, with } }, man: { ... } }"""
import gzip, json, pickle, sys, numpy as np
P, N = pickle.load(open(sys.argv[1], 'rb')), json.load(open(sys.argv[2])); w = P['w']; blob = []; at = 0; num = lambda v: [float('%.5g' % x) for x in np.asarray(v, float).ravel()]
def put(m, bias):
    global at; m = np.asarray(m, float).T; s = np.maximum(np.abs(m).max(1), 1e-9) / 127; r, c = m.shape; o = {'from': at, 'rows': r, 'cols': c, 'scale': num(s), 'bias': num(bias)}; blob.append(np.round(m / s[:, None]).astype(np.int8).tobytes()); at += r * c; return o
d = w['U0'].shape[0]; side = lambda j: dict(input=put(w[f'W{j}'], w[f'b{j}']), gates=put(w[f'U{j}'][:, :2 * d], np.zeros(2 * d)), state=put(w[f'U{j}'][:, 2 * d:], np.zeros(d)))
o = dict(about='Made by geckopeach/research/lengths-20261230/scripts/write.py. The lengths of the sounds, learned from many readers of LibriTTS (H. Zen and others, 2019; CC BY 4.0), as a common habit; no reader is copied, no sound is here. A part with "from" is a matrix in the .bin file.', net=dict(first=put(w['a'], w['ab']), layers=[[side(0), side(1)], [side(2), side(3)]], last=put(w['o'], w['ob']), direct=put(w['l'], np.zeros(1))))
for n, g in (('woman', 'F'), ('man', 'M')): q = N[n]; o[n] = dict(female=int(g == 'F'), speed=round(float(q.get('speed', P['mid'][g] - P['mean']) + q.get('faster', 0)), 4), life=q.get('life', {}))
json.dump(o, open(sys.argv[3] + '/new-voice-lengths.json', 'w'), separators=(',', ':')); open(sys.argv[3] + '/new-voice-lengths.bin', 'wb').write(b''.join(blob)); print(at, 'bytes; gzip', sum(len(gzip.compress(open(f'{sys.argv[3]}/new-voice-lengths.{e}', 'rb').read(), 9)) for e in ('json', 'bin')), {n: o[n]['speed'] for n in ('woman', 'man')})
