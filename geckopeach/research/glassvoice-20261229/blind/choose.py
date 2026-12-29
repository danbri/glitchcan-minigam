"""The choice by the rule of README.md, section 3: which text goes to which kind.   python3 choose.py <text rows that fit, in the order of texts.py> -> pick.json"""
import json, os, random, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); H = {'H1': 5, 'H2': 1}
FIT = [1, 2, 5, 10, 12, 14, 18, 21, 22, 31, 33, 35, 36, 41]
R = {int(l.split(' ', 3)[0]): l.split(' ', 3) for l in subprocess.check_output([sys.executable, HERE + '/texts.py'], text=True).splitlines()}
rest = [i for i in FIT if i not in H.values()]; random.Random(20261229).shuffle(rest)
P = {k: dict(text=R[i][3], row=i, source=f'Hi-Fi TTS, reader {R[i][1]}') for k, i in H.items()}
for k, i in zip([a + b for a in 'KPFOSB' for b in '12'], rest): P[k] = dict(text=R[i][3], row=i, textOfReader=R[i][1])
json.dump(P, open(HERE + '/pick.json', 'w'), indent=1); [print(k, v['text']) for k, v in P.items()]
