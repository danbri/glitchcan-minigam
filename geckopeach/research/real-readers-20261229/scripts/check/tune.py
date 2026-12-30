"""Does each sentence have the same tune? The pitch of each sentence on 20 equal parts of its time (straight lines over gaps), less its middle: mean r between the sentences of one person; SD over the sentences of the fall at the end, of the width, of the place of the highest point.
  python3 tune.py <who.json> <folder of readers> <our folder> <out.json>"""
import json, sys, numpy as np, parselmouth; from scipy.signal import medfilt; from lay import *
def one(f):
    x, _ = read(f); x = sosfiltfilt(butter(4, 75, 'hp', fs=FS, output='sos'), x); p = parselmouth.Sound(x, FS).to_pitch_ac(time_step=.01, pitch_floor=65, pitch_ceiling=400).selected_array['frequency']; m = np.median(p[p > 0]); z = medfilt(p, 3); k = np.flatnonzero((z > m / 1.9) & (z < m * 1.9)); v = 12 * np.log2(z[k] / m); c = np.interp(np.linspace(k[0], k[-1], 20), k, v); return c - c.mean(), np.median(v[-15:]), v.std(), np.argmax(c) / 19
if __name__ == '__main__':
    who, rd, our, out = sys.argv[1:]; W = json.load(open(who)); L = readers(rd, W); T = {}
    for n, F in [(n, [f for i, f in L[n].items() if i[0] == 's']) for n in W if n[0] == 'p'] + [(n, [f'{our}/{n}/s{i:02d}.wav' for i in range(24)]) for n in ('airreal', 'presentreal')]:
        o = [one(f) for f in F]; c = np.corrcoef([a[0] for a in o]); T[n] = dict(same=c[np.triu_indices(len(o), 1)].mean(), end=np.std([a[1] for a in o]), width=np.std([a[2] for a in o]) / np.mean([a[2] for a in o]), top=np.std([a[3] for a in o]))
    for g, a in (('F', 'airreal'), ('M', 'presentreal')):
        for k in T[a]: v = np.array([T[n][k] for n in T if n in W and W[n]['sex'] == g]); print(g, len(v), k, 'ours %.2f | readers 5 %% %.2f middle %.2f 95 %% %.2f | place %.2f' % (T[a][k], *np.quantile(v, [.05, .5, .95]), (v < T[a][k]).mean()))
    json.dump({n: {k: round(float(z), 3) for k, z in v.items()} for n, v in T.items()}, open(out, 'w'))
