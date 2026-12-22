# mkbase.py <out dir> <render dir> <voice>=<saved run dir> ...: a base run of master: the clips are the master renders of
# <render dir> (symlinked), the transcripts (hyp-*.json) and UTMOS22 (mos.json) per voice come from the saved runs in the
# repo (research/avoiced-20261221/runs/<set>/<run>) whose knobs master adopted (woman XW, boy X, man and girl the master
# base MB / AM). The engine did not change after those runs; check with judgediff.py --check (re-judged clips must give
# the saved transcript). Record: docs/geckopeach-weaka-20261221.md.
import sys, os, json, glob
out, rd = sys.argv[1:3]; specs = [a.split('=') for a in sys.argv[3:]]; os.makedirs(out, exist_ok=True)
mr = json.load(open(os.path.join(rd, 'manifest.json'))); H = {}; M = {}
for v, d in specs:
    m = json.load(open(os.path.join(d, 'manifest.json'))); assert m['sentences'] == mr['sentences']
    for f in glob.glob(os.path.join(rd, f'{v}-*.flac')):
        t = os.path.join(out, os.path.basename(f))
        if not os.path.exists(t): os.symlink(os.path.realpath(f), t)
    for f in glob.glob(os.path.join(d, 'hyp-*.json')):
        H.setdefault(os.path.basename(f), {})[v] = json.load(open(f))[v]
    M[v] = json.load(open(os.path.join(d, 'mos.json')))[v]
for k, h in H.items():
    if len(h) == len(specs): json.dump(h, open(os.path.join(out, k), 'w'), indent=0)
json.dump(M, open(os.path.join(out, 'mos.json'), 'w'))
json.dump({'sentences': mr['sentences'], 'voices': [v for v, _ in specs], 'from': dict(specs), 'clips': rd}, open(os.path.join(out, 'manifest.json'), 'w'))
print(out, sorted(H), len(os.listdir(out)))
