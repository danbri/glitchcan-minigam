"""Table of function-word measures (fwmeas.py outputs), reference against one or more engine renders: medians per word.
  python3 -I fwtable.py <ref.json> <eng.json> [<eng2.json> ...] [--words a,the,...]
"""
import sys, json, numpy as np, collections
args = [a for k, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and sys.argv[k-1] != "--words"]
W = sys.argv[sys.argv.index('--words') + 1].split(',') if '--words' in sys.argv else 'the,a,to,of,and,in,is,on,at,with,for,it,was,that,as,his,an,but,from,by'.split(',')
D = [json.load(open(f)) for f in args]
med = lambda xs: float(np.nanmedian(xs)) if len(xs) else float('nan')
def by(rows):
    g = collections.defaultdict(list)
    for r in rows: g[r['w']].append(r)
    return g
G = [by(d) for d in D]
print('values: medians; ref | eng ...   dur = word ms, vd = vowel ms, vl = vowel dB re stressed vowels, F1/F2 Hz, '
      'c = consonants (ms / dB), b = stop burst 2-8 kHz dB re stressed vowels, sh = share of word+next word time')
for w in W:
    if w not in G[0]: continue
    out = []
    for g in G:
        R = g.get(w, [])
        if not R: out.append('-'); continue
        cs = collections.defaultdict(list)
        for r in R:
            for c in r['cons']: cs[c['p']].append(c)
        ctxt = ' '.join(f"{p}:{med([c['dur'] for c in L]):.0f}/{med([c['lev'] for c in L]):+.0f}" + (f"b{med([c['burst'] for c in L]):+.0f}" if 'burst' in L[0] else '') for p, L in cs.items())
        out.append(f"n{len(R)} dur {med([r['dur'] for r in R]):.0f} vd {med([r.get('vdur', np.nan) for r in R]):.0f} vl {med([r.get('vlev', np.nan) for r in R]):+.1f} "
                   f"F {med([r.get('f1', np.nan) for r in R]):.0f}/{med([r.get('f2', np.nan) for r in R]):.0f} sh {med([r['share'] for r in R if r['share']]):.2f} {ctxt}")
    print(f'{w:5s} ' + '\n      '.join(out))
