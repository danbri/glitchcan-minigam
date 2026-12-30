"""CMU ARCTIC readers (free licence of Carnegie Mellon University; copy https://huggingface.co/datasets/MikhailT/cmu-arctic): sentences that all of them read, as numbers in the form of collect.py. For the test only.
  python3 arctic.py <out folder> <how many sentences>"""
import io, json, os, pickle, subprocess, sys, numpy as np, pyarrow.parquet as pq; from multiprocessing import Pool; from collect import one, H
US = 'aew bdl jmk rms clb eey ljm lnh slt'.split(); U = 'https://huggingface.co/datasets/MikhailT/cmu-arctic/resolve/main/data/'
if __name__ == '__main__':
    out, n = sys.argv[1], int(sys.argv[2]); os.makedirs(out, exist_ok=True); L = {x['path'].split('/')[-1][:3]: x['path'].split('/')[-1] for x in json.loads(subprocess.run(['curl', '-sf', 'https://huggingface.co/api/datasets/MikhailT/cmu-arctic/tree/main/data'], capture_output=True, check=True).stdout)}; T = None; R = []; C = {}
    for v in US:
        p = f'{out}/arctic.parquet'; subprocess.run(['curl', '-sfL', '--retry', '5', '-o', p, U + L[v]], check=True); q = pq.read_table(p); os.remove(p); f = [os.path.basename(x).split('.')[0] for x in q.column('file').to_pylist()]; t = q.column('text').to_pylist(); a = q.column('audio')
        if T is None: # sentences of the A set with 9 to 16 words, by chance, before any of them was measured
            k = [i for i in range(len(f)) if '_a0' in f[i] and 9 <= len(t[i].split()) <= 16 and not any(c.isdigit() for c in t[i])]; k = np.random.default_rng(20261230).permutation(k)[:n]; T = {f[i]: t[i] for i in k}; json.dump(T, open(out + '/texts.json', 'w'), indent=0); P = json.loads(subprocess.run(['node', H + '/say.mjs'], input=json.dumps(T), capture_output=True, text=True, check=True).stdout)
        J = [(f[i], v, t[i], P[f[i]], a[i].as_py()['bytes']) for i in range(len(f)) if f[i] in T]
        with Pool(int(os.environ.get('JOBS', 2))) as p: r = [x for x in p.imap(one, J) if x]
        R += r; print(v, len(r), 'of', len(J), flush=True)
    pickle.dump(R, open(out + '/arctic.pkl', 'wb'))
