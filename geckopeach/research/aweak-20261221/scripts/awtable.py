"""Table of awmeas.py outputs: medians per word and position (init / vcd / vls), reference first, then engines.
  python3 -I awtable.py <ref.json> <eng.json> [...] [--words a,the,...] [--md]
Columns: n, word ms, vowel ms, vowel dB re stressed vowels, F1/F2, f0 at onset re vowel (st), rise ms and irregular
share (vowel-initial after silence), first consonant: ms, level dB re vowel, 2-8 kHz and 50-400 Hz re the vowel's
bands, HNR dB, dip dB.
"""
import sys, json, numpy as np, os
args = [a for k, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[k-1] != '--words']
W = sys.argv[sys.argv.index('--words') + 1].split(',') if '--words' in sys.argv else ['a', 'the', 'that', 'but', 'at', 'in']
D = [(os.path.basename(f).replace('.json', ''), json.load(open(f))) for f in args]
med = lambda xs: float(np.nanmedian([x for x in xs if x is not None])) if any(x is not None for x in xs) else float('nan')
h = '| word | pos | src | n | word ms | V ms | V dB | F1/F2 | f0 on st | rise ms | irreg | C | C ms | C dB | C 2-8k | C 50-400 | C HNR | dip |'
print(h); print('|' + '---|' * (h.count('|') - 1))
for w in W:
    for pos in ('init', 'vcd', 'vls'):
        for name, d in D:
            R = [r for r in d if r['w'] == w and r['pos'] == pos]
            if not R: continue
            C = [r['c'] for r in R if 'c' in r]
            cs = (f"{C[0]['p']} | {med([c['dur'] for c in C]):.0f} | {med([c['lev'] for c in C]):+.1f} | {med([c['hi'] for c in C]):+.1f} | "
                  f"{med([c['lo'] for c in C]):+.1f} | {med([c['hnr'] for c in C]):.1f} | {med([c['dip'] for c in C]):+.1f}") if C else '| | | | | |'
            print(f"| {w} | {pos} | {name} | {len(R)} | {med([r['dur'] for r in R]):.0f} | {med([r['vdur'] for r in R]):.0f} | {med([r['vlev'] for r in R]):+.1f} | "
                  f"{med([r['f1'] for r in R]):.0f}/{med([r['f2'] for r in R]):.0f} | {med([r['f0on'] for r in R]):+.1f} | {med([r.get('rise') for r in R]):.0f} | "
                  f"{med([r.get('irreg') for r in R]):.2f} | {cs} |")
