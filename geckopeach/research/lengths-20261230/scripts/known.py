"""Sounds and borders for frames.py.   python3 known.py own <out.pkl> <folder of say.mjs> <name> ...      python3 known.py readers <out.pkl> <collected .pkl,...> <folder of wav files> [frames network: its own borders]"""
import glob, json, os, pickle, sys, numpy as np, librosa, soundfile as sf
def own(d, names):
    U = []
    for n in names:
        for f in sorted(glob.glob(f'{d}/{n}/*.wav')):
            J = json.load(open(f[:-3] + 'json')); W = []
            for q in J:
                while len(W) <= q['w']: W.append([])
                W[q['w']].append([q['p'], q['st'] if q['r'] == 1 else None])
            U.append(dict(spk=n, id=os.path.basename(f)[:-4], y=librosa.load(f, sr=16000)[0].astype(np.float32), words=W, b=np.array([[q['t0'] + .0075, q['t1'] + .0075] for q in J])))
    return U
if __name__ == '__main__':
    kind, out, a, *more = sys.argv[1:]
    if kind == 'own': U = own(a, more)
    else:
        U = [dict(spk=r['reader'], id=r['id'], y=sf.read(f'{more[0]}/{r["id"]}.wav')[0].astype(np.float32), words=[w['phones'] for q in r['phrases'] for w in q['words']], b=np.asarray(r['b'], float)) for f in a.split(',') for r in pickle.load(open(f, 'rb'))]
        if len(more) > 1:
            from frames import Net; B = Net(more[1]).align([dict(u, near=u['b']) for u in U]); U = [dict(u, b=B[u['id']]) for u in U if u['id'] in B]
    pickle.dump(U, open(out, 'wb')); print(kind, len(U))
