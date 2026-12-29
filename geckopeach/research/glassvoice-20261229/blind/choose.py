"""The choice by the rule of README.md, section 3: which text goes to which kind.   python3 choose.py -> pick.json"""
import json, os, random, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); H = {'H1': 9, 'H2': 14}
FIT = [5, 9, 10, 11, 14, 15, 17, 20, 25, 27, 31, 34, 36, 37]
R = {int(l.split(' ', 3)[0]): l.split(' ', 3) for l in subprocess.check_output([sys.executable, HERE + '/texts.py'], text=True).splitlines()}
rest = sorted((i for i in FIT if i not in H.values()), key=lambda i: len(R[i][3])); short, long = rest[:6], rest[6:]; r = random.Random(20261229); r.shuffle(short); r.shuffle(long)
P = {k: dict(text=R[i][3], row=i, source=f'Hi-Fi TTS, reader {R[i][1]}') for k, i in H.items()}
for k, i in zip([a + b for a in 'KPFOSB' for b in '12'], [i for p in zip(short, long) for i in p]): P[k] = dict(text=R[i][3], row=i, textOfReader=R[i][1])
json.dump(P, open(HERE + '/pick.json', 'w'), indent=1); [print(k, v['text']) for k, v in P.items()]
