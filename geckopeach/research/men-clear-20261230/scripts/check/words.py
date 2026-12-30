"""Words of the check, as real-readers-20261229/scripts/check/words.py, but other noise (other seed) and free conditions.
  python3 words.py <judge> <our folder> <texts.json> <pairs.json> <out.json> <conditions: clear:0,speech:5,...> <conditions of the 74 words, or -> <forms ...>"""
import importlib.util, json, os, sys; from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); s = importlib.util.spec_from_file_location('w0', H + '/../../../real-readers-20261229/scripts/check/words.py'); w0 = importlib.util.module_from_spec(s); sys.modules['w0'] = w0; s.loader.exec_module(w0); old = w0.noise; w0.noise = lambda k, n, seed: old(k, n, seed ^ 0x5bd1e995)
if __name__ == '__main__':
    j, our, texts, pairs, out, c, cp, *N = sys.argv[1:]; C = lambda t: [] if t == '-' else [(k, int(v)) for q in t.split(',') for k, v in [q.split(':')]]; R = {}
    J = [(n, i, f'{our}/{n}/{i}.wav', *q) for n in N for i in json.load(open(texts)) for q in C(c)] + [(n, 'w_' + w, f'{our}/{n}/w_{w}.wav', *q) for n in N for w in json.load(open(pairs))['words'] for q in C(cp)]
    with Pool(int(os.environ.get('JOBS', 2)), w0.start, (j,)) as p:
        for z, (n, i, k, s, h) in enumerate(p.imap_unordered(w0.job, J, chunksize=2)):
            R.setdefault(n, {}).setdefault(f'{k} {s}', {})[i] = h
            if z % 200 == 0: print(z, 'of', len(J), flush=True)
    json.dump(R, open(out, 'w'), indent=0)
