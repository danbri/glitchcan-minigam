"""V5 of RULES.txt: test sentences in the training texts, and the held-out errors with other code.   python3 pilot.py <texts.json> <labels.jsonl> <own label folder of mklabels.py>"""
import collections, json, os, re, subprocess, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/..'; sys.path.insert(0, R); T = json.load(open(sys.argv[1])); Q = {q['id']: q for q in map(json.loads, open(sys.argv[2]))}; W = lambda s: re.findall(r"[a-z']+", s.lower()); tr = [i for i in Q if i[0] == 'c']; he = [i for i in Q if i[0] == 'h']
import glob
test = {'held out': [T[i]['text'] for i in he], 'texts50 (T20, V, ten more)': list(json.load(open(R + '/texts50.json')).values()), 'clips k1 to p1': [s for t in json.load(open(R + '/sentences.json')).values() for s in re.split(r'(?<=[.?!]) ', t)], 'real.html and which': []}
idx = collections.defaultdict(set); B = {}
for i in tr:
    w = W(T[i]['text']); B[i] = collections.Counter(w)
    for x in set(w): idx[x].add(i)
near = set()
for n, L in test.items():
    same = 0; close = 0; ex = []
    for s in L:
        w = collections.Counter(W(s)); m = sum(w.values()); c = collections.Counter(j for x in w for j in idx[x] if len(idx[x]) < 3000); best = max(((sum((w & B[j]).values()) / max(m, sum(B[j].values())), j) for j, _ in c.most_common(300)), default=(0, None)); same += best[0] == 1
        if best[0] >= .8: close += 1; ex.append((s, T[best[1]]['text'])); near.add(best[1])
    print(f'{n}: {len(L)} sentences, same words in the training: {same}, 80 % or more: {close}', ex[:6])
v = {i: [] for i in he}
# errors again: own phone and pitch comparison, straight from say.mjs and the raw labels
json.dump({i: dict(phrases=T[i]['phrases']) for i in he}, open('/home/user/wt-diff-dl/kokoro/verify/h.json', 'w')); F = [a for a in sys.argv[4:]] or ['today=' + R + '/../../../data/prosody-man.json', 'pupil=' + R + '/pupil48.json']; subprocess.run(['node', R + '/say.mjs', '/home/user/wt-diff-dl/kokoro/verify/h.json', '/home/user/wt-diff-dl/kokoro/verify/ho.json', *F], check=True); O = json.load(open('/home/user/wt-diff-dl/kokoro/verify/ho.json')); VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
for n, o in O.items():
    a = []; b = []; g = []; lv = []
    for i in he:
        q = Q[i]; P = [z[0] for p in q['phrases'] for w in p['words'] for z in w['phones']]; d = np.log((np.array(o[i]['t1']) - o[i]['t0']) / (np.array(q['t1']) - q['t0'])); a.append(d); tt = (np.arange(len(q['hz'])) + .5) * q['step']; hz = np.array(q['hz']); ok = hz > 0; kn = np.array(o[i]['kn'])
        for k, p in enumerate(P):  # pitch: mean over the vowel, ours at the same share of the vowel
            if p not in VOW: continue
            z = (tt >= q['t0'][k]) & (tt < q['t1'][k]) & ok
            if z.sum() < 2: continue
            s = (tt[z] - q['t0'][k]) / (q['t1'][k] - q['t0'][k]); mine = np.interp(o[i]['t0'][k] + s * (o[i]['t1'][k] - o[i]['t0'][k]), kn[:, 0], kn[:, 1]); g.append(np.mean(mine - 12 * np.log2(hz[z] / 100)))
        l = [(4 * x, 4 * q['en'][s[0]]) for s, x in zip(o[i]['syl'], o[i]['lev']) if x is not None and s[0] >= 0 and q['en'][s[0]] is not None]; l = np.array(l); lv.append(np.mean(((l[:, 0] - l[:, 0].mean()) - (l[:, 1] - l[:, 1].mean())) ** 2))
    a = np.concatenate(a); g = np.array(g); print(f'{n}: length {np.std(a):.3f} ln, pitch of whole vowels {np.std(g):.2f} semitones, level {np.sqrt(np.mean(lv)):.2f} dB; mean length factor {np.exp(a.mean()):.2f}')
json.dump(sorted(near), open('/home/user/wt-diff-dl/kokoro/verify/near.json', 'w')); print(len(near), 'near copies in the training')
