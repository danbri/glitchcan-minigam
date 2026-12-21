"""Timing structure per phone class: a CMU ARCTIC reference against engine times of the same texts, token by token.
  python3 -I rmeas.py <ref ann.json> <engine.json> [<engine2.json> ...] [--md]
<ref ann.json>: PocketSphinx phone times of the recordings with our phones (duration-20261216, cref.py + vowel-render.mjs
--annotate). <engine.json>: align.py output (PocketSphinx on the engine render, the same phones) or dur-plan.mjs output.
Per class: median ms on each side and the median per-token ratio engine/ref. Also: syllable rate (articulation rate,
pauses out, and speaking rate, pauses in), phrase-final lengthening (median final stressed vowel / median medial
stressed vowel, each side), pauses at phrase breaks, word durations (content, function).
Record: docs/geckopeach-rate-20261221.md.
"""
import json, sys, statistics as st
from collections import defaultdict

VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
STOP_VL = set('P T K'.split()); STOP_V = set('B D G'.split())
FRIC = set('F TH S SH V DH Z ZH HH CH JH'.split())
NAS = set('M N NG'.split()); LIQ = set('L R W Y'.split())

args = sys.argv[1:]
md = '--md' in args
args = [a for a in args if a != '--md']
ref = {r['id']: r for r in json.load(open(args[0]))}
engs = [{r['id']: r for r in json.load(open(f))} for f in args[1:]]
names = [f.split('/')[-1].replace('.json', '') for f in args[1:]]


def tokens(r):
    """(class list, duration s) per phone; plus pauses, words, syllables, phone time, total time."""
    ph = r['phones']
    out = []
    lastv = {}
    for k, s in enumerate(ph):
        if s['p'] in VOW: lastv[s['phrase']] = k
    for k, s in enumerate(ph):
        p = s['p']; d = s['t1'] - s['t0']
        cl = []
        fin = lastv.get(s['phrase']) is not None and k >= lastv[s['phrase']]
        if p in VOW:
            kind = 'function' if s['func'] else ('unstressed' if s['stress'] == 0 else 'stressed')
            pos = 'final' if k == lastv[s['phrase']] else 'medial'
            cl += ['V all', 'V %s %s' % (kind, pos), 'V %s' % kind]
        else:
            m = 'stop vl' if p in STOP_VL else 'stop vd' if p in STOP_V else 'fric' if p in FRIC else 'nasal' if p in NAS else 'liquid/glide'
            onset = k + 1 < len(ph) and ph[k + 1]['p'] in VOW and ph[k + 1]['wi'] == s['wi']
            cl += ['C all', 'C ' + m, 'C %s %s' % ('onset' if onset else 'coda', m)]
            cl.append('C phrase-final' if fin else 'C medial')
        out.append((k, cl, d))
    return out


def pauses(r):
    ph = r['phones']; br, inner = [], []
    for a, b in zip(ph, ph[1:]):
        g = b['t0'] - a['t1']
        if b['phrase'] != a['phrase']: br.append(g)
        elif g > 0.03 and b['wi'] != a['wi']: inner.append(g)
    return br, inner


def words(r):
    w = defaultdict(float); f = {}
    for s in r['phones']:
        key = (s['phrase'], s['wi']); w[key] += s['t1'] - s['t0']; f[key] = s['func']
    return w, f


def rates(r):
    ph = r['phones']
    nsyl = sum(1 for s in ph if s['p'] in VOW)
    phone_t = sum(s['t1'] - s['t0'] for s in ph)
    total = ph[-1]['t1'] - ph[0]['t0']
    return nsyl, phone_t, total


def summary(E):
    """per class: lists of (ref d, eng d)"""
    C = defaultdict(list); W = defaultdict(list); P = defaultdict(list); R = [0, 0, 0, 0, 0]
    for i, r in ref.items():
        e = E.get(i)
        if not e or [x['p'] for x in e['phones']] != [x['p'] for x in r['phones']]: continue
        tr, te = tokens(r), tokens(e)
        for (k, cl, dr), (_, _, de) in zip(tr, te):
            for c in cl: C[c].append((dr, de))
        for side, x in (('ref', r), ('eng', e)):
            br, inner = pauses(x)
            P[side + ' break'] += br; P[side + ' inner'] += inner
        wr, fr = words(r); we, _ = words(e)
        for key in wr:
            W['function' if fr[key] else 'content'].append((wr[key], we[key]))
        a, b, c = rates(r); _, b2, c2 = rates(e)
        R[0] += a; R[1] += b; R[2] += c; R[3] += b2; R[4] += c2
    return C, W, P, R


def med(x): return st.median(x) if x else float('nan')


ORDER = ['V all', 'V stressed medial', 'V stressed final', 'V unstressed medial', 'V unstressed final', 'V function medial',
         'V function final', 'C all', 'C stop vl', 'C stop vd', 'C fric', 'C nasal', 'C liquid/glide', 'C onset stop vl',
         'C coda stop vl', 'C onset stop vd', 'C coda stop vd', 'C onset fric', 'C coda fric', 'C onset nasal', 'C coda nasal',
         'C onset liquid/glide', 'C coda liquid/glide', 'C medial', 'C phrase-final']
res = [summary(E) for E in engs]
sep = ' | ' if md else '  '
hdr = ['class', 'n', 'ref ms'] + sum([[n + ' ms', 'ratio'] for n in names], [])
print(('| ' if md else '') + sep.join(hdr) + (' |' if md else ''))
if md: print('|' + '---|' * len(hdr))
for c in ORDER:
    row = None
    for C, W, P, R in res:
        x = C.get(c, [])
        if row is None: row = [c, str(len(x)), '%.0f' % (1000 * med([a for a, b in x]))]
        row += ['%.0f' % (1000 * med([b for a, b in x])), '%.2f' % med([b / a for a, b in x if a > 0])]
    print(('| ' if md else '') + sep.join(row) + (' |' if md else ''))
for c in ['content', 'function']:
    row = None
    for C, W, P, R in res:
        x = W[c]
        if row is None: row = ['word ' + c, str(len(x)), '%.0f' % (1000 * med([a for a, b in x]))]
        row += ['%.0f' % (1000 * med([b for a, b in x])), '%.2f' % med([b / a for a, b in x if a > 0])]
    print(('| ' if md else '') + sep.join(row) + (' |' if md else ''))
print()
for n, (C, W, P, R) in zip(names, res):
    fs = lambda C: med([a for a, b in C['V stressed final']]) / med([a for a, b in C['V stressed medial']])
    fe = med([b for a, b in C['V stressed final']]) / med([b for a, b in C['V stressed medial']])
    su = med([a for a, b in C['V unstressed medial']] + [a for a, b in C['V function medial']]) / med([a for a, b in C['V stressed medial']])
    se = med([b for a, b in C['V unstressed medial']] + [b for a, b in C['V function medial']]) / med([b for a, b in C['V stressed medial']])
    print('%s: syllables %d; articulation rate (pauses out) ref %.2f eng %.2f syl/s; speaking rate ref %.2f eng %.2f syl/s' % (
        n, R[0], R[0] / R[1], R[0] / R[3], R[0] / R[2], R[0] / R[4]))
    print('  final lengthening (final / medial stressed vowel): ref %.2f eng %.2f; weak / stressed vowel (medial): ref %.2f eng %.2f' % (fs(C), fe, su, se))
    print('  pauses at phrase breaks: ref n %d median %.0f ms, eng n %d median %.0f ms; word-internal gaps > 30 ms: ref %d eng %d' % (
        len(P['ref break']), 1000 * med(P['ref break']), len(P['eng break']), 1000 * med(P['eng break']), len(P['ref inner']), len(P['eng inner'])))
