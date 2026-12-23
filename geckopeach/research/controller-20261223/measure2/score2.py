#!/usr/bin/env python3
"""The gate of 2026-12-23, second form: the four old parts (gate/score.py, not changed) AND the direct measures of the sound (direct.py). One command:

    nice -n 10 python3 score2.py <folder of <id>.wav> [--texts texts.json] [--rec <folder>] [--json out.json]

ids of T20 (bdl-b0004 ...): the texts and the values of the recording are known (paired, as before). Any other text: give --texts {id: text or {text, say}}; then the four old parts have fixed limits (no recording of the same text is necessary).
--rec: recordings of the SAME person and the SAME sentences (T20: found by itself when the folder of the gate work is there): adds the paired limit for the pitch movement.
Prints each part with its limit. Exit code: 0 PASS, 1 FAIL, 2 NOT SURE, 3 too few sentences (20 are necessary). Values are kept in <folder>/score.json and <folder>/direct.json. About 1.5 s of CPU for each second of speech.
A PASS is not a proof that a person hears a person. The words are not checked (join/words.py). Rules, tests and limits: README.md in this folder."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, json, argparse, glob, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../gate']
import direct as D, limits as L, score as S
G = json.load(open(H + '/../gate/gate.json'))['limits']; B = json.load(open(H + '/../gate/baselines.json')); T20 = open(H + '/../t20.txt').read().split(); REC = '/home/user/wt-diff-dl/gate/base/rec'
RB = np.array([B['rec'][i][0] for i in T20]); ABS = {k: G[k] + float(m) for k, m in zip(S.K, RB.mean(0))}; PAIR = float(np.log(.7))   # fixed limits = the recordings of T20 (mean) + the old limits; pitch movement at least 0.7 of the same person
WHAT = dict(spread='pitch: spread, semitones', slope='pitch: speed of the movement, semitones/s', reg1='regular over irregular voice, 70-700 Hz, dB', reg2='  the same, 700-2500 Hz, dB', reg3='  the same, 2500-7000 Hz, dB', jitter='change from period to period, %', am='slow level changes 15-80 Hz, dB', line='one strong frequency in them (ring), dB', len='spread of the phone lengths (ln)', level='spread of the vowel levels, dB')
def old(X, paired):
    """rows (name, value, SE, limit, word) of the four old parts"""
    m, s = S.ms(X); return [(k, a, b, l, 'over' if a > l else 'ok' if a + 1.73 * b <= l else 'not sure') for k, a, b, l in zip(S.K, m, s, (G if paired else ABS).values())]
def run(d, texts=None, rec=None, parts=True, quiet=False):
    J = json.load(open(H + '/limits.json')); q = D.folder(d, texts); I = sorted(q); p = (lambda *a: None) if quiet else print; t20 = set(I) <= set(T20); w = []; out = dict(dir=d, n=len(I))
    if parts:
        o = S.folder(d.rstrip('/'), None); X = np.array([o[i][0] for i in I]); v = X - np.array([B['rec'][i][0] for i in I]) if t20 else X; R = old(v, t20); w += [r[4] for r in R]; m, s = S.ms(S.wm(X)); out.update(old=[list(map(str, r[:1])) + [float(z) for z in r[1:4]] + [r[4]] for r in R], ear=[float(m[-1]), float(s[-1])])
        p(f'{d}: n = {len(I)}. ear x 100: {100 * m[-1]:.0f} +- {100 * s[-1]:.0f}\n1. The four old parts, ' + ('value minus the recording of the same sentence' if t20 else 'value itself (no recording of these texts)')); [p('   %-9s %+5.2f +- %.2f   limit %5.2f   %s' % r) for r in R]
    V = D.mse([q[i] for i in I]); f = D.pitch([q[i] for i in I]); M = L.judge(J['measures'], {k: a for k, (a, b) in V.items()}, f); out.update(f0=f, direct={k: dict(value=r[0], se=V[k][1], z=r[1], word=r[4]) for k, r in M.items()}); w += [r[4] if r[4] == 'ok' else 'not sure' if 'not sure' in r[4] else 'over' for r in M.values()]
    p('2. Direct measures against 18 real speakers (z: distance from the mean of people with this pitch, %.0f Hz, in SD)' % f)
    for k, (a, z, lo, hi, u) in M.items(): c = [L.limit(J['measures'], k, b, f) if np.isfinite(f) else np.nan for b in (0, lo, hi)]; p('   %-45s %6.2f +- %.2f  z %+5.1f   people %6.2f (%s to %.2f)   %s' % (WHAT[k], a, V[k][1], z, c[0], '-' if lo < -50 else '%.2f' % c[1], c[2], u))
    if rec is None and t20 and os.path.isdir(REC): rec = REC
    if rec:
        b = D.folder(rec, texts, set(I)); K = [i for i in I if i in b and b[i]['spread'] and q[i]['spread'] is not None]; p('3. Pitch movement against the same person and sentence (limit 0.70)')
        for k in ('spread', 'slope'):
            if len(K) < .6 * len(I): p('   %-9s not measurable   over' % k); w.append('over'); continue
            r = np.array([np.log(max(q[i][k], .02) / b[i][k]) for i in K]); m, e = r.mean(), r.std(ddof=1) / len(r) ** .5; u = 'over' if m < PAIR else 'ok' if m - 1.73 * e > PAIR else 'not sure'; w.append(u); out.setdefault('pair', {})[k] = [float(np.exp(m)), float(np.exp(m) * e), u]; p('   %-9s %.2f +- %.2f   %s' % (k, np.exp(m), np.exp(m) * e, u))
    r = 'FAIL' if 'over' in w else 'NOT SURE' if 'not sure' in w else 'PASS'; out['result'] = r; bad = [a[0] for a in out.get('old', []) if a[4] == 'over'] + [f'{k} {a["word"]}' for k, a in out['direct'].items() if a['word'] != 'ok' and 'sure' not in a['word']] + [f'{k} against the person' for k, a in out.get('pair', {}).items() if a[2] == 'over']; out['bad'] = bad
    p('RESULT:', r, '(' + ', '.join(bad) + ')' if bad else '', '' if len(I) >= 20 else '(NOT VALID: fewer than 20 sentences)'); return out
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('dir'); a.add_argument('--texts'); a.add_argument('--rec'); a.add_argument('--json'); a.add_argument('--no-old', action='store_true'); a = a.parse_args()
    o = run(a.dir.rstrip('/'), json.load(open(a.texts)) if a.texts else None, a.rec, not a.no_old)
    if a.json: json.dump(o, open(a.json, 'w'), indent=0)
    sys.exit(3 if o['n'] < 20 else {'PASS': 0, 'FAIL': 1, 'NOT SURE': 2}[o['result']])
