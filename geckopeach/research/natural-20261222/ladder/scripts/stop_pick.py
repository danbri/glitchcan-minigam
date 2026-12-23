"""Word-final /p t k/ after a vowel and before a consonant, in all CMU ARCTIC prompts: python3 -I stop_pick.py <work> <parquet of one speaker>
-> <work>/stop/items.json (id, text) and <work>/stop/tok.json (id, stop, word, next word). All /p/, and as many /t/ and /k/ (random, seed 1)."""
import json, os, random, subprocess, sys
import pyarrow.parquet as pq
W, f = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__)); os.makedirs(W + '/stop', exist_ok=True)
t = pq.read_table(f, columns=['file', 'text']).to_pylist(); json.dump([r['text'] for r in t], open(W + '/stop/t.json', 'w'))
P = json.loads(subprocess.run(['node', H + '/../../../men-20261222/scripts/engine.mjs', 'phones', W + '/stop/t.json'], capture_output=True, text=True, check=True).stdout)
V = set('AA AE AH AX AO AW AY EH ER EY IH IY OW OY UH UW'.split()); T = {'P': [], 'T': [], 'K': []}
for r, p in zip(t, P):
    ws = [w for ph in p for w in ph['words']]
    if any(w['source'] != 'lexicon' for w in ws): continue
    n = 0
    for ph in p:
        w = ph['words']
        for j, (a, b) in enumerate(zip(w, w[1:])):
            q = a['phones']
            if len(q) > 1 and q[-1] in T and q[-2] in V and b['phones'][0] not in V and b['phones'][0] not in 'PTK W Y'.split(): T[q[-1]].append({'i': r['file'][-9:-4], 'wi': n + j, 'p': q[-1], 'v': q[-2], 'w': a['text'], 'n': b['text'], 'np': b['phones'][0]})
        n += len(w)
random.seed(1); k = len(T['P']); tok = T['P'] + random.sample(T['T'], k + 10) + random.sample(T['K'], min(len(T['K']), k + 10)); ids = {x['i'] for x in tok}
json.dump(tok, open(W + '/stop/tok.json', 'w')); json.dump([{'id': r['file'][-9:-4], 'text': r['text']} for r in t if r['file'][-9:-4] in ids], open(W + '/stop/items.json', 'w')); print(k, len(tok), len(ids))
