"""python3 read.py <out of say.mjs> <clips> <key.json> <texts.json> <cache.pkl>: letter times and pitch of the readers, of our 20 sentences and of the 18 clips"""
import pickle, sys, json; from lib import *
d, clips, key, texts, out = sys.argv[1:]; T = json.load(open(texts)); O = {}
def one(f, text, lo, hi): x = read(f); t, s, c = times(x, text); return dict(t=t, s=s, score=c, f0=pitch(x, lo, hi), n=len(x) / 16000)
for r in TEN:
    med = np.nanmedian(np.concatenate([pitch(read(f'{REAL}{r}/{i}.wav'), 60, 450)[1] for i in list(T)[:6]])); hz = 100 * 2 ** (med / 12)
    for i in T: O['real', r, i] = one(f'{REAL}{r}/{i}.wav', T[i], max(50, hz * .5), hz * 2)
    print(r, round(hz), 'Hz', flush=True)
for p in 'wm':
    for k in 'TMR':
        for i in T: O[p, k, i] = one(f'{d}/{p}{k}48/5/{i}.wav', T[i], *((90, 450) if p == 'w' else (50, 260)))
for q in json.load(open(key))['questions']:
    for a in 'ABC': O['clip', q[a], q['sentence']] = dict(one(f"{clips}/q{q['question']}-{a.lower()}.mp3", q['text'], *((90, 450) if q['person'] == 'woman' else (50, 260))), p=q['person'][0])
pickle.dump(O, open(out, 'wb')); print('worst letter scores', sorted((round(float(v['score']), 2), k) for k, v in O.items())[:5])
