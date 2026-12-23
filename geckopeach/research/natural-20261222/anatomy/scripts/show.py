"""show.py <work> <n> <tags...>: the source measures of each tag against the seven men (mean, SD, range)."""
import json, sys, os
R = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../../../men-20261222/reference.json'))['measures']
K = 'src.cpp src.hnr src.hnrhf src.jitter src.shimmer level.fall f0.fall f0.median f0.range src.h12 src.h12c src.h1a3 src.h1a3c tilt.1-4kHz band.mean.2.0-2.5 band.mean.3.0-3.5 band.mean.4.5-5.0 F1.mean F2.mean F3.mean B1.mean B2.mean stop.D.voicebar vot.K vot.T dur.V.str level.vowelSD'.split()
C = {t: json.load(open(f'{sys.argv[1]}/{t}/cmp.json')) for t in sys.argv[2:]}
print(f"{'measure':20s}{'men':>8s}{'SD':>7s}  " + ''.join(f'{t:>16s}' for t in C))
for k in K:
    r = R.get(k)
    if r: print(f"{k:20s}{r['mean']:8.3g}{r['sd']:7.2g}  " + ''.join(f"{c[k]['value']:9.3g} {c[k]['d']:+5.1f}{'  ' if 0 else ' '}" if k in c else ' ' * 16 for c in C.values()))
