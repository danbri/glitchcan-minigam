"""Test A3: melodies against ours; the four women together = the mean of their scores for each sentence.   python3 people-table.py <uq.json> <sd.json> <first form> <form,form> [women,women]"""
import json, os, sys, numpy as np
A, B = (json.load(open(f)) if os.path.exists(f) else {} for f in sys.argv[1:3]); o = sys.argv[3]; F = sys.argv[4].split(','); W = sys.argv[5].split(',') if len(sys.argv) > 5 else []
def f(d): return '%+.3f (%.3f) %d/%d' % (d.mean(), d.std(ddof=1) / len(d) ** .5, (d > 0).sum(), len(d))
print('| melody | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |')
def g(J, k, n, I): return np.array([np.mean([np.mean(J[m][i][k]) for m in (W if n == 'women' else [n])]) for i in I])
for n in F + (['women'] if W else []):
    r = []
    for J, k in ((A, 'u'), (A, 'q'), (B, 'u'), (B, 'q')):
        if o not in J or any(m not in J for m in (W if n == 'women' else [n])): r.append('-'); continue
        I = sorted(J[o]); r.append(f(g(J, k, n, I) - g(J, k, o, I)))
    print(f'| {n} | ' + ' | '.join(r) + ' |')
