"""The last sentence of each example text, from the sound: level, up, end; new (was).   python3 pagetexts.py <folder of say.mjs> <texts.json> [woman] [man]"""
import glob, json, sys, numpy as np, soundfile as sf; from level import level; from sound import ends
T = json.load(open(sys.argv[2]))
for i, t in T.items():
    o = ''
    for a in ('womanask', 'manask'):
        R = []
        for f in (a + '2', a):
            q = []
            for g in sorted(glob.glob(f'{sys.argv[1]}/{f}/*/{i}.wav')):
                x, sr = sf.read(g); on = np.where(abs(x) > .01)[0]
                if '. ' in t: k = on[np.diff(on).argmax() + 1]; x = x[k - 160:]  # after the longest pause
                q.append([level(x, sr)[0], *(ends(x, sr, a[0] == 'w') or (np.nan,) * 2)])
            R.append(np.mean(q, 0))
        o += ' | %6.1f (%6.1f) up %4.1f (%4.1f) end %4.1f (%4.1f)' % tuple(v for p in zip(*R) for v in p)
    print(f'{i} {t[:46]:46s}' + o)
