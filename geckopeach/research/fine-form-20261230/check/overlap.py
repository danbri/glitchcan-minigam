"""Do the texts of the check share five words in a row with an older text of this project?   python3 overlap.py <texts.json ...>"""
import json, os, re, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(H + '/../../..'); w = lambda t: re.sub(r"[^a-z0-9' ]", ' ', t.lower()).split()
F = [f for f in subprocess.check_output(['git', '-C', R, 'ls-files', '.'], text=True).split('\n') if f.endswith(('.json', '.md', '.py', '.mjs', '.html', '.txt')) and '/check/' not in 'x/' + f.replace('fine-form-20261230/check/', '/check/')]; old = {}
for f in F:
    p = R + '/' + f
    if os.path.exists(p) and os.path.getsize(p) < 3e6:
        q = w(open(p, errors='ignore').read()); [old.setdefault(tuple(q[i:i + 5]), f) for i in range(len(q) - 4)]
n = 0
for a in sys.argv[1:]:
    for i, t in json.load(open(a)).items():
        q = w(t)
        for k in range(len(q) - 4):
            if tuple(q[k:k + 5]) in old: print(i, ' '.join(q[k:k + 5]), old[tuple(q[k:k + 5])]); n += 1
print(len(F), 'files; equal pieces of five words:', n)
