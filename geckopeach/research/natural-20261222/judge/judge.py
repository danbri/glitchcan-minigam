#!/usr/bin/env python3
"""The judge to use from 2026-12-24 on: the same call as ../ear/ear.py.   0 = real recordings, 1 = our live voices of 2026-12-22, lower is better.

    nice -n 10 python3 judge.py <folder or files ...> [--json out.json] [--ref nobdl] [--no-utmos] [--no-more] [--against <folder>]

`ear` and its four parts are those of ear.py, not changed: no other weights were better for the ratings of people (README.md). New, only for information, not in `ear`:
  noUT     mean of near6, near9 and fault7: UTMOS22 is 65 to 75 % of the variance of `ear` between systems (CHECK.md)
  p808     DNSMOS P.808, another family (higher = better); no judge of the UTMOS22 and WavLM families alone decides
  gv, mov  variation of the envelope in voiced frames and its change in 20 ms, dB (vary.py)
  --against  paired differences to the files with the same name in another folder, with SE
README.md, "Do not use it for", says which questions this judge cannot answer."""
import argparse, os, sys, glob, json, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../ear']; import ear
def main():
    a = argparse.ArgumentParser(); a.add_argument('files', nargs='+'); a.add_argument('--json'); a.add_argument('--ref', default='', choices=['', 'nobdl']); a.add_argument('--no-utmos', action='store_true'); a.add_argument('--no-more', action='store_true'); a.add_argument('--against'); a = a.parse_args()
    import soundfile as sf; import jax; from harness import mos; import vary
    find = lambda p: sorted(glob.glob(p + '/**/*.wav', recursive=True)) if os.path.isdir(p) else [p]; F = [f for p in a.files for f in find(p)]; N = {os.path.basename(f) for f in F}; B = {os.path.basename(f): f for f in find(a.against) if os.path.basename(f) in N} if a.against else {}
    S = ear.scale(a.ref); P, R = ear.models(a.ref); run = jax.jit(ear.raw); ut = None if a.no_utmos else mos.get('utmos22', 1); dn = None if a.no_more else mos.get('dnsmos-p808', 1); out = {}
    for f in F + sorted(set(B.values()) - set(F)):
        x, fs = sf.read(f); x = ear.norm(x, fs, 1); y, m = ear.pad(x); v = dict(zip(('near6', 'near9', 'fault7'), map(float, run(P, R, y, m))))
        if ut: v['utmos'] = 5 - float(ut.score(x))
        v = {k: (q - S[k][0]) / (S[k][1] - S[k][0]) for k, q in v.items()}; v = {'ear': float(np.mean(list(v.values()))), **v}
        if ut: v['noUT'] = (v['near6'] + v['near9'] + v['fault7']) / 3
        if dn: q = vary.measure(x) or dict(gv=np.nan, mov=np.nan); v.update(p808=float(dn.score(np.tile(x, 1 + 144160 // len(x))[:max(len(x), 144160)])), gv=float(q['gv']), mov=float(q['mov']))
        out[f] = v
    if a.json: json.dump({f: out[f] for f in F}, open(a.json, 'w'), indent=0)
    K = list(next(iter(out.values()))); show = lambda n, v: print('%-40s %4d ' % (n[-40:], len(v)) + ' '.join('%6.2f +- %4.2f' % (m, s) for m, s in zip(np.nanmean(v, 0), np.nanstd(v, 0, ddof=1) / len(v) ** .5 if len(v) > 1 else 0 * v[0]))); print('%-40s %4s ' % ('folder (mean +- SE)', 'n') + ' '.join('%14s' % k for k in K)); D = {}
    for f in F: D.setdefault(os.path.dirname(f), []).append(f)
    for d, g in sorted(D.items(), key=lambda q: np.mean([out[f]['ear'] for f in q[1]])):
        show(d, np.array([list(out[f].values()) for f in g])); p = [(f, B[os.path.basename(f)]) for f in g if os.path.basename(f) in B]
        if p: show('   paired difference', np.array([np.array(list(out[f].values())) - np.array(list(out[b].values())) for f, b in p]))
if __name__ == '__main__': main()
