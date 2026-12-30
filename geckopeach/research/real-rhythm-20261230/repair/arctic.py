"""CMU ARCTIC readers (free licence of Carnegie Mellon University; copy https://huggingface.co/datasets/MikhailT/cmu-arctic): sentences that all of them read, as numbers in the form of collect.py. For the test only.
  python3 arctic.py <out folder> <how many sentences>"""
import io, json, os, pickle, subprocess, sys, numpy as np, pyarrow.parquet as pq; from multiprocessing import Pool; from collect import one, H
US = 'aew bdl jmk rms clb eey ljm lnh slt'.split(); U = 'https://huggingface.co/datasets/MikhailT/cmu-arctic/resolve/main/data/'
NAMES = {'aew': '7238e547e13d8f6f', 'bdl': '0c683a89629915f1', 'clb': '8f46506de584c7ae', 'eey': '59b3404ce77726e1', 'jmk': '1e65c0fe4d8b0b42', 'ljm': '192012ac470f2807', 'lnh': '0964b5779256e05b', 'rms': '0f0762376a6ef8cc', 'slt': '3dd3ad8fa62951ad'} # fixed: the list of the server has a limit for each hour
if __name__ == '__main__':
    out, n = sys.argv[1], int(sys.argv[2]); os.makedirs(out, exist_ok=True); L = {k: f'{k}-00000-of-00001-{h}.parquet' for k, h in NAMES.items()}; T = None; R = []; C = {}
    for v in US:
        p = f'{out}/arctic.parquet'; subprocess.run(['curl', '-sfL', '--retry', '5', '-o', p, U + L[v]], check=True); q = pq.read_table(p); os.remove(p); f = [os.path.basename(x).split('.')[0].split('-')[-1] for x in q.column('file').to_pylist()]; t = q.column('text').to_pylist(); a = q.column('audio')
        if T is None: # sentences of the A set with 9 to 16 words, by chance, before any of them was measured
            k = [i for i in range(len(f)) if f[i].startswith('a0') and 9 <= len(t[i].split()) <= 16 and not any(c.isdigit() for c in t[i])]; k = np.random.default_rng(20261230).permutation(k)[:n]; T = {f[i]: t[i] for i in k}; json.dump(T, open(out + '/texts.json', 'w'), indent=0); P = json.loads(subprocess.run(['node', H + '/say.mjs'], input=json.dumps(T), capture_output=True, text=True, check=True).stdout)
        J = [(f[i], v, t[i], P[f[i]], a[i].as_py()['bytes']) for i in range(len(f)) if f[i] in T]
        with Pool(int(os.environ.get('JOBS', 2))) as p: r = [x for x in p.imap(one, J) if x]
        R += r; print(v, len(r), 'of', len(J), flush=True)
    pickle.dump(R, open(out + '/arctic.pkl', 'wb'))
