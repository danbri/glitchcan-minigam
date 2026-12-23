"""Words wrong (Whisper) for folders of <id>.wav.  python3 words.py <texts.json> <model> <folder> [...]    Writes <folder>/words-<model>.json"""
import importlib, json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../tools'); ws = importlib.import_module('whisper-score'); T = json.load(open(sys.argv[1])); m = sys.argv[2]; R = {}
for d in sys.argv[3:]:
    h = {i: ws.transcribe(f'{d}/{i}.wav', 'clean', m, 1) for i in T}; e = np.array([ws.edits(ws.normalise(T[i]), ws.normalise(h[i])) for i in T]); n = np.array([len(ws.normalise(T[i])) for i in T]); R[d] = e / n.mean(); b = R[sys.argv[3]]
    json.dump(h, open(f'{d}/words-{m}.json', 'w'), indent=0); D = (R[d] - b) * 100; print(f'{d.split("/")[-1]:14s} {m} words wrong {e.sum()} of {n.sum()} = {100 * e.sum() / n.sum():.1f} %  minus {sys.argv[3].split("/")[-1]}: {D.mean():+.1f} +- {D.std(ddof=1) / len(D) ** .5:.1f}', flush=True)
