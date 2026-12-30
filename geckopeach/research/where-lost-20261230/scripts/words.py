"""Wrong words (Whisper small.en, beam 5, no memory, one temperature).   python3 words.py <texts.json> <group of texts> <name>=<folder> ..."""
import json, os, re, sys, numpy as np, librosa; from faster_whisper import WhisperModel
T = json.load(open(sys.argv[1]))[sys.argv[2]]; m = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2); clean = lambda s: re.sub(r"[^a-z0-9' ]", ' ', s.lower().replace('-', ' ')).replace("'", '').split()
def wrong(a, b):
    d = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        e = [i]
        for j, y in enumerate(b, 1): e.append(min(d[j] + 1, e[-1] + 1, d[j - 1] + (x != y)))
        d = e
    return int(d[-1])
for q in sys.argv[3:]:
    n, f = q.split('=', 1); W, A = [], 0; bad = []
    for i, t in T.items():
        t = t if isinstance(t, str) else t['text']; p = next((p for p in (f'{f}/{i}.flac', f'{f}/{i}.wav') if os.path.exists(p)), None)
        if not p: continue
        h = ' '.join(s.text for s in m.transcribe(librosa.load(p, sr=16000)[0], beam_size=5, temperature=0., condition_on_previous_text=False)[0]); w = wrong(clean(t), clean(h)); W.append(w); A += len(clean(t)); w and bad.append(f'{t} -> {h.strip()}')
    print(f'{n}: {sum(W)} wrong of {A} words, {len(W)} sentences', flush=True); os.environ.get('SHOW') and [print('   ', b) for b in bad]
