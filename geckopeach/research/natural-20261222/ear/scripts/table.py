"""table.py <eval.json>: the ranked list against the rules (README, section 3)."""
import json, sys
import numpy as np
def row(k, r):
    g = r['rel']; kok = np.mean([v for s, v in g.items() if s.startswith('kokoro')]); kit = np.mean([v for s, v in g.items() if s.startswith('kitten')]); es = np.mean([v for s, v in g.items() if s.startswith('espeak')]); li = g.get('real-libri', np.nan)
    f = {t: v for t, v in r['T4'].items() if 're world' not in t and t not in ('noise20', 'slow')}; nf = sum(z > 2 for _, z in f.values()); w = {t: v for t, v in r['T4'].items() if 're world' in t}; nw = sum(z > 2 for _, z in w.values())
    ch = {t: min(v.values()) for t, v in r['T5'].items() if t != 'world'}; worst = min(ch, key=ch.get) if ch else '-'
    sgn = r['G']['man'] > 0 and r['G']['woman'] > 0
    ok = [sgn and min(r['T1'].values()) >= .95, sgn and kok <= .4, abs(r['T3'][0]) <= .1, nf == len(f), ch and ch[worst] >= -.1, li <= .4, es >= .6]
    return ok, [k, '%.2f/%.2f' % tuple(r['T1'].values()), '%.1f/%.1f' % tuple(r['dprime'].values()), '%.2f' % kok, '%.2f' % kit, '%+.2f+-%.2f' % tuple(r['T3']), f'{nf}/{len(f)}', f'{nw}/{len(w)}', f'{worst} {ch.get(worst, 0):+.2f}', '%.2f' % li, '%.2f' % es, '%.2f' % max(r['relspk'].values())]
if __name__ == '__main__':
    R = json.load(open(sys.argv[1]))
    rows = sorted((row(k, r) for k, r in R.items()), key=lambda x: -sum(x[0]))
    print('| measure | rules passed | T1 AUC m/w | d\' m/w | T2 Kokoro | Kitten | T3 repair | T4 faults up | re World | T5 worst cheat | T6 Libri | T7 eSpeak | worst real speaker |\n|' + '---|' * 13)
    for ok, c in rows: print('| ' + ' | '.join([c[0], f'{sum(ok)}: ' + ''.join(str(i + 1) if o else '-' for i, o in enumerate(ok))] + c[1:]) + ' |')
