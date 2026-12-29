"""One trial of forms on the choice texts against the goal.  python3 try.py <forms.json> <F or M> <goal.json> <folder with new-voice-away.*> <texts.json> <work folder> <forms ...>"""
import json, os, subprocess, sys, numpy as np; from measure import person, ours; from compare import table, SHOW, N, THIRD, slope
H = os.path.dirname(os.path.abspath(__file__)); forms, g, goal, data, texts, w, *F = sys.argv[1:]; G = json.load(open(goal))[g]; T = json.load(open(texts)); os.makedirs(w, exist_ok=True); ks = list(T); q = []
for f in F:
    for z in range(3): json.dump({k: T[k] for k in ks[z::3]}, open(f'{w}/t{z}.json', 'w'))
    q = [subprocess.Popen(['nice', 'node', H + '/../../high-sounds-20261229/scripts/say.mjs', forms, data, f'{w}/t{z}.json', w, 'breath', f], stdout=subprocess.PIPE, text=True) for z in range(3)]; o = [p.communicate()[0] for p in q]; assert not any(p.returncode for p in q); peak = max(float(l.split()[-1]) for l in o)
    r = person(ours(f'{w}/{f}'), False); json.dump(r, open(f'{w}/{f}.json', 'w')); t = table(r); print(f'\n{f}: ours less the goal; largest sample {peak}\n      n' + ''.join('%6s' % n for n in N))
    for k in SHOW:
        if k in t and k in G: print('%-3s %3d ' % (k, len(t[k])) + ''.join('%6.0f' % v for v in np.median(t[k], 0) - G[k]))
    e = np.array(r['long']) - G['long']; print('long', ' '.join('%g:%.0f' % a for a in zip(THIRD, e)), 'slope %.2f goal %.2f, mean size %.1f' % (slope(r['long']), slope(G['long']), np.abs(e[:-1]).mean()))
