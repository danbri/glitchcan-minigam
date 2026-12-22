"""Tables for the replacement test (tools/swap.py score).
  python3 -I geckopeach/tools/swap-table.py <scores.jsonl> [<more.jsonl> ...] [--out DIR]
Per condition: means of the measures below, the paired difference to its base with a bootstrap SE over sentences
(4000 resamples), and the share of the gap between the base and the other end that it closes (fix) or opens (break).
Measures: ctc = HuBERT large loss of the text, nats per character; ctcx = the same minus the loss of the best free
path (removes the model's own confidence and the clip length); ctc2, ctc2x = the same with wav2vec 2.0 base;
wer:<judge> = corpus WER, %; wer = mean over the judges with all sentences; utmos22."""
import argparse, json, os
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('files', nargs='+'); ap.add_argument('--out'); ap.add_argument('--only', action='store_true', help='only conditions with every shown judge')
ap.add_argument('--show', default='wer,wer:parakeet-tdt,wer:ctc,wer:moonshine-base,ctc,utmos22')
ap.add_argument('--mean', default='parakeet-tdt,ctc,moonshine-base'); ap.add_argument('--name', default='table')
a = ap.parse_args()
D = {}
for f in a.files:
    for l in open(f):
        o = json.loads(l); D.setdefault(o['c'], {}).setdefault(o['id'], {})[o['j']] = o
JN = lambda m: a.mean.split(',')[0] if m == 'wer' else m.split(':')[1] if m[:4] == 'wer:' else m.rstrip('x')
M = [m for m in a.show.split(',') if any(JN(m) in s for s in D['raw:rec'].values())]
full = lambda c, i: i in D[c] and all(JN(m) in D[c][i] for m in M)
if a.only: D = {c: v for c, v in D.items() if all(any(JN(m) in s for s in v.values()) for m in M)}
nmax = max(sum(full(c, i) for i in D[c]) for c in D)
D = {c: v for c, v in D.items() if sum(full(c, i) for i in v) >= .8 * nmax or c in ('raw:rec', 'raw:B', 'raw:Ap', 'RRR', 'ERR')}
ids = sorted(i for i in D['raw:rec'] if all(full(c, i) for c in D))
rng = np.random.default_rng(0); BS = rng.integers(0, len(ids), (4000, len(ids)))


def wer2(c):
    """Mean WER of the judges with a transcript for every sentence, as a per-sentence numerator (edits x 100)."""
    js = a.mean.split(','); return np.mean([vec(c, 'wer:' + j)[0] for j in js], 0), vec(c, 'wer:' + js[0])[1]


def vec(c, m):
    """(numerator, denominator) per sentence."""
    if m == 'wer': return wer2(c)
    S = [D[c][i] for i in ids]
    if m.startswith('wer:'): j = m[4:]; return np.array([100. * s[j]['e'] for s in S]), np.array([float(s[j]['n']) for s in S])
    one = np.ones(len(ids))
    if m == 'utmos22': return np.array([s['utmos22']['v'] for s in S]), one
    j = m.rstrip('x')
    return np.array([s[j]['v'] - (s[j]['g'] if m.endswith('x') else 0) for s in S]), one


def base(c):
    """(base, other end) of a condition."""
    if c.startswith('ruleA'): return 'raw:Ap', 'raw:rec'
    if c.startswith('mod'): return 'RRR', 'ERR'
    if c.startswith(('ffix', 'ruleB')): return 'raw:B', 'raw:rec'
    if c.startswith(('fbrk', 'fhum')): return 'raw:rec', 'raw:B'
    if c.startswith('fix') or c in ('EcR', 'ERE', 'EER', 'EEE', 'EwE'): return 'ERR', 'RRR'
    if c.startswith(('brk', 'hum')) or c in ('RRE', 'RER', 'REE', 'ERR'): return 'RRR', 'ERR'
    return 'raw:rec', 'raw:B'


def st(c, m):
    n, d = vec(c, m); b, o = base(c); nb, _ = vec(b, m); no, _ = vec(o, m)
    v = n.sum() / d.sum(); diff = (n - nb).sum() / d.sum(); gap = (no - nb).sum() / d.sum()
    B = (n - nb)[BS].sum(1) / d[BS].sum(1); G = (no - nb)[BS].sum(1) / d[BS].sum(1)
    with np.errstate(all='ignore'): sh, sse = 100 * diff / gap, 100 * np.std(B / G) if abs(gap) > 0 and np.min(np.abs(G)) > .15 * abs(gap) else np.nan
    return {'v': float(v), 'd': float(diff), 'se': float(B.std(ddof=1)), 'share': float(sh), 'share_se': float(sse)}


res = {c: {m: st(c, m) for m in M} for c in D}
groups = [('gain rules on the engine, and changes to the recording alone', lambda c: c.startswith(('rule', 'mod'))), ('controls and prosody', lambda c: ':' not in c or c.startswith('raw') or c == 'hum:all'), ('fix, WORLD (base ERR)', lambda c: c.startswith('fix')),
          ('fix, filter (base raw:B)', lambda c: c.startswith('ffix')), ('break, WORLD (base RRR)', lambda c: c.startswith('brk')),
          ('break, filter (base raw:rec)', lambda c: c.startswith('fbrk')), ('human donor in the recording, filter (base raw:rec)', lambda c: c.startswith('fhum')), ('human donor in the recording (base RRR)', lambda c: c.startswith('hum:') and c != 'hum:all')]
out = [f'{len(ids)} sentences. Cell: value (difference to the base +- SE; share of the gap to the other end, %).', '']
for g, f in groups:
    cs = [c for c in D if f(c)]
    if not cs: continue
    if not g.startswith(('controls', 'gain')): cs.sort(key=lambda c: -abs(res[c][M[0]]['share']) * np.sign(res[c][M[0]]['share']))
    out += [f'**{g}**', '', '| condition | ' + ' | '.join(M) + ' |', '|' + '---|' * (len(M) + 1)]
    for c in cs:
        out.append(f'| {c} | ' + ' | '.join(f"{r['v']:.{p}f} ({r['d']:+.{p}f} ± {r['se']:.{p}f}; {r['share']:.0f} %)" for m in M for r in [res[c][m]] for p in [1 if m[:3] == 'wer' else 2 if m[0] == 'u' else 3]) + ' |')
    out.append('')
print('\n'.join(out))
if a.out:
    os.makedirs(a.out, exist_ok=True); open(os.path.join(a.out, a.name + '.md'), 'w').write('\n'.join(out)); json.dump({'ids': ids, 'res': res}, open(os.path.join(a.out, a.name + '.json'), 'w'), indent=0)
