#!/usr/bin/env python3
"""Get the film and the models, and check each sha256.

  python3 fetch.py --work DIR --clip DATA_DIR

The film and the models stay in DIR, outside the repository. Python packages: numpy, scipy,
opencv-python-headless, onnxruntime, huggingface_hub.
"""
import argparse, hashlib, json, os, shutil, urllib.request
def sha(f):
    h = hashlib.sha256()
    with open(f, 'rb') as q:
        while b := q.read(1 << 20): h.update(b)
    return h.hexdigest()
def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True); a = p.parse_args()
    s = json.load(open(f'{a.clip}/source.json')); os.makedirs(f'{a.work}/work', exist_ok=True)
    for it in [dict(s['film'], file='src/clip.m4v')] + s['models']:
        f = f"{a.work}/{it['file']}"; os.makedirs(os.path.dirname(f), exist_ok=True)
        if not os.path.exists(f):
            print('download', it['url']); tmp = f + '.part'
            with urllib.request.urlopen(it['url']) as r, open(tmp, 'wb') as o: shutil.copyfileobj(r, o)
            os.replace(tmp, f)
        h = sha(f)
        if h != it['sha256']: raise SystemExit(f'{f}: sha256 is {h}, expected {it["sha256"]}')
        print('ok', f)
if __name__ == '__main__': main()
