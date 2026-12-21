"""avoiced copy of research/dh2-20261221/scripts/reltable.py: rows by the group of the previous phone (grp of
relmeas.py here). Original header: Table of relmeas.py outputs: medians per word ("a", "the") and previous-phone class (DN = /d n/, C = other voiced
consonant, V = vowel), reference first, then engines.
  python3 -I reltable.py <ref.json> <eng.json> [...]
Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
"""
import sys, json, os, numpy as np
GS = ('DN', 'NAS', 'LIQ', 'VFR', 'VST', 'VLS', 'VLF', 'V')
D = [(os.path.basename(f).replace('.json', ''), json.load(open(f))) for f in sys.argv[1:]]
med = lambda xs: float(np.nanmedian([x for x in xs if x is not None])) if any(x is not None for x in xs) else float('nan')
h = ('| word | prev | src | n | prev ms | prev dip dB | rel 2-8k dB | rel 0-10 ms dB | rise ms | F1 on/mid | F2 on/mid | V ms | '
     'word ms | f0 re prev st | DH ms | DH dB | DH 50-400 |')
print(h); print('|' + '---|' * (h.count('|') - 1))
for w in ('a', 'the'):
    for c in GS:
        for name, d in D:
            R = [r for r in d if r['w'] == w and r.get('grp') == c]
            if not R: continue
            m = lambda k: med([r.get(k) for r in R])
            H = [r['dh'] for r in R if 'dh' in r]
            dh = f"{med([q['dur'] for q in H]):.0f} | {med([q['lev'] for q in H]):+.1f} | {med([q['lo'] for q in H]):+.1f}" if H else ' | | '
            print(f"| {w} | {c} | {name} | {len(R)} | {m('pdur'):.0f} | {m('pdip'):+.1f} | {m('rel_hi'):+.1f} | {m('rel_lev'):+.1f} | "
                  f"{m('rise'):.0f} | {m('f1on'):.0f}/{m('f1'):.0f} | {m('f2on'):.0f}/{m('f2'):.0f} | {m('vdur'):.0f} | {m('wdur'):.0f} | "
                  f"{m('f0rel'):+.1f} | {dh} |")
