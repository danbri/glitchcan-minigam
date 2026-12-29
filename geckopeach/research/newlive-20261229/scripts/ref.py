"""The new voice in Python (float numbers): what tools/new-voice-check.mjs compares with. Makes <folder>/ref.json and <folder>/py/<id>.wav.
First: research/text-20261229/scripts/own.py makes own.pkl from the texts, and tnet.py predict makes the pictures (pred-own.pkl).
  python3 ref.py <texts.json> <folder with own.pkl and pred-own.pkl>"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../text-20261229/scripts')
from drive import *
import soundfile as sf
T, S = json.load(open(sys.argv[1])), sys.argv[2] + '/'
D = pickle.load(open(S + 'own.pkl', 'rb'))['D']; P = pickle.load(open(S + 'pred-own.pkl', 'rb')); V = Speaker(load(H1 + '/../nets/hear2-48min.pkl'), 'mic', 48)
f = jax.jit(lambda i, l, p, m: net(hearing(V.S['net'], m), i, l, p)[0]); O = {}; os.makedirs(S + 'py', exist_ok=True)
for i, d in D.items():
    sf.write(S + f'py/{i}.wav', np.asarray(V.say(d, P[i]), float), 16000, subtype='FLOAT')
    r = np.asarray(f(d['idx'][None], d['flt'][None], d['pr'][None], jnp.asarray(np.asarray(P[i], np.float32)[None])))
    O[i] = dict(text=T[i], p=d['raw']['p'], t0=d['raw']['t0'], t1=d['raw']['t1'], gci=d['gci'].tolist(), pic=P[i].astype(float).round(4).tolist(), raw=r.round(4).tolist())
json.dump(O, open(S + 'ref.json', 'w'))
