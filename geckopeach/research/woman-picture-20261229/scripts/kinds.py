"""The usual level of each vowel of a teacher (dB against the sentence), as ../../text-20261229/scripts/own.py kinds, but from the files of speech.py.   python3 kinds.py <glob of pics-*.xz> <out.json>"""
import glob, json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../text-20261229/scripts'); from feat import loadpics, HALF, VOW
R = {}
for f in sorted(glob.glob(sys.argv[1])):
    for d in loadpics(f).values():
        en = np.array(d['en'], float); te = (np.arange(len(en)) + .5) * HALF; v = [(p, 4.343 * en[(te >= a) & (te < max(b, a + .0126))].mean()) for p, a, b in zip(d['p'], d['t0'], d['t1']) if p in VOW]
        if v: m = np.mean([x for _, x in v]); [R.setdefault(p, []).append(x - m) for p, x in v]
json.dump({p: round(float(np.mean(v)), 2) for p, v in sorted(R.items())}, open(sys.argv[2], 'w')); print(open(sys.argv[2]).read(), {p: len(v) for p, v in R.items()})
