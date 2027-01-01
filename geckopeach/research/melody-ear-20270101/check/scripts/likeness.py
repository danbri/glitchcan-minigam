"""python3 likeness.py <out of say.mjs> <page folder> <folder for wav>: likeness with each of the ten readers, three speaker models; also one real reader against the others, for the scale"""
import json, os, subprocess, sys; sys.path.insert(0, '/home/user/wt-mear/geckopeach/research/natural-20261222/speakers'); from likeness import vec, X; from lib import *
d, page, tmp = sys.argv[1:]; R = {r: np.load(REAL + r + '/vec.npz') for r in TEN}; u = lambda V: (m := np.mean(V, 0)) / np.linalg.norm(m); C = {(r, k): u(R[r][k]) for r in TEN for k in X}; IDS = sorted(f[:-4] for f in os.listdir(f'{d}/wT48/5'))
def show(n, V): print(n, len(V), 'clips |', ' | '.join('%s %s %.3f' % (k, *max(((r, float(u([v[k] for v in V]) @ C[r, k])) for r in TEN), key=lambda q: q[1])) for k in X), flush=True)
for p in 'wm':
    for f in 'TMR': show(p + f, [vec(f'{d}/{p}{f}48/5/{i}.wav') for i in IDS])
Q = json.load(open(page + '/key.json'))['questions']; G = {}
for q in Q:
    for a in 'ABC': o = f"{tmp}/{q['question']}{a}.wav"; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f"{page}/clips/q{q['question']}-{a.lower()}.mp3", o], check=True); G.setdefault(q['person'][0] + q[a], []).append(vec(o))
for k, v in sorted(G.items()): show('page ' + k, v)
print('two different readers, highest:', {k: round(max(float(C[a, k] @ C[b, k]) for a in TEN for b in TEN if a < b), 2) for k in X})
