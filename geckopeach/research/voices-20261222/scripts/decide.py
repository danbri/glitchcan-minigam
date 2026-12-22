"""The rule of ../README.md on Harvard lists 56-62.  python3 decide.py <voice,...> [seeds]  -> ../decide.json
Four judges, clean and telephone; the errors of a sentence are the mean of the noise seeds; paired bootstrap over the 70 sentences."""
import json, os, sys
import common as c, report
out = {}; seeds = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '7,8').split(',')]
for v in sys.argv[1].split(','):
    ST = json.load(open(os.path.join(c.D, 'confirm-%s.json' % v))); T = report.Table(v, 'confirm', ST, seeds); C = T.cells(); o = out[v] = {}
    C = {k: x for k, x in C.items() if 'loss' not in k and 'w2v2' not in k}
    for j, m in report.JUDGES.items():
        if j != 'w2v2': C.update({'%s %s' % (j, q): ((lambda n, m=m % q: T.err(n, m)), T.W, 100) for q in ('clean', 'tel')})
    print('## %s\n\n| | base | G | new | G - base | new - G | new - base |\n|---|---|---|---|---|---|---|' % v)
    for k, (g, w, x) in C.items():
        r = {a + '-' + b: report.compare(T, a, b, g, w, x) for a, b in (('G', 'base'), ('new', 'G'), ('new', 'base'))}; o[k] = r; p = '%.3f' if k == 'UTMOS22' else '%.1f'; s = '%+.3f +- %.3f' if k == 'UTMOS22' else '%+.2f +- %.2f'
        print('| %s | %s | %s | %s | %s |' % (k, p % r['G-base'][0], p % r['G-base'][1], p % r['new-G'][1], ' | '.join(s % tuple(r[q][2:4]) for q in r)))
    m, cl = o['WER 4 judges']['new-G'], o['WER 4 judges clean']['new-G']; ok = m[2] < -1.645 * m[3] and cl[2] <= 0 and m[4] == T.n
    bad = [k for k in C if k.split()[0] in report.JUDGES and o[k]['new-G'][2] > 2 * o[k]['new-G'][3]]
    o['adopt'] = ok; print('\n%s: new - G %+.2f +- %.2f (%.1f SE), clean %+.2f +- %.2f, %d sentences: %s. Cells worse than G by 2 SE: %s\n' % (v, *m[2:4], m[2] / m[3], *cl[2:4], m[4], 'ADOPT' if ok else 'DO NOT ADOPT', bad or 'none'))
json.dump(out, open(os.path.join(c.D, 'decide.json'), 'w'), indent=0)
