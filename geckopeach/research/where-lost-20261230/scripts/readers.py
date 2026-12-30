"""Fetch the sentences of readers.json (LibriTTS, CC BY 4.0) as 16 kHz flac, only for the measures on this machine.   python3 readers.py <readers.json> <folder>"""
import collections, io, json, os, sys, soundfile as sf, librosa, pyarrow.parquet as pq
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../men-clear-20261230/scripts'); from fetch import Web; from huggingface_hub import hf_hub_url
P, out = json.load(open(sys.argv[1])), sys.argv[2]; os.makedirs(out, exist_ok=True); info = {}
for f, L in P.items():
    _, u, n, p = f.split('/', 3); G = collections.defaultdict(list); [G[q[0]].append(q[1:]) for q in L if not os.path.exists(f'{out}/{q[3]}.flac')]
    if G: h = pq.ParquetFile(Web(hf_hub_url(f'{u}/{n}', p, repo_type='dataset')))
    for g, q in sorted(G.items()):
        t = h.read_row_group(g, columns=['audio']).column('audio')
        for r, who, name, kind in q: x, fs = sf.read(io.BytesIO(t[r].as_py()['bytes'])); sf.write(f'{out}/{name}.flac', librosa.resample(x, orig_sr=fs, target_sr=16000, res_type='soxr_hq'), 16000)
        print(p[-30:], g, len(q), flush=True)
