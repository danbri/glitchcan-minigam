"""Tables for docs/geckopeach-reference-model-20261215.md from the FDTD results and the 1D peaks.

    python3 -I geckopeach/research/fdtd/compare.py geckopeach/research/fdtd
"""
import json
import math
import os
import sys

d = sys.argv[1]
tr = json.load(open(os.path.join(d, 'tracts.json')))


def load(name):
    p = os.path.join(d, name)
    return {r['arpa']: r for r in json.load(open(p))['results']} if os.path.exists(p) else {}


def first(pk, n, lo=150.0):
    """First n peaks above lo Hz (drops an F0-region ripple)."""
    return [p for p in pk if p['f'] >= lo][:n]


def fmt(pk, n=5, bw=True):
    return ' '.join(('%d/%d' % (p['f'], p['bw'])) if bw else '%d' % p['f'] for p in pk[:n])


def cents(a, b):
    return 1200 * math.log2(a / b)


tl = json.load(open(os.path.join(d, 'oned-tl.json'))) if os.path.exists(os.path.join(d, 'oned-tl.json')) else {}


def near(pk, f, tol=0.2):
    """The peak nearest to f within tol (fraction), or None."""
    best = min(pk, key=lambda p: abs(p['f'] - f), default=None)
    return best if best and abs(best['f'] - f) <= tol * f else None


def decompose(setname, axi):
    """Steps from the engine's 1D model to 3D, cents, per formant, matching the nearest peak:
    KL (transfer.js, lossless) -> TL open end (discretisation, lip reflection -1) -> TL piston load
    (radiation mass and resistance) -> 3D axisymmetric FDTD (near field at area changes)."""
    steps = {'TL open - KL': {}, 'TL piston - TL open': {}, '3D - TL piston': {}, '3D - KL': {}}
    for v in tr[setname]:
        a = axi.get(v['arpa'])
        t = tl.get('%s/%s' % (setname, v['arpa']))
        if not a or not t:
            continue
        for k, p in enumerate(first(v['oneD_ideal'], 4)):
            po = near(t['open'], p['f'])
            pb = near(t['baffle'], po['f']) if po else None
            p3 = near(a['peaks'], pb['f']) if pb else None
            if not (po and pb and p3):
                continue
            for name, x, y in (('TL open - KL', po, p), ('TL piston - TL open', pb, po), ('3D - TL piston', p3, pb), ('3D - KL', p3, p)):
                steps[name].setdefault(k, []).append(cents(x['f'], y['f']))
    print('\nSteps from the engine 1D to 3D (%s), mean cents (min, max), F1..F4:\n' % setname)
    print('| step | F1 | F2 | F3 | F4 |')
    print('|---|---|---|---|---|')
    for name, per in steps.items():
        cells = []
        for k in range(4):
            x = per.get(k, [])
            cells.append('%+.0f (%+.0f..%+.0f, n=%d)' % (sum(x) / len(x), min(x), max(x), len(x)) if x else '')
        print('| %s | %s |' % (name, ' | '.join(cells)))


for setname, files in (('story', ['results-story-axi.json', 'results-story-planar.json']), ('gecko', ['results-gecko-axi.json'])):
    axi = load(files[0])
    pla = load(files[1]) if len(files) > 1 else {}
    print('\n### %s\n' % setname)
    if setname == 'story':
        print('| vowel | Hillenbrand men F1-F3 | Story recorded | Story computed | 1D lossless F1-F5 (f/bw) | 3D axisymmetric F1-F5 (f/bw) | 2D planar F1-F3 |')
        print('|---|---|---|---|---|---|---|')
    else:
        print('| vowel | Hillenbrand men F1-F3 (training target) | 1D lossless F1-F5 (f/bw) | 1D engine losses F1-F4 bw | 3D axisymmetric F1-F5 (f/bw) |')
        print('|---|---|---|---|---|')
    dev = {k: [] for k in range(5)}
    for v in tr[setname]:
        a = axi.get(v['arpa'])
        if not a:
            continue
        o1 = first(v['oneD_ideal'], 5)
        o3 = first(a['peaks'], 5)
        for k in range(min(len(o1), len(o3))):
            dev[k].append(cents(o3[k]['f'], o1[k]['f']))
        h = ' '.join(str(x) for x in v['hill'][:3])
        if setname == 'story':
            pl = fmt(first(pla[v['arpa']]['peaks'], 3), 3, False) if v['arpa'] in pla else ''
            print('| %s | %s | %s | %s | %s | %s | %s |' % (v['arpa'], h, ' '.join(map(str, v['recorded'])),
                  ' '.join(map(str, v['computed'])), fmt(o1), fmt(o3), pl))
        else:
            eng = ' '.join(str(p['bw']) for p in first(v['oneD_engine'], 4))
            print('| %s | %s | %s | %s | %s |' % (v['arpa'], h, fmt(o1), eng, fmt(o3)))
    print('\nMean (and max |.|) shift 3D vs 1D, cents, per formant:',
          '; '.join('F%d %+.0f (%.0f, n=%d)' % (k + 1, sum(x) / len(x), max(abs(y) for y in x), len(x)) for k, x in dev.items() if x))
    decompose(setname, axi)
    if setname == 'story' and pla:
        dv = {k: [] for k in range(3)}
        for v in tr['story']:
            if v['arpa'] in pla:
                o1 = first(v['oneD_ideal'], 3)
                op = first(pla[v['arpa']]['peaks'], 3)
                for k in range(3):
                    dv[k].append(cents(op[k]['f'], o1[k]['f']))
        print('\nPlanar 2D (height = diameter) vs 1D, mean |cents|:', '; '.join('F%d %.0f' % (k + 1, sum(abs(y) for y in x) / len(x)) for k, x in dv.items()))
