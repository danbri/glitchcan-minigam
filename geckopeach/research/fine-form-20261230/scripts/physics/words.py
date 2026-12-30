"""Wrong words, clear and in noise, whole sentences only.   python3 words.py <parakeet|small.en> <our folder> <texts.json> <out.json> <forms ...>
The program of ../../../real-readers-20261229/scripts/check/words.py with fewer conditions: clear; noise with the spectrum of speech, voice over noise 5, 0, -5 dB (small.en: clear and 0 dB). Prints wrong words in % (all sentences together) and the difference to the form before it, with the range of 90 % from sentences drawn again."""
import importlib.util, json, os, re, sys, numpy as np; from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); s = importlib.util.spec_from_file_location('check_words', H + '/../../../real-readers-20261229/scripts/check/words.py'); W = importlib.util.module_from_spec(s); sys.modules['check_words'] = W; s.loader.exec_module(W)
clean = lambda t: re.sub(r"[^a-z0-9' ]", ' ', t.lower().replace('-', ' ')).split()
def wrong(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
if __name__ == '__main__':
    j, our, texts, out, *N = sys.argv[1:]; T = json.load(open(texts)); C = [('clear', 0)] + [('speech', s) for s in ((5, 0, -5) if j == 'parakeet' else (0,))]; J = [(n, i, f'{our}/{n}/{i}.wav', *c) for n in N for i in T for c in C]; R = json.load(open(out)) if os.path.exists(out) else {}
    J = [q for q in J if q[1] not in R.get(q[0], {}).get(f'{q[3]} {q[4]}', {})]
    with Pool(int(os.environ.get('JOBS', 1)), W.start, (j,)) as p:
        for z, (n, i, k, s, h) in enumerate(p.imap_unordered(W.job, J, chunksize=4)):
            R.setdefault(n, {}).setdefault(f'{k} {s}', {})[i] = h
            if z % 40 == 39: json.dump(R, open(out, 'w'), indent=0)
    json.dump(R, open(out, 'w'), indent=0); L = np.array([len(clean(T[i])) for i in T]); r = np.random.default_rng(1); D = r.integers(0, len(L), (2000, len(L)))
    for q, n in enumerate(N):
        row = []
        for k, s in C:
            e = lambda m: np.array([wrong(clean(T[i]), clean(R[m][f'{k} {s}'][i])) for i in T]); a = e(n); t = f'{k} {s}: {100 * a.sum() / L.sum():5.1f}'
            if q % 2: d = a - e(N[q - 1]); t += ' (%+.1f; %+.1f to %+.1f)' % (100 * d.sum() / L.sum(), *np.percentile(100 * d[D].sum(1) / L[D].sum(1), (5, 95)))
            row.append(t)
        print('%-12s' % n, '  '.join(row), flush=True)
