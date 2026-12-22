"""Tables of the replacement test 2:  python3 -I table2.py <rows.jsonl[.gz]> ... [--out DIR]
Gain = word errors of the base minus those of the condition, points; SE: paired bootstrap over sentences (4000).
Share = gain / gap (ERR - RRR). Judges: M Moonshine, P Parakeet, H HuBERT large, W Whisper small.en."""
import argparse, gzip, json, os
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument('files', nargs='+'); ap.add_argument('--out'); a = ap.parse_args()
JN = {'M': 'moonshine-base', 'P': 'parakeet-tdt', 'H': 'ctc', 'W': 'whisper-small.en'}
D = {}
for f in a.files:
    for l in (gzip.open(f, 'rt') if f.endswith('.gz') else open(f)):
        o = json.loads(l); D.setdefault((o['b'], o['c'], o['j']), {})[o['id']] = o
OUT = []
say = lambda *x: (print(*x), OUT.append(' '.join(map(str, x))))


def ids_of(b, conds, js):
    s = None
    for c in conds:
        for j in js:
            k = set(D.get((b, c, JN.get(j, j)), {})); s = k if s is None else s & k
    return sorted(s or [])


def est(b, terms, js, ids=None):
    """Weighted sum of conditions; js = judges (mean), or 'utmos22' or 'loss'. Returns value, SE, n sentences, bootstrap."""
    u = [js] if js in ('utmos22',) else ['ctc'] if js == 'loss' else list(js)
    ids = ids or ids_of(b, [c for c, _ in terms], u)
    if len(ids) < 20: return None
    g = lambda c, j, i: D[(b, c, JN.get(j, j))][i]
    if js == 'utmos22': x = sum(w * np.array([g(c, js, i)['v'] for i in ids]) for c, w in terms); n = np.ones(len(ids))
    elif js == 'loss': x = sum(w * np.array([g(c, 'ctc', i)['v'] for i in ids]) for c, w in terms); n = np.ones(len(ids))
    else:
        x = sum(w * np.mean([[100. * g(c, j, i)['e'] for i in ids] for j in js], 0) for c, w in terms); n = np.array([g(terms[0][0], js[0], i)['n'] for i in ids], float)
    B = np.random.default_rng(0).integers(0, len(ids), (4000, len(ids))); bs = x[B].sum(1) / n[B].sum(1)
    return x.sum() / n.sum(), bs.std(ddof=1), len(ids), bs


def fmt(r, p=1, sign=True): return '-' if r is None else (f'{r[0]:+.{p}f} ± {r[1]:.{p}f}' if sign else f'{r[0]:.{p}f}')


def judges_for(b, conds, pool='MPHW', need=20): return ''.join(j for j in pool if len(ids_of(b, conds, [j])) >= need)


def block(title, b, base, end, conds, pool='MPH'):
    conds = [c for c in conds if judges_for(b, [c, base, end], pool)]
    if not conds: return
    js = judges_for(b, conds + [base, end], pool)
    ids = ids_of(b, conds + [base, end], js); gap = est(b, [(base, 1), (end, -1)], js, ids)
    say(f'\n**{title}** ({len(ids)} sentences; judges {js}; {base} {est(b, [(base, 1)], js, ids)[0]:.1f} %, {end} {est(b, [(end, 1)], js, ids)[0]:.1f} %, gap {fmt(gap)})\n')
    say('| condition | word errors % | gain, points | z | share of the gap % | ' + ' | '.join(js) + ' | loss x1000 | UTMOS22 |'); say('|' + '---|' * (7 + len(js)))
    for c in conds:
        t = [(base, 1), (c, -1)]; r = est(b, t, js, ids); u = est(b, [(c, 1), (base, -1)], 'utmos22'); lo = est(b, [(c, 1000), (base, -1000)], 'loss')
        with np.errstate(all='ignore'): sh = r[3] / gap[3]
        say(f'| {c} | {est(b, [(c, 1)], js, ids)[0]:.1f} | {fmt(r)} | {r[0] / max(r[1], 1e-9):+.1f} | {100 * r[0] / gap[0]:.0f} ± {100 * np.std(sh):.0f} | ' + ' | '.join(fmt(est(b, t, j, ids)) for j in js) + f' | {fmt(lo, 0)} | {fmt(u, 2)} |')


def contrast(title, b, rows, pools=('MPH', 'MPHW')):
    say(f'\n**{title}**\n'); say('| contrast | sentences | mean, judges | z | M | P | H | W | loss x1000 | UTMOS22 |'); say('|' + '---|' * 10)
    for name, t in rows:
        cs = [c for c, _ in t]; js = judges_for(b, cs)
        if not js: continue
        r = est(b, t, js)
        say(f'| {name} | {r[2]} | {fmt(r)} ({js}) | {r[0] / max(r[1], 1e-9):+.1f} | ' + ' | '.join(fmt(est(b, t, j)) for j in 'MPHW') + f' | {fmt(est(b, [(c, -1000 * w) for c, w in t], "loss"), 0)} | {fmt(est(b, [(c, -w) for c, w in t], "utmos22"), 2)} |')


CL = ['vow', 'stop', 'lrwy', 'nas', 'fric']
P0 = ['env', 'b0-2.5k', 'b2.5-8k', 'edge15', 'edge30', 'mid15', 'mid30'] + CL + ['closure', 'release', 'dtw', 'shp', 'mov']; SP = [f'{o}@{k}' for o in ('shp', 'mov') for k in CL]
for b in ('bdl', 'aew'):
    if (b, 'ERR', JN['M']) not in D: continue
    block(f'{b}: levels', b, 'ERR', 'RRR', ['raw:rec', 'raw:B', 'raw:Ap', 'RRR', 'ERR', 'EEE', 'REE'])
    block(f'{b}: prosody', b, 'ERR', 'RRR', ['RRR', 'RRE', 'RER', 'REE', 'ERR', 'ERE', 'EER', 'EEE', 'RRD', 'RDR', 'RDD', 'lin:R', 'lin:D', 'lin:E', 'law:R', 'law:D', 'law:E'], 'M')
    block(f'{b}: prosody and simple laws, two judges', b, 'ERR', 'RRR', ['RER', 'RDR', 'REE', 'EEE', 'EcR', 'lin:R', 'lin:D', 'lin:E', 'law:R', 'law:D', 'law:E'], 'MP')
    A_ = [c for c in P0 + SP if c not in ('closure', 'release', 'mid15')]
    block(f'{b}: engine with real parts', b, 'ERR', 'RRR', ['fix:' + p for p in A_])
    HM = ['fix:' + p for p in ('b0-2.5k', 'edge15', 'edge30', 'mid30', *CL, 'dtw', 'shp', 'mov')]
    if b == 'bdl': block('bdl: main conditions, three judges', b, 'ERR', 'RRR', ['EEE'] + HM); block('bdl: main conditions of the old engine, three judges', b, 'ERR:old', 'RRR', ['EEE:old'] + [c + ':old' for c in HM if (b, c + ':old', JN['H']) in D])
    if b == 'aew': block('aew: main conditions, two judges (added after the independent check)', b, 'ERR', 'RRR', HM, 'MP')  # the block above drops Parakeet, because it is missing for a few class splits
    block(f'{b}: the same with Whisper', b, 'ERR', 'RRR', ['fix:' + p for p in A_ if (b, 'fix:' + p, JN['W']) in D], 'MPHW')
    block(f'{b}: engine with real parts, subset', b, 'ERR', 'RRR', ['fix:closure', 'fix:release', 'fix:mid15'], 'MP')
    block(f'{b}: engine with the second man\'s parts', b, 'ERR', 'RRR', ['fixD:' + p for p in P0], 'MP')
    block(f'{b}: engine with the second man\'s parts, split by class', b, 'ERR', 'RRR', ['fixD:' + p for p in SP], 'M')
    block(f'{b}: recording with engine parts (gain is negative = damage)', b, 'RRR', 'ERR', ['brk:' + p for p in P0], 'MP')
    block(f'{b}: recording with the second man\'s parts', b, 'RRR', 'ERR', ['hum:' + p for p in P0], 'MP')
    if (b, 'ERR:old', JN['M']) in D: block(f'{b}: OLD engine with real parts', b, 'ERR:old', 'RRR', ['fix:' + p + ':old' for p in P0])
    c = [('d1 = mov - shp (+ = shapes give more)', [('fix:mov', 1), ('fix:shp', -1)]), ('d2 = edge15 - mid30 (- = boundaries give more)', [('fix:edge15', 1), ('fix:mid30', -1)]),
         ('d1, second man', [('fixD:mov', 1), ('fixD:shp', -1)]), ('d2, second man', [('fixD:edge15', 1), ('fixD:mid30', -1)]),
         ('d1, damage to the recording: engine shapes - engine movement', [('fix:mov', 1), ('fix:shp', -1)]),
         ('d1, human control: hum shp - hum mov', [('hum:shp', 1), ('hum:mov', -1)]),
         ('interaction shapes x movement (ERR + env - shp - mov)', [('ERR', 1), ('fix:env', 1), ('fix:shp', -1), ('fix:mov', -1)]),
         ('shapes, mean over movement', [('ERR', .5), ('fix:shp', -.5), ('fix:mov', .5), ('fix:env', -.5)]), ('movement, mean over shapes', [('ERR', .5), ('fix:mov', -.5), ('fix:shp', .5), ('fix:env', -.5)]),
         ('fix:mov - law:R (+ = real shapes with a simple law are better than real movement on engine shapes)', [('fix:mov', 1), ('law:R', -1)]),
         ('ERR - law:E (engine shapes with the simple law)', [('ERR', 1), ('law:E', -1)]), ('law:E - law:R (shapes, both with the simple law)', [('law:E', 1), ('law:R', -1)]), ('lin:E - lin:R', [('lin:E', 1), ('lin:R', -1)]),
         ('law:R - RRR (what the simple law costs with real shapes)', [('law:R', 1), ('RRR', -1)]), ('law:D - RRR', [('law:D', 1), ('RRR', -1)])]
    c += [(f'{k}: mov - shp', [(f'fix:mov@{k}', 1), (f'fix:shp@{k}', -1)]) for k in CL] + [(f'{k}, second man: mov - shp', [(f'fixD:mov@{k}', 1), (f'fixD:shp@{k}', -1)]) for k in CL]
    contrast(f'{b}: movement or shapes', b, c)
    contrast(f'{b}: engine minus human control in the recording (brk - hum), and fix - fixD', b, [(f'brk - hum {p}', [('brk:' + p, 1), ('hum:' + p, -1)]) for p in P0] + [(f'gain fix - gain fixD {p}', [('fixD:' + p, 1), ('fix:' + p, -1)]) for p in P0 + SP])
    contrast(f'{b}: old engine against live engine (+ = the live engine is better, or the old one gained more from the part)', b,
             [('gap', [('ERR:old', 1), ('ERR', -1)]), ('raw, at the recorded prosody', [('raw:B:old', 1), ('raw:B', -1)]), ('rule prosody (EEE)', [('EEE:old', 1), ('EEE', -1)])]
             + [(f'gain old - gain live: {p}', [('ERR:old', 1), (f'fix:{p}:old', -1), ('ERR', -1), (f'fix:{p}', 1)]) for p in P0] + [('d1 old - d1 live', [('fix:mov:old', 1), ('fix:shp:old', -1), ('fix:mov', -1), ('fix:shp', 1)])])
contrast('bdl: timing', 'bdl', [('rule timing on real envelopes: RER - RRR', [('RER', 1), ('RRR', -1)]), ('a second man\'s timing on real envelopes: RDR - RRR', [('RDR', 1), ('RRR', -1)]), ('rule timing - second man\'s timing', [('RER', 1), ('RDR', -1)]),
    ('engine at the recorded times - engine at its own times (ERR - EEE)', [('ERR', 1), ('EEE', -1)]), ('engine frames of the slow rate moved to the recorded times (ERR - EcR)', [('ERR', 1), ('EcR', -1)]), ('EcR - EEE (the same frames, only shorter)', [('EcR', 1), ('EEE', -1)]),
    ('timing x envelope: (ERR - EEE) - (RRR - REE)', [('ERR', 1), ('EEE', -1), ('RRR', -1), ('REE', 1)]), ('rule f0 on real frames (RRE - RRR)', [('RRE', 1), ('RRR', -1)]), ('rule f0 on the engine (ERE - ERR)', [('ERE', 1), ('ERR', -1)])])
block('bdl: engine variants at its own times, raw audio (added after the first scores)', 'bdl', 'raw:Ap', 'raw:rec', ['rawA:' + v for v in ('fast15', 'fastc15', 'hyper12', 'rate12', 'rate12fast15')], 'MP')
block('bdl: earlier openings at its own times, raw audio (added after the first scores)', 'bdl', 'raw:Ap', 'raw:rec', ['rawA:' + v for v in ('relL', 'relF', 'relLF')], 'MP')
block('bdl: earlier openings at the recorded times, raw audio (added after the first scores)', 'bdl', 'raw:B', 'raw:rec', ['rawB:' + v for v in ('relL', 'relF', 'relLF')], 'MP')
contrast('bdl: rate and speed', 'bdl', [('fast articulators: gain at the recorded times (WORLD) - gain at its own times (raw)', [('ERR', 1), ('ERR:fast15', -1), ('raw:Ap', -1), ('rawA:fast15', 1)]), ('/l r w y/ openings 20 ms earlier: gain at the recorded times - gain at its own times (raw)', [('raw:B', 1), ('rawB:relL', -1), ('raw:Ap', -1), ('rawA:relL', 1)]), ('rate 1.2: fast articulators', [('rawA:rate12', 1), ('rawA:rate12fast15', -1)]), ('interaction speed x rate', [('rawA:rate12', 1), ('rawA:rate12fast15', -1), ('raw:Ap', -1), ('rawA:fast15', 1)]), ('interaction q15 x c15 at the recorded times', [('ERR:fastq15', 1), ('ERR:fastc15', 1), ('ERR', -1), ('ERR:fast15', -1)])])
block('bdl: engine variants at the recorded times (added after the first scores)', 'bdl', 'ERR', 'RRR', ['ERR:' + v for v in ('fast15', 'fast20', 'fastq15', 'fastc15', 'hyper12', 'hyper08', 'lead10')], 'MP')
if a.out: open(os.path.join(a.out, 'tables.md'), 'w').write('\n'.join(OUT) + '\n')
