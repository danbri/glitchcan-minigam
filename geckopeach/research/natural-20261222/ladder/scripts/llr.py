"""Letter test: how much more probable is "p" than "t" as the last sound of the word?  python3 llr.py <work> <judge> <out.jsonl>
log P(text with p | sound) - log P(text with t | sound), CTC judge without a language model (tools/ctcloss.py). > 0: heard as /p/."""
import json, os, re, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../../../tools']
import ctcloss
from ctcloss import *
W, jn, out = sys.argv[1:4]; L = Loss(jn, 1); done = {(r.get('s'), r['i'], r.get('w')) for r in map(json.loads, open(out))} if os.path.exists(out) else set(); f = open(out, 'a')
def two(path, tp, tt):
    z = L.logits(read16k(path)); lp = log_softmax(z); b = L.j.blank; r = []
    for t in (tp, tt):
        k = [L.stoi[c] for c in ctc_text(t)]; r.append(-np.logaddexp(-ctc_nll(lp, k, b), -ctc_nll(lp, k + [L.stoi['|']], b)))
    return float(r[1] - r[0]), L.greedy(z)
def swap(text, k, a, b):
    """last letter a of word number k (counted as the engine counts words) replaced by b."""
    w = [m for m in re.finditer(r"[A-Za-z']+", text)][k]; s = w.group(); i = s.lower().rfind(a)
    return None if i < 0 else text[:w.start() + i] + b + text[w.start() + i + 1:]
if len(sys.argv) > 4:  # llr.py <work> <judge> <out> ipvar
    for it in json.load(open(W + '/ipvar/items.json')):
        if (None, it['id'], None) in done: continue
        v, h = two(f"{W}/ipvar/{it['id']}.wav", *[it['text'].replace(it['word'], w) for w in it['pair'].split('/')]); f.write(json.dumps({'set': 'ipvar', 'j': jn, 'i': it['id'], 'v': it['v'], 'c': it['true'], 'ctx': it['ctx'], 'llr': v, 'hyp': h}) + '\n'); f.flush()
    print('DONE'); sys.exit()
tok = json.load(open(W + '/stop/tok.json')); T = {r['id']: r['text'] for r in json.load(open(W + '/stop/items.json'))}
for it in json.load(open(W + '/pairs/items.json')):
    tp = it['text'].replace(it['word'], it['pair'].split('/')[0]); tt = it['text'].replace(it['word'], it['pair'].split('/')[1])
    if (None, it['id'], None) in done: continue
    v, h = two(f"{W}/pairs/{it['id']}.wav", tp, tt); f.write(json.dumps({'set': 'pair', 'j': jn, 'i': it['id'], 'ctx': it['ctx'], 'c': it['true'] * 2, 'llr': v, 'hyp': h}) + '\n')
    if it['true'] == 'p':
        for q in ('pt', 'tp'):
            p = f"{W}/pairs/spl/{it['id'][:-2]}-{q}.wav"
            if os.path.exists(p): v, h = two(p, tp, tt); f.write(json.dumps({'set': 'pair', 'j': jn, 'i': it['id'][:-2] + '-' + q, 'ctx': it['ctx'], 'c': q, 'llr': v, 'hyp': h}) + '\n')
    f.flush()
print('pairs', flush=True)
# without "Philip" (the word gives the letter away); 26 of the /t/
for z in [z for z in tok if z['p'] == 'P' and z['w'].lower() != 'philip'] + [z for z in tok if z['p'] == 'T'][:26]:
    a, b = ('p', 't') if z['p'] == 'P' else ('t', 'p'); t = T[z['i']]; ws = re.findall(r"[A-Za-z']+", t)
    if z['wi'] >= len(ws) or ws[z['wi']].lower() != z['w'].lower(): continue
    u = swap(t, z['wi'], a, b)
    if u is None: continue
    for s in ('bdl', 'rms', 'aew', 'jmk', 'eng'):
        p = f"{W}/stop/{s}/{z['i']}.wav"
        if not os.path.exists(p) or (s, z['i'], z['w']) in done: continue
        v, h = two(p, *((t, u) if z['p'] == 'P' else (u, t))); f.write(json.dumps({'set': 'arctic', 'j': jn, 's': s, 'i': z['i'], 'p': z['p'], 'w': z['w'], 'n': z['n'], 'np': z['np'], 'llr': v}) + '\n'); f.flush()
print('DONE')
