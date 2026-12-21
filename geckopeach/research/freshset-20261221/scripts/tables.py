"""Per-adoption tables for the record: the 150-set result at adoption (from the records of 2026-12-21) beside the
fresh-set result (summary-fresh.json) and the ARCTIC total (summary-arctic.json).
  python3 -I tables.py > tables.md        Record: docs/geckopeach-freshset-20261221.md."""
import json, os
D = os.path.join(os.path.dirname(__file__), '..')
# At adoption, 150-set (Harvard lists 4, 7-20): four-judge mean +- SE, UTMOS22 change +- SE. Each was measured on the
# master of its time (sequential), not leave-one-out on today's master.
OLD = {
    ('funcIH', 'man'): ('-0.50 +- 0.21', '-0.001 +- 0.001'), ('funcIH', 'woman'): ('-0.39 +- 0.18', '-0.001 +- 0.001'),
    ('funcIH', 'boy'): ('-0.37 +- 0.20', '-0.001'), ('funcIH', 'girl'): ('-0.61 +- 0.18', '-0.001'),
    ('accentPeakSyl', 'man'): ('-0.50 +- 0.37', '+0.039 +- 0.005'), ('accentPeakSyl', 'woman'): ('-0.39 +- 0.31', '+0.013 +- 0.007'),
    ('accentPeakSyl', 'girl'): ('-0.05 +- 0.49', '+0.035 +- 0.011'),
    ('onset', 'man'): ('-0.43 +- 0.18', '+0.003 +- 0.002'), ('onset', 'woman'): ('-0.64 +- 0.22', '-0.001 +- 0.003'),
    ('onset', 'boy'): ('-0.33 +- 0.13', '+0.002 +- 0.003'), ('onset', 'girl'): ('-0.51 +- 0.21', '+0.003 +- 0.003'),
    ('G1', 'man'): ('-0.04 +- 0.10', '-0.001 +- 0.002'), ('G1', 'boy'): ('-0.23 +- 0.16', '-0.001 +- 0.004'),
    ('nuclear', 'girl'): ('+0.32 +- 0.33', '+0.026 +- 0.005'),
}
TITLE = {'total': 'Total of 2026-12-21: base 1350af8e -> master 07f5adfa', 'funcIH': 'funcIH 0.15 (all voices)',
         'accentPeakSyl': 'accentPeakSyl (man 0.25, woman 0.3, girl 0.25)',
         'onset': "Vowel onset after silence: onsetRamp 0.025, onsetCreak 0.6, onsetWords (aweak and G1 together)",
         'G1': "G1: onsetWords '' in place of 'a' (man, boy)", 'nuclear': 'Girl nuclear 0.6'}
F = json.load(open(os.path.join(D, 'summary-fresh.json')))
A = json.load(open(os.path.join(D, 'summary-arctic.json'))) if os.path.exists(os.path.join(D, 'summary-arctic.json')) else []
for name in TITLE:
    rows = [r for r in F if r['comparison'] == name]
    if not rows: continue
    print(f'### {TITLE[name]}\n')
    if name == 'total':
        print('| voice | set | cells | mean WER change +- SE | worst cell | UTMOS22 change +- SE | rule |\n|---|---|---|---|---|---|---|')
        for st, R in (('fresh (Harvard 21-35, 150)', rows), ('ARCTIC (100)', [r for r in A if r['comparison'] == 'total'])):
            for r in R:
                u = '%+.3f +- %.3f' % (r['utmos22'][2], r['utmos22'][3]) if r['utmos22'] else '-'
                print(f"| {r['voice']} | {st} | {r['cells']} | {r['mean']:+.2f} +- {r['se']:.2f} | {r['worst']} | {u} | {r['verdict']} |")
    else:
        ar = {r['voice']: r for r in A if r['comparison'] == name}
        print('| voice | at adoption (150 set): mean / UTMOS22 | fresh: cells | fresh: mean WER change +- SE | fresh: worst cell | fresh: UTMOS22 change +- SE | fresh: rule | ARCTIC (100): mean; worst; UTMOS22; rule |\n|---|---|---|---|---|---|---|---|')
        for r in rows:
            o = OLD.get((name, r['voice']), ('-', '-'))
            u = '%+.3f +- %.3f' % (r['utmos22'][2], r['utmos22'][3]) if r['utmos22'] else '-'
            a = ar.get(r['voice'])
            at = ('%+.2f +- %.2f; %s; %+.3f +- %.3f; %s' % (a['mean'], a['se'], a['worst'], a['utmos22'][2], a['utmos22'][3], a['verdict'])) if a else 'not run'
            print(f"| {r['voice']} | {o[0]} / {o[1]} | {r['cells']} | {r['mean']:+.2f} +- {r['se']:.2f} | {r['worst']} | {u} | {r['verdict']} | {at} |")
    print()
