# Vowel formants on recordings and renders: per vowel token duration and F1-F3 at 10..90% (Praat Burg, 5 formants,
# resampled to 16 kHz; ceiling FMAX, 5000 Hz man, 5500 woman), then medians of stressed content-word vowels.
#   FMAX=5000 python3 -I geckopeach/tools/errors/vowel-formants.py measure <dir>         (<dir>/ann.json -> vow.json)
#   [VS=AA,AE] [NOR=1] python3 -I geckopeach/tools/errors/vowel-formants.py compare <refdir> <dir> [<dir2>...]
#   python3 -I geckopeach/tools/errors/vowel-formants.py context <dir> [...]     (AA, AO before /r/ and elsewhere)
# <dir>: vowel-render.mjs output; <refdir>: ceiling-ref.py output with ann.json. NOR=1 drops tokens next to /r l w/.
# The renders must be made at 48 kHz (below 22.05 kHz the man's tract is too long). Skill: "Stressed vowels".
import json, sys, os, collections
import numpy as np
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())


def measure(d):
    import parselmouth
    out = []
    for r in json.load(open(os.path.join(d, 'ann.json'))):
        snd = parselmouth.Sound(os.path.join(d, r['wav']))
        if snd.sampling_frequency > 16000: snd = snd.resample(16000)
        fm = snd.to_formant_burg(0.005, 5, float(os.environ.get('FMAX', 5000)), 0.025, 50)
        for p in r['phones']:
            if p['p'] not in VOW: continue
            t0, dur = p['t0'], p['t1'] - p['t0']
            tr = np.array([[fm.get_value_at_time(j, t0 + dur * k / 10) for j in (1, 2, 3)] for k in range(1, 10)], float)
            out.append({k: p[k] for k in ('p', 'stress', 'func', 'final', 'prevP', 'nextP', 'nextSameWord', 'word')}
                       | {'id': r['id'], 'dur': round(dur, 4), 'tr': np.round(np.nan_to_num(tr, nan=0), 0).tolist()})
    json.dump(out, open(os.path.join(d, 'vow.json'), 'w'))
    print(len(out), 'vowels in', d)


def load(d): return json.load(open(os.path.join(d, 'vow.json')))


def med(rs):
    tr = np.array([r['tr'] for r in rs], float); tr[tr == 0] = np.nan
    return np.nanmedian(tr, 0), np.median([r['dur'] for r in rs]) * 1000


def compare(dirs):
    def key(rows):
        c = collections.Counter(); out = {}
        for r in rows:
            out[(r['id'], c[r['id']])] = r; c[r['id']] += 1
        return out
    K = [key(load(d)) for d in dirs]
    common = set(K[0]).intersection(*[set(k) for k in K[1:]])
    nor = os.environ.get('NOR')
    print('| vowel | n | source | dur ms | F1 20/50/80 % | F2 20/50/80 % | F3 50 % |\n|---|---|---|---|---|---|---|')
    for v in (os.environ.get('VS') or 'AA,AE,AO,AH,EH,IH,IY,UW,OW,EY,ER,UH').split(','):
        ks = [k for k in common if K[0][k]['p'] == v and K[0][k]['stress'] in (1, 2) and not K[0][k]['func']
              and (not nor or (K[0][k]['nextP'] not in ('R', 'L') and K[0][k]['prevP'] not in ('R', 'W', 'L')))]
        for d, Kd in zip(dirs, K):
            if not ks: continue
            m, du = med([Kd[k] for k in ks])
            f = lambda j: '/'.join(f'{m[i][j]:.0f}' for i in (1, 4, 7))
            print(f'| {v} | {len(ks)} | {os.path.basename(d.rstrip("/"))} | {du:.0f} | {f(0)} | {f(1)} | {m[4][2]:.0f} |')


def context(dirs):
    for d in dirs:
        R = [r for r in load(d) if r['stress'] in (1, 2) and not r['func']]
        for v in ('AA', 'AO'):
            for lab, rs in ((v + ' before R', [r for r in R if r['p'] == v and r['nextP'] == 'R']),
                            (v + ' elsewhere', [r for r in R if r['p'] == v and r['nextP'] not in ('R', 'L') and r['prevP'] not in ('R', 'W', 'L')])):
                if not rs: continue
                m, du = med(rs)
                f = lambda j: '/'.join(f'{m[i][j]:.0f}' for i in (1, 4, 7))
                print(f'{os.path.basename(d.rstrip("/"))}: {lab:14s} n={len(rs):3d} dur {du:3.0f} ms  F1 {f(0)}  F2 {f(1)}  F3 {f(2)}')


mode, args = sys.argv[1], sys.argv[2:]
if mode == 'measure': [measure(d) for d in args]
elif mode == 'compare': compare(args)
else: context(args)
