"""Sentences with a wrong alignment -> r3spk/drop.json, and the split again (json and the field in the data files).  python3 drop.py [spk ...]
Rule (from pictures of the worst cases): the two aligners differ by more than 25 ms in the median, or more than 25 % of the phones have the shortest length. Also: a numeral in the text (our front end reads '29th' and '1908' with other words than the readers)."""
import json, sys, os, pickle, subprocess
S = '/home/user/wt-diff-dl/r3spk/'; H = os.path.dirname(os.path.abspath(__file__)); O = {}
for s in sys.argv[1:] or ['bdl', 'rms', 'slt', 'clb']:
    Q = json.load(open(S + s + '/quality.json')); o = {i: 'alignment' for i, q in Q.items() if q['mis'] > 25 or q['short'] > .25 * q['n']}; o.update({r['id']: 'numeral' for r in json.load(open(S + s + '/wav/ref.json')) if any(c.isdigit() for c in r['text'])}); O.update(o); print(s, 'dropped', {i: (Q[i]['mis'], Q[i]['short'], Q[i]['n']) for i in o}, 'next in the list', sorted(((round(q['short'] / q['n'], 2), i) for i, q in Q.items() if i not in o))[-4:], sorted(((q['mis'], i) for i, q in Q.items() if i not in o))[-3:])
json.dump(O, open(S + 'drop.json', 'w'), indent=0); subprocess.run([sys.executable, H + '/check.py'], check=True); SP = json.load(open(S + 'split.json'))
for s in ['bdl', 'rms', 'slt', 'clb']:
    f = S + f'data/{s}.pkl'
    if os.path.exists(f):
        D = pickle.load(open(f, 'rb')); n = [i for i in D if D[i]['split'] != SP[i]]
        for i in n: D[i]['split'] = SP[i]
        if n: pickle.dump(D, open(f, 'wb'))
        print(s, 'split changed', n)
