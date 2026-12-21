# judgediff.py <repo> <base dir> <run dir> <judge,...|utmos22> [--check N]: like prosody2 judge2.py / mos2.py, but a
# clip whose 16 kHz samples equal the base run's clip takes the base's transcript (or UTMOS22 score); only changed clips
# are judged. For knobs that change few sentences (aPreDN: only "a" after /d n/). --check N re-judges N unchanged clips
# per voice and condition and reports whether they equal the base (the judges are deterministic on CPU).
# Writes <run>/hyp-<judge>.json or <run>/mos.json and <run>/changed.json. Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
import sys, os, json
import numpy as np, soundfile as sf
repo, B, D, js = sys.argv[1:5]
chk = int(sys.argv[sys.argv.index('--check') + 1]) if '--check' in sys.argv else 0
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness import judges, augment, mos
m = json.load(open(os.path.join(D, 'manifest.json'))); n = len(m['sentences'])
mb = json.load(open(os.path.join(B, 'manifest.json'))); assert mb['sentences'] == m['sentences']
rd = lambda d, v, i: sf.read(os.path.join(d, f'{v}-{i:02d}.flac'), dtype='float32')[0]
ch = {}
for v in m['voices']:
    ch[v] = [i for i in range(n) if not np.array_equal(rd(B, v, i), rd(D, v, i))]
json.dump(ch, open(os.path.join(D, 'changed.json'), 'w'))
print('changed', {v: len(c) for v, c in ch.items()})
for jn in js.split(','):
    if jn == 'utmos22':
        u = mos.get('utmos22', threads=2); base = json.load(open(os.path.join(B, 'mos.json')))
        out = {v: [float(u.score(rd(D, v, i))) if i in ch[v] else base[v][i] for i in range(n)] for v in m['voices']}
        json.dump(out, open(os.path.join(D, 'mos.json'), 'w')); continue
    j = judges.get(jn, threads=2); base = json.load(open(os.path.join(B, f'hyp-{jn}.json')))
    res = {}
    for v in m['voices']:
        res[v] = {}
        for c in ('clean', 'tel'):
            hs = list(base[v][c])
            for i in ch[v]: hs[i] = j.transcribe(augment.apply(c, rd(D, v, i), rng=i))
            same = [i for i in range(n) if i not in ch[v]][:chk]
            if same:
                ok = sum(j.transcribe(augment.apply(c, rd(D, v, i), rng=i)) == base[v][c][i] for i in same)
                print(f'{jn} {v} {c}: check {ok}/{len(same)} unchanged clips give the base transcript')
            res[v][c] = hs
    json.dump(res, open(os.path.join(D, f'hyp-{jn}.json'), 'w'), indent=0)
    print('done', jn)
