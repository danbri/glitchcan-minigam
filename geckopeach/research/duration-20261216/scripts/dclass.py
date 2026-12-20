"""Vowel and liquid durations per class, a CMU ARCTIC reference against engine times of the same texts, token by token.
  python3 -I dclass.py <ref ann.json> <engine.json> [<engine2.json> ...] [--min 8]
<ref ann.json>: vowel-render.mjs --annotate output (PocketSphinx phone times of the recording, our phones).
<engine.json>: dur-plan.mjs output (planner times) or align.py output (PocketSphinx times of the engine render).
The phone lists are the same (one annotation), so each class gives the median duration on both sides, the median of
the per-token ratio engine/ref, and the class's share of the total vowel-time gap. Rate: syllables per second of
phone time (pauses out). Record: docs/geckopeach-duration-20261216.md.
"""
import json, sys, statistics as st
from collections import defaultdict

VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
LAX = set('IH EH UH AH AX'.split())
TENSE = set('IY EY AA AO OW UW ER AE'.split())
DIPH = set('AY AW OY'.split())
VLESS = set('P T K F TH S SH CH HH'.split())
VOICED_OBS = set('B D G V DH Z ZH JH'.split())
NAS = set('M N NG'.split())

args = [a for a in sys.argv[1:]]
mn = 8
if '--min' in args:
    i = args.index('--min'); mn = int(args[i + 1]); del args[i:i + 2]
ref = {r['id']: r for r in json.load(open(args[0]))}
engs = [{r['id']: r for r in json.load(open(f))} for f in args[1:]]


def word_info(ph):
    # syllables per word and index of the syllable in the word
    out = [None] * len(ph)
    i = 0
    while i < len(ph):
        j = i
        while j < len(ph) and ph[j]['wi'] == ph[i]['wi'] and ph[j]['phrase'] == ph[i]['phrase']:
            j += 1
        vs = [k for k in range(i, j) if ph[k]['p'] in VOW]
        for k in range(i, j):
            out[k] = (len(vs), vs.index(k) if k in vs else None, len(vs) and vs[-1] == k)
        i = j
    return out


def classes(ph, k, wi):
    s = ph[k]
    p = s['p']
    cl = []
    if p in VOW:
        kind = 'F' if s['func'] else ('U' if s['stress'] == 0 else 'S')
        cl.append('all')
        cl.append(kind)
        fin = 'final' if s['final'] else 'medial'
        cl.append(kind + ' ' + fin)
        if kind == 'S':
            vt = 'lax' if p in LAX else 'diph' if p in DIPH else 'tense'
            cl.append('S ' + fin + ' ' + vt)
            nxt = ph[k + 1]['p'] if k + 1 < len(ph) else None
            same = s['nextSameWord']
            if nxt is None or not same:
                ctx = 'open (word end)'
            elif nxt in VLESS:
                ctx = 'voiceless obstruent'
            elif nxt in VOICED_OBS:
                ctx = 'voiced obstruent'
            elif nxt in NAS:
                ctx = 'nasal'
            elif nxt == 'L':
                ctx = '/l/'
            elif nxt == 'R':
                ctx = '/r/'
            elif nxt in VOW:
                ctx = 'vowel'
            else:
                ctx = 'other ' + nxt
            cl.append('S ' + fin + ' before ' + ctx)
            nsyl, idx, last = wi[k]
            cl.append('S %s word %s syl' % (fin, '1' if nsyl == 1 else '2' if nsyl == 2 else '3+'))
            if nsyl > 1:
                cl.append('S %s %s syllable of word' % (fin, 'last' if last else 'non-last'))
            cl.append('S ' + fin + ' ' + p)
        if kind != 'S':
            cl.append(kind + ' ' + fin + ' ' + ('lax' if p in LAX else 'other'))
    elif p in ('L', 'R'):
        pos = 'onset' if (k + 1 < len(ph) and ph[k + 1]['p'] in VOW and ph[k + 1]['wi'] == s['wi']) else 'coda'
        cl.append('/' + p.lower() + '/ ' + pos)
    elif p in NAS:
        cl.append('nasal')
    elif p in VLESS or p in VOICED_OBS:
        cl.append('obstruent')
    else:
        cl.append('glide ' + p)
    return cl


data = defaultdict(lambda: [[] for _ in range(1 + 2 * len(engs))])
rate = [[0, 0] for _ in range(1 + len(engs))]
order = []
for rid, r in ref.items():
    if any(rid not in e for e in engs):
        continue
    ph = r['phones']
    eph = [e[rid]['phones'] for e in engs]
    if any(len(x) != len(ph) for x in eph):
        continue
    wi = word_info(ph)
    for side, P in enumerate([ph] + eph):
        rate[side][0] += sum(1 for s in P if s['p'] in VOW)
        rate[side][1] += sum(s['t1'] - s['t0'] for s in P)
    for k, s in enumerate(ph):
        d0 = (s['t1'] - s['t0']) * 1000
        for c in classes(ph, k, wi):
            if c not in data:
                order.append(c)
            row = data[c]
            row[0].append(d0)
            for j, P in enumerate(eph):
                d = (P[k]['t1'] - P[k]['t0']) * 1000
                row[1 + 2 * j].append(d)
                row[2 + 2 * j].append(d / max(d0, 1))

tot = {j: sum(sum(e) - sum(data['all'][0]) for e in [data['all'][1 + 2 * j]]) for j in range(len(engs))}
print('rate, syllables/s of phone time: ref %.2f' % (rate[0][0] / rate[0][1]) + ''.join(
    ', eng%d %.2f' % (j + 1, rate[j + 1][0] / rate[j + 1][1]) for j in range(len(engs))))
hdr = '| class | n | ref ms |' + ''.join(' eng%d ms | ratio%d | gap share%d |' % (j + 1, j + 1, j + 1) for j in range(len(engs)))
print(hdr)
print('|' + '---|' * (3 + 3 * len(engs)))
for c in sorted(order, key=lambda c: (c.split(' ')[0] not in ('all',), c)):
    row = data[c]
    n = len(row[0])
    if n < mn:
        continue
    line = '| %s | %d | %.0f |' % (c, n, st.median(row[0]))
    for j in range(len(engs)):
        gap = sum(row[1 + 2 * j]) - sum(row[0])
        share = gap / tot[j] if c[0] not in '/no' and c not in ('nasal', 'obstruent') and not c.startswith('glide') else float('nan')
        line += ' %.0f | %.2f | %s |' % (st.median(row[1 + 2 * j]), st.median(row[2 + 2 * j]), '' if share != share else '%.2f' % share)
    print(line)
