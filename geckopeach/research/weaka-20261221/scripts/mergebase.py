# mergebase.py <out dir> <voice>=<run dir> ...: a base run of master made of earlier runs, one per voice (the clips of
# that voice are symlinked; transcripts hyp-*.json and UTMOS22 mos.json taken per voice). For the fresh / ARCTIC base
# of master 41b18d01: man, girl = dh2 P55, boy = dh2 PV3, woman = freshset M (07f5adfa). judgediff.py then shows how many
# clips differ (0 for knobs off = the base is master). Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
import sys, os, json, glob
out = sys.argv[1]; specs = [a.split('=') for a in sys.argv[2:]]; os.makedirs(out, exist_ok=True)
man = None; H = {}; M = {}
for v, d in specs:
    m = json.load(open(os.path.join(d, 'manifest.json'))); assert man is None or m['sentences'] == man['sentences']; man = m
    for f in glob.glob(os.path.join(d, f'{v}-*.flac')):
        t = os.path.join(out, os.path.basename(f))
        if not os.path.exists(t): os.symlink(os.path.realpath(f), t)
    for f in glob.glob(os.path.join(d, 'hyp-*.json')):
        H.setdefault(os.path.basename(f), {})[v] = json.load(open(f))[v]
    M[v] = json.load(open(os.path.join(d, 'mos.json')))[v]
for k, h in H.items():
    if len(h) == len(specs): json.dump(h, open(os.path.join(out, k), 'w'), indent=0)
json.dump(M, open(os.path.join(out, 'mos.json'), 'w'))
json.dump({'sentences': man['sentences'], 'voices': [v for v, _ in specs], 'from': dict(specs)}, open(os.path.join(out, 'manifest.json'), 'w'))
print(out, sorted(H), len(os.listdir(out)))
