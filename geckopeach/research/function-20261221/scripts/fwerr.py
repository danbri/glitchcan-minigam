"""Function-word errors of the judges: per function word, how often each judge deletes it, substitutes it (and by
what), and which words the judges insert. Word-level Levenshtein alignment of normalised reference and hypothesis.
  REPO=<repo> python3 -I fwerr.py <run dir> [<run dir B>] [--voices man] [--judges a,b] [--json out.json]
With two dirs: the counts of A and B side by side (B - A). Run dirs: largeset-style (manifest.json, hyp-<judge>.json).
Record: docs/geckopeach-function-20261221.md. Skill: geckopeach, "Function words".
"""
import sys, os, json, collections, argparse
R = os.environ.get('REPO', os.getcwd()); sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
ap = argparse.ArgumentParser(); ap.add_argument('dirs', nargs='+'); ap.add_argument('--voices', default='man')
ap.add_argument('--judges', default='whisper-small,parakeet-tdt,moonshine-base,hubert-large'); ap.add_argument('--json')
ap.add_argument('--top', type=int, default=16)
a = ap.parse_args()
FW = set('a an the and but or nor that than his her your him them us at for from of to as some there can could have has had '
         'shall should must do does am are was were is it its in on by with be been will would we he she they i you my our '
         'their this these those not no so if up out off into onto'.split())

def ops(r, h):
    n, m = len(r), len(h); D = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1): D[i][0] = i
    for j in range(m+1): D[0][j] = j
    for i in range(1, n+1):
        for j in range(1, m+1): D[i][j] = min(D[i-1][j]+1, D[i][j-1]+1, D[i-1][j-1]+(r[i-1] != h[j-1]))
    st = ['ok']*n; sub = [None]*n; ins = []; i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0 and D[i][j] == D[i-1][j-1] + (r[i-1] != h[j-1]):
            if r[i-1] != h[j-1]: st[i-1] = 'sub'; sub[i-1] = h[j-1]
            i -= 1; j -= 1
        elif i > 0 and D[i][j] == D[i-1][j]+1: st[i-1] = 'del'; i -= 1
        else: ins.append((i, h[j-1])); j -= 1   # inserted before ref index i
    return st, sub, ins

def count(d):
    M = json.load(open(os.path.join(d, 'manifest.json'))); S = M['sentences']
    W = collections.defaultdict(lambda: {'n': 0, 'del': 0, 'sub': 0, 'by': collections.Counter(), 'nextbad': 0})
    INS = collections.Counter(); cells = {}; tot = {'fw': [0, 0], 'cw': [0, 0]}
    for jn in a.judges.split(','):
        p = os.path.join(d, f'hyp-{jn}.json')
        if not os.path.exists(p): continue
        H = json.load(open(p))
        for v in a.voices.split(','):
            if v not in H: continue
            for c, hs in H[v].items():
                k = f'{jn}/{c}'; ce = cells.setdefault(k, {'fw': [0, 0], 'cw': [0, 0]})
                for s, h in zip(S, hs):
                    r = normalise(s); st, sub, ins = ops(r, normalise(h))
                    for _, w in ins: INS[w] += 1
                    for i, w in enumerate(r):
                        g = 'fw' if w in FW else 'cw'
                        for t in (tot, ce): t[g][0] += st[i] != 'ok'; t[g][1] += 1
                        if g != 'fw': continue
                        e = W[w]; e['n'] += 1
                        if st[i] == 'del': e['del'] += 1
                        if st[i] == 'sub': e['sub'] += 1; e['by'][sub[i]] += 1
                        if st[i] != 'ok' and i + 1 < len(r) and st[i+1] != 'ok': e['nextbad'] += 1
    return W, INS, cells, tot

res = [count(d) for d in a.dirs]
pc = lambda t: 100*t[0]/max(1, t[1])
for d, (W, INS, cells, tot) in zip(a.dirs, res):
    print(f"== {os.path.basename(d.rstrip('/'))} voices {a.voices}: function words missed {pc(tot['fw']):.1f}% ({tot['fw'][0]}/{tot['fw'][1]}), content {pc(tot['cw']):.1f}% ({tot['cw'][0]}/{tot['cw'][1]})")
    print('   ' + '  '.join(f"{k} {pc(v['fw']):.1f}/{pc(v['cw']):.1f}" for k, v in cells.items()))
W0 = res[0][0]
print(f"{'word':6s} {'n':>5s} {'miss%':>6s} {'del':>4s} {'sub':>4s} {'+next':>5s}  substituted by (top)" + ('   | B: miss% del sub' if len(res) > 1 else ''))
for w in sorted(W0, key=lambda w: -(W0[w]['del'] + W0[w]['sub']))[:a.top]:
    e = W0[w]; m = e['del'] + e['sub']
    line = f"{w:6s} {e['n']:5d} {100*m/e['n']:6.1f} {e['del']:4d} {e['sub']:4d} {e['nextbad']:5d}  " + ', '.join(f'{x} {c}' for x, c in e['by'].most_common(5))
    if len(res) > 1:
        f = res[1][0][w]; mb = f['del'] + f['sub']
        line += f"   | {100*mb/max(1,f['n']):5.1f} {f['del']:4d} {f['sub']:4d} ({mb-m:+d})"
    print(line)
print('inserted words (top): ' + ', '.join(f'{x} {c}' for x, c in res[0][1].most_common(12)) + f"  total {sum(res[0][1].values())}")
if len(res) > 1: print('B inserted (top): ' + ', '.join(f'{x} {c}' for x, c in res[1][1].most_common(12)) + f"  total {sum(res[1][1].values())}")
if a.json:
    json.dump([{'dir': d, 'words': {w: {**e, 'by': dict(e['by'])} for w, e in W.items()}, 'inserted': dict(I), 'cells': c, 'total': t}
               for d, (W, I, c, t) in zip(a.dirs, res)], open(a.json, 'w'), indent=0)
