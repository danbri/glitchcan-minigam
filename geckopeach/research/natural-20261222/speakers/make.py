"""Data of one speaker in the format of ctrl/cdata.py, instants repaired (pros/jitter.py refine), with more fields.  python3 make.py <spk> <planner of the speaker: man|woman> [--old data.pkl]
Input r3spk/<spk>/{ref/ref.json, al.json, al.npz, plan-man.json, plan-woman.json}, split.json. Output r3spk/data/<spk>.pkl and <spk>/make.json (numbers).
Fields of ctrl/data.pkl: x dur idx flt pr gci vo al. x of a speaker with a turned microphone (slt) is multiplied by -1, so the closure has the same sign for all. New: gci0 (instants before the repair), speaker, split, prw (planner of the woman, only for women)."""
import sys, os, json, pickle; os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../ctrl', H + '/../pros', H + '/../diff/scripts', H]; S = '/home/user/wt-diff-dl/r3spk/'
from cdata import features, words_of, close, planner_raw
from jitter import refine
s, pl = sys.argv[1:3]; d = S + s + '/'; old = pickle.load(open(sys.argv[4], 'rb')) if len(sys.argv) > 4 else {}; A = json.load(open(d + 'al.json')); G = np.load(d + 'al.npz'); P = json.load(open(d + 'plan-man.json')); PW = json.load(open(d + 'plan-woman.json')) if pl == 'woman' else {}; SP = json.load(open(S + 'split.json')); D = {}; no = {}; PO = json.load(open(d + 'polarity.json'))['polarity'] if os.path.exists(d + 'polarity.json') else 1; J0, J1, mv, f0 = [], [], [], []; per = {}
for r in json.load(open(d + 'ref/ref.json')):
    i = r['id']
    if i not in P or i not in A or i + '|g' not in G or pl == 'woman' and i not in PW: no[i] = 'no plan, alignment or instants'; continue
    x, fs = sf.read(f'{d}wav/{i}.wav'); x = x * PO; dur = len(x) / 16000; e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); x = x * .08 / np.sqrt(np.mean(x[e > e.max() * .05] ** 2)); a = close(A[i]); g, v = G[i + '|g'], G[i + '|v']; h = g
    try:
        h = refine(x, g, v)
        if np.diff(h).min() < .002 or not np.isfinite(h).all(): no[i] = 'repair: order'; h = g
    except Exception as z: no[i] = 'repair: ' + str(z)[:40]
    idx, flt, pr = features(a, words_of(P[i], r), h, v, P[i], dur); D[i] = dict(x=x.astype(np.float32), dur=dur, idx=idx, flt=flt, pr=pr, gci=h, vo=v, al=a, gci0=g, speaker=s, split=SP[i])
    if PW: D[i]['prw'] = planner_raw(PW[i]['x'], PW[i]['src'], len(idx))
    k = (v[:-1] > 0) & (v[1:] > 0); k = k[1:] & k[:-1]; q = lambda g: np.abs(np.diff(np.log(np.diff(g))))[k]; J0.append(q(g)); J1.append(q(h)); mv.append(np.abs(h - g)[v > 0]); k = (v[:-1] > 0) & (v[1:] > 0); f0.append(1 / np.diff(h)[k]); per[i] = [float((J1[-1] > .1).mean()), float(np.median(f0[-1]))]
    if i in old: o = old[i]; per[i].append(float(max(np.abs(o['x'] - D[i]['x']).max(), np.abs(o['pr'] - pr).max(), np.abs(np.delete(o['flt'], [12, 13], 1) - np.delete(flt, [12, 13], 1)).max(), np.abs(o['idx'] - idx).max(), np.abs(o['gci'] - g).max())))
os.makedirs(S + 'data', exist_ok=True); pickle.dump(D, open(S + f'data/{s}.pkl', 'wb')); J0, J1, mv, f0 = map(np.concatenate, (J0, J1, mv, f0)); m = lambda *w: round(sum(D[i]['dur'] for i in D if D[i]['split'] in w) / 60, 2); c = {}
for i in D: c[D[i]['split']] = c.get(D[i]['split'], 0) + 1
o = dict(speaker=s, polarity=PO, sentences=c, minutes_train=m('train'), minutes_V=m('V'), minutes_T20=m('T20'), f0_median=round(float(np.median(f0)), 1), f0_p5_p95=np.percentile(f0, [5, 95]).round(1).tolist(), steps_over_10pct_before=round(100 * float((J0 > .1).mean()), 2), after=round(100 * float((J1 > .1).mean()), 2), steps_over_5pct_before=round(100 * float((J0 > .05).mean()), 2), after5=round(100 * float((J1 > .05).mean()), 2), median_step_before=round(100 * float(np.median(J0)), 2), median_step_after=round(100 * float(np.median(J1)), 2), moved_ms_median=round(1e3 * float(np.median(mv)), 3), moved_ms_p95=round(1e3 * float(np.percentile(mv, 95)), 3), problems=no, largest_difference_from_old=max([v[2] for v in per.values() if len(v) > 2], default=None)); json.dump({**o, 'per': per}, open(d + 'make.json', 'w')); print(json.dumps(o))
