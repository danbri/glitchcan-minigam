"""40 new sentences for the one test, from LibriTTS test.clean, not in any other list of texts of this folder research/.   python3 new_texts.py <out.json>"""
import glob, json, os, re, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); 
sys.path.insert(0, H + '/../../natural-20261222/plansound'); sys.path.insert(0, H + '/../../natural-20261222/diff/scripts')
import data; from fetch import Web; from huggingface_hub import hf_hub_url, HfApi; import pyarrow.parquet as pq
L = [d for f in sorted(HfApi().list_repo_files('mythicinfinity/libritts', repo_type='dataset')) if '/test.clean/' in f for d in pq.ParquetFile(Web(hf_hub_url('mythicinfinity/libritts', f, repo_type='dataset'))).read(columns=['id', 'speaker_id', 'text_normalized']).to_pylist()]; words = {w.split()[0].lower() for w in open(H + '/../../../data/words.txt') if w.strip()}; rng = np.random.default_rng(20261230); W = lambda t: re.findall(r"[a-z']+", t.lower())
old = set(); [old.update(re.findall(r'\d+_\d+_\d+_\d+', open(f).read())) for f in glob.glob(H + '/../../**/*texts*.json', recursive=True)]; print(len(old), 'old sentences')
ok = lambda t: 7 <= len(W(t)) <= 17 and t[-1] in '.?!' and not re.search(r'[.?!;:"()\d\-–—]', t[:-1]) and t[0].isupper() and all(x in words for x in W(t)) and sum(x[0].isupper() for x in t.split()[1:]) <= 1
by = {}; [by.setdefault(d['speaker_id'], []).append((d['id'], d['text_normalized'])) for d in L if d['id'] not in old and ok(d['text_normalized'])]; T = {}
for turn in range(2):
    for k in rng.permutation(sorted(by)):
        if len(T) < 40 and by[k]: i, t = by[k].pop(int(rng.integers(len(by[k])))); T[i] = t
json.dump(T, open(sys.argv[1], 'w'), indent=1); print(len(T), 'new sentences of', len(by), 'readers')
