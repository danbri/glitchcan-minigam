"""Make a run dir that holds some voices of another (symlinks to the FLACs; manifest, mos.json and judge transcripts
cut to those voices), so judge2.py judges only them.   python3 -I sub.py <src run> <dst run> <voice,voice>"""
import sys, os, json, glob
src, dst, vs = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
os.makedirs(dst, exist_ok=True)
for v in vs:
    for f in glob.glob(os.path.join(src, f'{v}-*.flac')):
        t = os.path.join(dst, os.path.basename(f))
        if not os.path.exists(t): os.symlink(os.path.realpath(f), t)
m = json.load(open(os.path.join(src, 'manifest.json'))); m['voices'] = vs
json.dump(m, open(os.path.join(dst, 'manifest.json'), 'w'))
for fn in os.listdir(src):
    if fn == 'mos.json' or fn.startswith('hyp-'):
        j = json.load(open(os.path.join(src, fn)))
        k = {v: j[v] for v in vs if v in j}
        if k: json.dump(k, open(os.path.join(dst, fn), 'w'))
