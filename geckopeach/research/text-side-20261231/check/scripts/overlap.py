"""Are texts new? Longest group of words that a text shares with any json, md, txt, js or html text of the repository and with given lists.   python3 overlap.py <texts.json> <folder or file> ..."""
import json, os, re, sys
W = lambda s: re.findall(r"[a-z']+", s.lower()); T = {i: W(t) for i, t in json.load(open(sys.argv[1])).items()}; me = os.path.realpath(sys.argv[1]); best = {i: (0, '', '') for i in T}
for d in sys.argv[2:]:
    for r, _, F in ([(os.path.dirname(d), 0, [os.path.basename(d)])] if os.path.isfile(d) else os.walk(d)):
        for f in F:
            p = f'{r}/{f}'
            if not f.endswith(('.json', '.md', '.txt', '.mjs', '.js', '.py', '.html')) or os.path.realpath(p) == me or os.path.getsize(p) > 3e8: continue
            w = W(open(p, errors='ignore').read())
            if len(w) < 4: continue
            for i, t in T.items():
                for n in range(best[i][0] + 1, len(t) + 1):
                    G = {tuple(t[k:k + n]) for k in range(len(t) - n + 1)}; a = {g[0] for g in G}; hit = next((tuple(w[k:k + n]) for k in range(len(w) - n + 1) if w[k] in a and tuple(w[k:k + n]) in G), None)
                    if not hit: break
                    best[i] = (n, ' '.join(hit), p[-70:])
for i, b in best.items(): print(i, len(T[i]), *b)
