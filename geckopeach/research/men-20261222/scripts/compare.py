"""Compare one voice of the engine with the seven men.
  python3 -I compare.py <voice> [--repo <checkout>] [--tmp <dir>] [--n 100] [--top 40] [--json out.json]
Renders the 100 CMU ARCTIC sentences of ../sentences.json, aligns them with PocketSphinx, measures them with the code that made ../reference.json and
prints the measures outside the range of the men, largest distance first (d = distance to the mean in SD between men), and a distance for each group
(RMS of d, each |d| cut at 5; a real man left out of the table has about 1.1). Time: about 6 min on one core. Needs numpy, scipy, soundfile,
praat-parselmouth, pyworld, pocketsphinx. For a set of recordings: --dir <dir with ref.json and 16 kHz WAV> in place of the voice.
Phone times: a render uses the PLANNER's times (since 2026-12-22, after the independent check: ../../swap2-20261222/independent-check.md), because PocketSphinx
makes the engine's nasals 32 ms too long and its vowels 17 ms too short (../aligncheck.txt). A recording has PocketSphinx times; its bias is not known. --aligner uses
PocketSphinx for the render too, as in the study: do not fit durations with it. The faults and the reference are in ../reference.json (read notes_on_faults)."""
import argparse, gzip, importlib.util, json, os, subprocess, sys, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
def mod(n):
    sp = importlib.util.spec_from_file_location(n, f'{HERE}/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
ap = argparse.ArgumentParser(); ap.add_argument('voice', nargs='?', default='man'); ap.add_argument('--repo', default=os.path.abspath(HERE + '/../../../..')); ap.add_argument('--tmp'); ap.add_argument('--n', type=int, default=100)
ap.add_argument('--top', type=int, default=40); ap.add_argument('--json'); ap.add_argument('--dir'); ap.add_argument('--tokens', help='a finished token table (measure.py)'); ap.add_argument('--aligner', action='store_true', help='PocketSphinx times for the render, not the planner times'); a = ap.parse_args()
tb = mod('table'); ref = json.load(open(HERE + '/../reference.json'))
if a.tokens: t = tb.load(a.tokens)
else:
    d = a.dir
    if not d:
        d = a.tmp or tempfile.mkdtemp(prefix='men-'); os.makedirs(d, exist_ok=True)
        json.dump(json.load(open(HERE + '/../sentences.json'))[:a.n], open(d + '/list.json', 'w'))
        subprocess.run(['node', HERE + '/engine.mjs', 'render', a.repo, a.voice, d + '/list.json', d], check=True)
        p = mod('prep'); p.engine(d, d + '/list.json'); p.align(d)
    ph = json.load(open(d + '/ref.json')); ok = [r for r in ph if all('pt0' in p for p in r['phones'])]; planned = bool(ok) and not a.aligner
    if planned and len(ok) < len(ph): print(len(ph) - len(ok), 'sentences left out: the phones of the planner and of the aligner differ'); json.dump(ok, open(d + '/ref.json', 'w'))
    print('phone times:', 'planner' if planned else 'PocketSphinx'); t = tb.T(mod('measure').run(d, planned))
v = tb.values(t); g = {}; R = []
for k, r in ref['measures'].items():
    x = v.get(k, np.nan)
    if x != x or not r['sd']: continue
    z = (x - r['mean']) / r['sd']; g.setdefault(k.split('.')[0], []).append(min(abs(z), 5)); R.append((z, k, x, r))
print('group: number of measures, RMS distance'); print('  '.join(f'{k} {len(q)} {np.sqrt(np.mean(np.square(q))):.2f}' for k, q in g.items()))
O = sorted([q for q in R if q[2] > q[3]['hi'] or q[2] < q[3]['lo']], key=lambda q: -abs(q[0])); print(f'{len(O)} of {len(R)} measures are outside the range of the men (by chance about 25 %)')
print(f"{'measure':32s}{'voice':>9s}{'men mean':>10s}{'SD':>8s}{'low':>9s}{'high':>9s}{'d':>7s}")
for z, k, x, r in O[:a.top]: print(f"{k:32s}{x:9.4g}{r['mean']:10.4g}{r['sd']:8.3g}{r['lo']:9.4g}{r['hi']:9.4g}{z:+7.1f}")
if a.json: json.dump({k: dict(value=float(f'{x:.4g}'), d=round(float(z), 2)) for z, k, x, r in R}, open(a.json, 'w'), separators=(',', ':'))
