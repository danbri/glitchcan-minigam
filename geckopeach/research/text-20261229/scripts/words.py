"""Wrong words of the clips by two recognisers (faster-whisper small.en, Parakeet TDT 0.6b v2).   python3 words.py <texts.json> <folder of clips.py> <out.json> [names ...]
Reads <folder>/wav/<name>-<text>.wav."""
import importlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../tools'); ws = importlib.import_module('whisper-score')
if __name__ == '__main__':
    T = json.load(open(sys.argv[1])); w, out, names = sys.argv[2] + '/wav/', sys.argv[3], sys.argv[4:]; names = names or sorted({f.split('-')[0] for f in os.listdir(w)}); O = json.load(open(out)) if os.path.exists(out) else {}; n = {i: len(t.split()) for i, t in T.items()}
    for m in ('small.en', 'parakeet-tdt'):
        for k in names:
            I = [i for i in T if os.path.exists(f'{w}{k}-{i}.wav')]; e = ws.score([f'{w}{k}-{i}.wav' for i in I], [T[i] for i in I], model=m, condition='clean', jobs=1); v = {i: round(float(x) * n[i], 1) for i, x in zip(I, e)}; O.setdefault(m, {})[k] = dict(pct=round(100 * sum(v.values()) / sum(n[i] for i in I), 2), words=sum(n[i] for i in I), wrong={i: x for i, x in v.items() if x}); print(m, k, O[m][k], flush=True); json.dump(O, open(out, 'w'), indent=1)
