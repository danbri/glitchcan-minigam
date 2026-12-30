"""Is the melody of our plan like that of the reader of the same sentence?   python3 like.py <plan.json> <rows prefix> <lines.jsonl> <forms ...>"""
import json, sys, numpy as np; from base import Table; from against import readers, lines, ours
O = json.load(open(sys.argv[1])); T = Table(sys.argv[2]); RD = readers(T, lines(sys.argv[3]))
for o in sys.argv[4:]:
    g = 'F' if o.startswith('woman') else 'M'; c = []; e = []; st = []
    for n in RD:
        if T.sex[n] != g: continue
        U = ours(O, o, RD[n])
        for a, b in zip(RD[n], U):
            x, y = np.nanmean(a['y'], 1), np.nanmean(b['y'], 1)
            if len(x) != len(y): continue
            k = np.isfinite(x) & np.isfinite(y)
            if k.sum() < 8: continue
            c.append(np.corrcoef(x[k], y[k])[0, 1]); s = k & (np.array(a['accent']) > 0)
            if s.sum() >= 4: st.append(np.corrcoef(x[s], y[s])[0, 1])
    print(f'{o:18s} {len(c)} sentences, r with the reader {np.mean(c):.3f} +- {np.std(c) / len(c) ** .5:.3f}; strong syllables only {np.nanmean(st):.3f}')
