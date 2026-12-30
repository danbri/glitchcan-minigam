"""Tables of levels.py: old and new form against the readers. python3 levelstab.py <folder of levels.py> <who.json> <our folder> <out.json>
For each kind and reader the middle value (3 examples or more), then middle, 10 and 90 % over the readers; ours in the same texts. Loud and weak single sounds: 95 % and 5 % of all single sounds of all readers."""
import glob, json, os, sys, numpy as np
from levels import person, E; from lay import ours, read
lev, who, our, out = sys.argv[1:]; W = json.load(open(who)); N = [f'{a/1000:g}' for a in E[:-1]] + ['loud']; SHOW = 'V: L R W Y M N NG V DH Z ZH JH B D+ D- G S SH CH F TH T+ T- K+ K- P+ P- HH'.split(); J = {}
def tab(R): 
    G = {}
    for k, i, n, d, *v in R['sounds']: G.setdefault(k, []).append(v)
    return {k: np.array(v) for k, v in G.items()}
def get(form):
    p = f'{lev}/our-{form}.json'
    if not os.path.exists(p):
        O = {}
        for f in sorted(glob.glob(f'{our}/{form}/*.wav')):
            i = os.path.basename(f)[:-4]
            if i[:2] != 'w_': O[i] = ours(f'{our}/{form}', i)
        A = {q: person({i: v for i, v in O.items() if (i[0] == 'q') == (q == 'q')}) for q in ('q', 'r')}; json.dump(A, open(p, 'w'))
    return json.load(open(p))
if __name__ == '__main__':
    for sex, forms in (('F', ('airhigh', 'airreal')), ('M', ('presenthigh', 'presentreal'))):
        for group, pre in (('VCTK half D', 'p'), ('LibriTTS', 'l')):
            R = {s: json.load(open(f'{lev}/{s}.json')) for s in W if W[s]['sex'] == sex and s[0] == pre and W[s]['half'] in 'DL'}; T = {s: tab(r) for s, r in R.items()}; m = 10 if pre == 'p' else 1; ok = [j for j in range(len(N)) if pre == 'p' or j < 10 or j == 13]; G = {}
            for k in SHOW:
                q = np.array([np.median(t[k][:, :14], 0) for t in T.values() if k in t and len(t[k]) >= 3])
                if len(q) >= 5: al = np.concatenate([t[k] for t in T.values() if k in t]); G[k] = [np.median(q, 0), np.quantile(q, .1, 0), np.quantile(q, .9, 0), np.quantile(al[:, 13], .95), np.quantile(al[:, 13], .05), len(q)]
            over = {h: [r['over'][h] for r in R.values()] for h in ('1000', '2000', '4000', '8000')}; print(f'\n=== {sex} {group}, {len(R)} readers ===')
            for f in forms:
                A = get(f); texts = {i for r in R.values() for i in r['texts']}; cnt = {}
                for r in R.values():
                    for i in r['texts']: cnt[i] = cnt.get(i, 0) + 1
                t = {}
                for k, i, n, d, *v in A['r']['sounds']:
                    if i in texts: t.setdefault(k, []).extend([v] * cnt[i])
                q = tab(A['q']); bad = 0; badh = 0; rows = {}
                print(f'{f}: ours less the middle reader (* outside 10-90 % and 3 dB)\n     ' + ''.join('%6s' % n for n in N) + '   my 40 texts: 95 % and 5 % against all single sounds')
                for k in SHOW:
                    if k not in G or k not in t: continue
                    m = np.median(np.array(t[k])[:, :14], 0); e = m - G[k][0]; b = [bool((m[j] > G[k][2][j] or m[j] < G[k][1][j]) and abs(e[j]) >= 3 and j in ok) for j in range(14)]; bad += int(sum(b[:13])); badh += int(sum(b[6:13])); u = q.get(k); ex = [round(float(np.quantile(u[:, 13], .95) - G[k][3]), 1), round(float(np.quantile(u[:, 13], .05) - G[k][4]), 1), len(u)] if u is not None else None
                    rows[k] = dict(diff=e.round(1).tolist(), out=[bool(x) for x in b], ends=ex); print('%-4s ' % k + ''.join('%6s' % (('%.0f%s' % (e[j], '*' if b[j] else '')) if j in ok else '-') for j in range(14)) + '   ' + str(ex))
                o = {h: round(float(A['r']['over'][h]), 1) for h in over}; print('values outside:', bad, '; 3 kHz and more:', badh, '; share of the power over 1, 2, 4, 8 kHz, dB: ours', o, 'readers', {h: [round(float(x), 1) for x in np.quantile(v, [.1, .5, .9])] for h, v in over.items()}); J[f'{group} {f}'] = dict(bad=bad, bad3k=badh, over=o, readers={h: np.quantile(v, [.1, .5, .9]).round(1).tolist() for h, v in over.items()}, rows=rows)
    json.dump(J, open(out, 'w'))
