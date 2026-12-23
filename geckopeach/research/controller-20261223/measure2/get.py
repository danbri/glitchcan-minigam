"""Recordings of all CMU ARCTIC speakers for the limits: 40 sentences of the ear set A (M) and the 20 sentences of T20 (T). One speaker file at a time, removed after use. No sentence after b0148 is written.
  python3 get.py <out dir>     (dataset MikhailT/cmu-arctic on huggingface.co)"""
import io, json, os, sys, subprocess, urllib.request, pyarrow.parquet as pq, soundfile as sf
R = os.environ.get('REPO', '/home/user/wt-measure') + '/geckopeach/research/'; out = sys.argv[1]; H = 'https://huggingface.co/'; D = 'datasets/MikhailT/cmu-arctic'
A = [s['id'] for s in json.load(open(R + 'natural-20261222/ear/sentences.json'))][:40]; T = [l[4:].strip() for l in open(R + 'controller-20261223/t20.txt')]; assert max(T) < 'b0149' and max(A) < 'b'
loc = {s: f'/home/user/wt-diff-dl/r3spk/dl/{s}.parquet' for s in ('bdl', 'clb', 'rms', 'slt')}; txt = {}
fs_ = json.loads(subprocess.check_output(['curl', '-sS', H + 'api/' + D + '/tree/main/data']))
for f in fs_:
    s = os.path.basename(f['path'])[:3]; p = loc.get(s, f'dl/{s}.parquet')
    if os.path.exists(f'{out}/{s}/T'): continue
    if not os.path.exists(p): subprocess.check_call(['curl', '-sSfL', '--retry', '3', '-o', p, H + D + '/resolve/main/' + f['path']])
    n = 0; q = pq.ParquetFile(p)
    for g in range(q.num_row_groups):
        for r in q.read_row_group(g).to_pylist():
            i = r['file'][:-4].split('-')[-1].split('_')[-1]
            for k, S in (('M', A), ('T', T)):
                if i in S: x, fs = sf.read(io.BytesIO(r['audio']['bytes'])); os.makedirs(f'{out}/{s}/{k}', exist_ok=True); sf.write(f'{out}/{s}/{k}/{i}.wav', x, fs, 'PCM_16'); txt[i] = r['text']; n += 1
    if s not in loc: os.remove(p)
    print(s, n, fs, flush=True); json.dump(txt, open(out + '/text.json', 'w'))
