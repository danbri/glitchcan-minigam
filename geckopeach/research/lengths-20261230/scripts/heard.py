"""Wav files of our forms (or of Kokoro) as numbers, with the same program as for the readers (collect.measure).   python3 heard.py <out.pkl> <texts.json {id: text}> <folder with name/id.wav> <name> ...
With PLAN=1: no aligner, the true times from name/id.json (our plan)."""
import json, os, pickle, sys, numpy as np; from collect import measure, phrases
if __name__ == '__main__':
    out, texts, d, *N = sys.argv[1:]; T = json.load(open(texts)); P = phrases(T); R = []
    for n in N:
        I = [i for i in T if os.path.exists(f'{d}/{n}/{i}.json')]
        if os.environ.get('PLAN'):
            for i in I:
                b = np.array([[q['t0'], q['t1']] for q in json.load(open(f'{d}/{n}/{i}.json'))]); k = np.cumsum([len(w['phones']) for q in P[i] for w in q['words']])[:-1]; g = [float(v) for v in b[k, 0] - b[k - 1, 1]]
                if len(b) == sum(len(w['phones']) for q in P[i] for w in q['words']): R.append(dict(id=i, reader=n, text=T[i], phrases=P[i], b=b, quiet=g, gap=g, hz10=None, floor=-60.))
        else: r, _ = measure([(i, open(f'{d}/{n}/{i}.wav', 'rb').read()) for i in I if os.path.exists(f'{d}/{n}/{i}.wav')], P, lambda i: dict(reader=n, text=T[i])); R += r; print(n, len(r), 'of', len(I), flush=True)
    pickle.dump(R, open(out, 'wb'))
