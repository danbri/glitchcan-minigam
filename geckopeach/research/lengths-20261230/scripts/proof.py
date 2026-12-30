"""Can the aligner see errors of a known size in the lengths of our own voice?   python3 proof.py <texts.json> <folder of say.mjs: name/id.wav, .json> <folder with the readers of the same ids, 16 kHz wav> <collected .pkl of the readers> <kokoro folder: voice/id.wav, .json> <out.json>    tool: TOOL = mfa or ps; FRAMES as in collect.py"""
import glob, json, os, pickle, subprocess, sys, tempfile, numpy as np, librosa, warnings; warnings.simplefilter('ignore')
from multiprocessing import Pool; from align import align
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../real-rhythm-20261230/scripts'); TOOL = os.environ.get('TOOL', 'mfa'); texts, ours, rdir, pk, kdir, out = sys.argv[1:7]; T = json.load(open(texts)); I = list(T)
Q = {r['id']: r for f in sorted(glob.glob(pk)) for r in pickle.load(open(f, 'rb')) if r['id'] in T}; W = {i: [w['phones'] for q in Q[i]['phrases'] for w in q['words']] for i in I}; R = {}
def ps(a):
    import borders; k, f, w = a; y, _ = librosa.load(f, sr=48000); b = borders.sphinx(y, [[p for p, _ in v] for v in w]); return k, b
def borders_of(name, files):
    """name -> {id: b}"""
    F = {i: f for i, f in files.items() if os.path.exists(f)}
    if TOOL == 'ps':
        with Pool(2) as p: return {k: np.array(b) for k, b in p.map(ps, [(i, f, W[i]) for i, f in F.items()]) if b}
    from collect import tool; return tool([dict(spk=name if name else Q[i]['reader'], id=i, y=librosa.load(f, sr=16000)[0], words=W[i]) for i, f in F.items()])
def ln(b): return np.log(np.maximum(.01, b[:, 1] - b[:, 0]))
J = {i: json.load(open(f'{ours}/woman8/{i}.json')) for i in I}; G = {}
for i in I: # groups, from the plan of the woman; last = last syllable of the sentence (the pauses of the forms differ)
    n = len(J[i]); q = J[i]; e = q[-1]['s']; f = lambda g: np.array([g(x) for x in q], bool); G[i] = dict(strong=f(lambda x: x['r'] == 1 and x['ac']), weak=f(lambda x: x['r'] == 1 and not x['st']), before=f(lambda x: x['r'] == 0), after=f(lambda x: x['r'] == 2), last=f(lambda x: x['s'] == e)); assert n == sum(map(len, W[i]))
names = sorted(os.path.basename(d.rstrip('/')) for d in glob.glob(ours + '/*/')); names = [n for n in names if TOOL == 'mfa' or '~' not in n or n.split('~')[1] in ('strong1.1', 'strong1.2', 'weak1.2', 'after1.2', 'chance0.1', 'chance0.2', 'chance0.35', 'equal')]; true = {n: {i: np.array([[q['t0'], q['t1']] for q in json.load(open(f'{ours}/{n}/{i}.json'))]) for i in I if os.path.exists(f'{ours}/{n}/{i}.json')} for n in names}; B = {n: borders_of(n, {i: f'{ours}/{n}/{i}.wav' for i in I}) for n in names}
for k in sorted(glob.glob(kdir + '/*/')):
    n = os.path.basename(k.rstrip('/')); true[n] = {i: np.array([[q['t0'], q['t1']] for q in json.load(open(f'{k}{i}.json'))]) for i in I if os.path.exists(f'{k}{i}.json')}; B[n] = borders_of(n, {i: f'{k}{i}.wav' for i in I})
t = tempfile.mkdtemp(); [subprocess.run(['espeak-ng', '-v', 'en-us', '-w', f'{t}/{i}.wav', T[i]]) for i in I]; B['espeak'] = borders_of('espeak', {i: f'{t}/{i}.wav' for i in I}); RB = borders_of(None, {i: f'{rdir}/{i}.wav' for i in I}); O = dict(tool=TOOL, sentences=len(I), voices={}, groups={}, r={})
print('missing', {n: len(I) - len(v) for n, v in B.items() if len(v) < len(I)}, 'readers', len(I) - len(RB)); rel = lambda v: v - v.mean()
print('\nA. one voice against its own times'); E = {}
for n in true:
    if '~' in n: continue
    K = [i for i in I if i in B[n] and i in true[n] and len(B[n][i]) == len(true[n][i])]; e = {i: ln(B[n][i]) - ln(true[n][i]) for i in K}; a = np.concatenate(list(e.values())); b = np.concatenate([(B[n][i] - true[n][i]).ravel() for i in K]); m = np.median(b); g = {k: float(np.concatenate([e[i][G[i][k]] for i in K]).mean() - a.mean()) for k in G[I[0]]}; E[n] = g; O['voices'][n] = dict(shift_ms=1e3 * m, middle_ms=float(1e3 * np.median(np.abs(b - m))), over30=float(100 * np.mean(np.abs(b - m) > .03)), sd=float(a.std()), robust=float(1.4826 * np.median(np.abs(a - np.median(a)))), over35=float(100 * np.mean(np.abs(a - a.mean()) > .3)), mean=float(a.mean()), groups=g)
    print(f'{n:12s} {len(K)} shift {1e3 * m:5.1f} ms, middle error {1e3 * np.median(np.abs(b - m)):4.1f} ms, over 30 ms {100 * np.mean(np.abs(b - m) > .03):4.1f} %; one length: SD {a.std():.3f} ln (from the middle: {O["voices"][n]["robust"]:.3f}), over 35 %: {O["voices"][n]["over35"]:.0f} %, mean {a.mean():+.3f}; groups ' + ' '.join(f'{k} {v:+.3f}' for k, v in g.items()))
print('E. largest difference between two voices:', {k: round(max(v[k] for v in E.values()) - min(v[k] for v in E.values()), 3) for k in G[I[0]]}); O['between'] = {k: max(v[k] for v in E.values()) - min(v[k] for v in E.values()) for k in G[I[0]]}
print('\nB. one group is longer: measured change / true change (mean ln), standard error')
for n in B:
    if '~' not in n or n.split('~')[1][:5] in ('chanc', 'equal'): continue
    v, c = n.split('~'); k = c.rstrip('0123456789.'); D = []; tr = []; other = []
    for i in I:
        if i in B[n] and i in B[v] and G[i][k].any(): d = ln(B[n][i]) - ln(B[v][i]); D.append(d[G[i][k]].mean()); other.append(d[~G[i][k]].mean()); tr.append((ln(true[n][i]) - ln(true[v][i]))[G[i][k]].mean())
    q = np.mean(D), np.std(D) / len(D) ** .5, np.mean(tr); O['groups'][n] = [*map(float, q), float(np.mean(other))]; print(f'{n:20s} true {q[2]:+.3f} measured {q[0]:+.3f} +- {q[1]:.3f}   ratio {q[0] / q[2]:.2f}   others {np.mean(other):+.3f}')
print('\nC. r with the reader of the same sentence'); base = {}
for n in B:
    c = {i: np.corrcoef(rel(ln(B[n][i])), rel(ln(RB[i])))[0, 1] for i in I if i in B[n] and i in RB}; base[n] = c; v = n.split('~')[0]; d = [c[i] - base[v][i] for i in c if v in base and i in base[v]]; a = np.mean(list(c.values())); O['r'][n] = [float(a), float(np.mean(d)) if d else None, float(np.std(d) / len(d) ** .5) if d else None]
    if '~' not in n or n.split('~')[1][:5] in ('chanc', 'equal'): print(f'{n:20s} r {a:.3f}   change {np.mean(d) if d else 0:+.3f} +- {np.std(d) / max(1, len(d)) ** .5:.3f}')
json.dump(O, open(out, 'w'), indent=0)
