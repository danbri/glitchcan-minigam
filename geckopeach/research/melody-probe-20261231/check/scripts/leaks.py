"""Do learning, choice and test sets share readers, chapters, books or sentences?   python3 leaks.py <CHAPTERS.TXT> <name=table.json> ...   (names tr.. = learning)"""
import json, sys, collections; sys.argv[1:2], chap = [], sys.argv[1]
B = {}
for l in open(chap, encoding='utf8', errors='replace'):
    v = [x.strip() for x in l.split('|')]
    if not l.startswith(';') and len(v) >= 8: B[v[0]] = v[5] + '/' + v[7].lower()
T = {}
for a in sys.argv[1:]:
    n, p = a.split('='); n = 'learn' if n.startswith('tr') else n; d = T.setdefault(n, dict(r=set(), c=set(), b=collections.defaultdict(set), t=set(), n=0))
    for q in json.load(open(p))['sentences']: r, c = q['id'].split('_')[:2]; d['r'].add(r); d['c'].add(c); d['b'][B.get(c, '?')].add(r); d['n'] += 1; w = ' '.join(q['words']).lower(); len(q['words']) > 6 and d['t'].add(w)
L = T['learn']
for n, d in T.items():
    for m in ('learn', 'dev'):
        if n == m: continue
        e = T[m]; s = set(d['b']) & set(e['b']); R = set().union(*[d['b'][b] for b in s]) if s else set(); print(f"{n} and {m}: readers {len(d['r'] & e['r'])} of {len(d['r'])}, chapters {len(d['c'] & e['c'])}, books {len(s)} of {len(d['b'])} ({len(R)} readers), long sentences {len(d['t'] & e['t'])} of {len(d['t'])}; book not known: {'?' in d['b']}")
