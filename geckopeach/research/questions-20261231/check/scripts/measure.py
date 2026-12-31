"""Ends of our sentences.   python3 measure.py <folder of say.mjs> <out.json>    -> { person: { "id" or "id.sentence": mean over the noises of ends() } }"""
import glob, json, os, sys, numpy as np, soundfile as sf; from pitch import ends
d, out = sys.argv[1:3]; R = {}
for j in sorted(glob.glob(d + '/*.json')):
    p = os.path.basename(j)[:-5]; J = json.load(open(j)); R[p] = {}
    for i, q in J.items():
        for k, s in enumerate(q['sentences']):
            L = []
            for f in glob.glob(f'{d}/{p}/*/{i}.wav'): x, fs = sf.read(f); L.append(ends(x[int(max(0, s['at'] - .02) * fs):int((s['to'] + .1) * fs)], fs, p[:3] == 'wom'))
            L = [l for l in L if l]; y = [v for _, v in s['points']]
            if L: R[p][i if len(q['sentences']) == 1 else f'{i}.{k + 1}'] = dict({a: float(np.mean([l[a] for l in L])) for a in L[0]}, last=s['last'], pup=y[-1] - min(y[-8:]), pend=y[-1] - float(np.median(y)), spread=float(np.ptp([l['up'] for l in L])))
json.dump(R, open(out, 'w'))
