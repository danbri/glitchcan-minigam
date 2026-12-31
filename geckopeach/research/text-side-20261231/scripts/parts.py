"""The teacher's parts for the exchange, and the teacher's own sound with our parts (Kokoro cut into front, melody and sound: natural-20261222/kokoro/kok.py).
  python3 parts.py times <woman|man> <texts.json> <times.json>                     lengths of the teacher (t), another voice (x), another reading of the teacher (r)
  python3 parts.py pics <woman|man> <own.json> <out folder> <number of the part>/<of> [melody: o or t]   for learning: pictures of the teacher's sound with our lengths and our melody (levels of the teacher), files pics-*.xz as in text-20261229/scripts/feat.py
  python3 parts.py sounds <woman|man> <own.json of own.mjs> <times.json> <out folder> [keys, e.g. ttt,ott]   for each key (lengths, melody, levels): <out>/<key>/1/<id>.wav (16 kHz) and <out>/parts.json
Sources: t teacher, o ours, x another voice moved to the middle and the spread of the teacher's pitch, r another reading, h the older networks. The melody of t, x and r for other lengths comes from Kokoro's own melody part.
Lengths go in as whole steps of 25 ms; the picture is then moved to the exact times. parts.json: id -> key -> phones, duration, hz, en, picture."""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../text-20261229/scripts', H + '/../../natural-20261222/kokoro']
import numpy as np, scipy.signal as ss, soundfile as sf
import kok; from kok import Kokoro, phrases; from labels import label, STEP, HALF; from feat import raw, level; kok.W = os.environ.get('KOKORO_WORK', kok.W)
Z = json.load(open(H + '/../../../ci/sound/hear.json')); MU, SD = np.array(Z['mean']), np.array(Z['spread']); VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
VOICES = dict(woman=('af_heart', 'af_bella'), man=('am_michael', 'am_fenrir')); OTHER = 40  # symbols: the manner of a longer text for r
what, who, *rest = sys.argv[1:]; K = {k: Kokoro(v, threads=2) for k, v in zip('tx', VOICES[who])}; K['x'].S = K['t'].S; K['r'] = K['t']
def style(k, u): z = K[k]; n = min(len(u) - 3, len(z.pack) - 1); return z.pack[min(n + OTHER, len(z.pack) - 1)] if k == 'r' else z.pack[n]
def front(k, u): d, f, n = K['t'].run('front', input_ids=np.array([[q[0] for q in u]], np.int64), style=style(k, u), speed=np.array([1.], np.float32)); return d.reshape(-1).astype(int), f.reshape(-1), n.reshape(-1)
def melody(k, u, d): f, n = K['t'].run('melody', input_ids=np.array([[q[0] for q in u]], np.int64), style=style(k, u), **{kok.DUR: np.asarray(d, np.float32)[None]}); return f.reshape(-1), n.reshape(-1)
ft = lambda n: (np.arange(n) + .5) * HALF - .004
def sounds_of(L): return [dict(p=p, t0=round(a, 5), t1=round(b, 5)) for p, a, b in zip(L['p'], L['t0'], L['t1'])]
def pauses_of(L): return [int(v > 0) for v in L['pause']]
if what == 'times':
    T = json.load(open(rest[0])); P = phrases(T); O = {}; ST = {k: [] for k in 'tx'}
    for i, p in P.items():
        u = K['t'].units(p); O[i] = {}
        for k in 'txr': d, f, n = front(k, u); L = label(u, p, d, f, n); O[i][k] = dict(phones=sounds_of(L), pauses=pauses_of(L), dur=len(n) * HALF, steps=d.tolist()); h = np.array(L['hz']); ST[k].append(12 * np.log2(h[h > 0] / 100)) if k in 'tx' else 0
    q = {k: (float(np.concatenate(v).mean()), float(np.mean([w.std() for w in v]))) for k, v in ST.items()}; O['_range'] = q; json.dump(O, open(rest[1], 'w')); print(who, len(P), 'texts; middle and spread of the pitch, semitones over 100 Hz:', q); sys.exit()
PICS = what == 'pics'
if PICS: sys.path.insert(0, H + '/../../natural-20261222/speakers'); from mdata import env, rise, key, STOPS; from feat import inputs, segments, level as even; from feat import savepics, loadpics; rest = [rest[0], '', *rest[1:]]
OWN = json.load(open(rest[0])); T = {} if PICS else json.load(open(rest[1])); RG = T.pop('_range', None); out = rest[2]; keys = rest[3].split(',') if len(rest) > 3 else ['ttt']; F = out + '/parts.json'; J = json.load(open(F)) if os.path.exists(F) else {}; os.makedirs(out, exist_ok=True); P = phrases({i: d['text'] for i, d in OWN.items()})
def fit(u, p, d0, L0, goal, rounds=12):
    """whole steps for each symbol, so that the sounds have the times `goal` (moved as a block to the teacher's first sound)"""
    b0 = np.array([L0['t0'], L0['t1']]).T.ravel(); g = np.array([[q['t0'], q['t1']] for q in goal]).ravel(); g = g - g[0] + b0[0]; e0 = np.cumsum(d0) * STEP; want = g.copy(); best = (9e9,)
    for _ in range(rounds):
        keep = np.r_[True, np.diff(b0) > 1e-4]; x, y = b0[keep], np.maximum.accumulate(want[keep]); e = np.interp(e0, x, y); e = np.where(e0 > x[-1], y[-1] + e0 - x[-1], np.where(e0 < x[0], e0, e)); s = np.round(e / STEP).astype(int); d = np.maximum(np.diff(np.r_[0, s]), (d0 > 0).astype(int)); f, n = melody('t', u, d); L = label(u, p, d, f, n); a = np.array([L['t0'], L['t1']]).T.ravel(); r = g - a; q = np.abs(r[::2]).mean()
        if q < best[0]: best = (q, d, L)
        want = want + .6 * np.clip(r, -.05, .05)
    return best
def picture(x, n, goal=None, have=None):
    y = level(x.astype(np.float64)); Y = (raw(y, n + 60) - MU) / SD
    if goal is None: return Y[:n]
    t = np.arange(n) * .01; w = np.interp(t, goal, have); w = np.where(t > goal[-1], have[-1] + t - goal[-1], np.where(t < goal[0], have[0] + t - goal[0], w)) / .01; w = np.clip(w, 0, len(Y) - 2); k = w.astype(int); a = (w - k)[:, None]; return (1 - a) * Y[k] + a * Y[k + 1]
err = []
if PICS:
    ids = list(P)[int(rest[3].split('/')[0])::int(rest[3].split('/')[1])]; m = rest[4] if len(rest) > 4 else 'o'
    for c in range(0, len(ids), 64):
        fn = f"{out}/pics-{rest[3].replace('/', 'of')}-{m}-{c // 64:02d}.xz"; O = {}; RO = []
        if os.path.exists(fn): continue
        for i in ids[c:c + 64]:
            try:
                p, o = P[i], OWN[i]['o']; u = K['t'].units(p); d0, f0, n0 = front('t', u); L0 = label(u, p, d0, f0, n0); assert L0['p'] == [q['p'] for q in o['phones']]; r, d, L = fit(u, p, d0, L0, o['phones'], 5); f1, n = melody('t', u, d); t = ft(len(n))
                have = np.array([L['t0'], L['t1']]).T.ravel(); goal = np.array([[a['t0'], a['t1']] for a in o['phones']]).ravel(); kp = np.r_[True, np.diff(goal) > 1e-4]; have, goal = np.maximum.accumulate(have[kp]), goal[kp]; to = np.where(t > have[-1], goal[-1] + t - have[-1], np.where(t < have[0], goal[0] + t - have[0], np.interp(t, have, goal))); on = f1 > 40; on &= f1 > .55 * np.median(f1[on]); h = np.array(o['hz'])
                f = np.where(on, np.interp(to, ft(len(h)), h), f1) if m == 'o' else f1; x = ss.resample_poly(K['t'].sound(u, d, f, n), 2, 3); dur = round(int(round(o['duration'] / HALF)) * HALF, 4); N = int(dur * 100) + 2; Y = picture(x, N, goal, have) * SD + MU; tt = ft(int(round(dur / HALF))); bk = np.where(tt > goal[-1], have[-1] + tt - goal[-1], np.where(tt < goal[0], have[0] + tt - goal[0], np.interp(tt, goal, have)))
                # the stops of this sound, their times moved to ours: id, number of the sound, sound, key of the table, open or not, length, open after its start (s), depth (dB)
                q = dict(L, hz=np.where(on, f, 0).tolist(), en=n.tolist(), phrases=p); D_ = len(x) / 16000; al = segments(q, D_); F = inputs(q, D_, 1.5)[1]; e = env(even(x.astype(float))); mv = lambda s: float(np.where(s > have[-1], goal[-1] + s - have[-1], np.where(s < have[0], goal[0] + s - have[0], np.interp(s, have, goal))))
                for k, (s_, tt_, j_) in enumerate(al):
                    if s_ not in STOPS: continue
                    z = rise(e, tt_[0], tt_[3]); t1 = al[k + 1][1][0] if k + 1 < len(al) else tt_[3]; F_ = F[min(len(F) - 1, int((tt_[0] + t1) / 2 * 100))]; ok = z is not None and z[0] >= 6 and z[1] / 1000 - tt_[0] > .008; g0 = o['phones'][j_]
                    RO.append([i, j_, 'D' if s_ == 'DX' else s_, key(al, k, F_[15], F_[17]), bool(ok), round(g0['t1'] - g0['t0'], 5), round(mv(z[1] / 1000) - g0['t0'], 5) if z else 0, round(float(min(z[0], 40)), 2) if z else 0])
                O[i] = dict(p=L['p'], w=L['w'], t0=[a['t0'] for a in o['phones']], t1=[a['t1'] for a in o['phones']], pause=L['pause'], hz=np.where(np.interp(bk, t, on.astype(float)) > .5, np.interp(bk, t[on], f[on]), 0).round(2).tolist(), en=np.interp(bk, t, n).round(3).tolist(), phrases=p, text=OWN[i]['text'], dur=dur, pic=Y); err.append(r)
            except AssertionError: print('left out', i)
        json.dump(RO, open(fn[:-3] + '.stops.json', 'w')); savepics(fn, O); print(fn, len(O), 'ms %.1f' % (1e3 * np.mean(err)), flush=True)
    sys.exit()
for i, p in P.items():
    o = J.setdefault(i, {}); q = OWN[i]
    for key in keys:
        if key in o: continue
        l, m, v = key; u = K['t'].units(p); src = l if l in 'txr' else 't'; d0, f0, n0 = front(src, u); L0 = label(u, p, d0, f0, n0)
        if l in 'txr': d, L = d0, L0
        else:
            if l + 'fit' not in o: r = fit(u, p, d0, L0, q[l]['phones']); o[l + 'fit'] = [round(r[0], 5), r[1].tolist()]; err.append(r[0])
            d = np.array(o[l + 'fit'][1])
        ft_, nt = melody('t' if m in 'oh' else m, u, d); tt_, n = melody(v if v in 'txr' else 't', u, d); L = label(u, p, d, tt_, n) if l not in 'txr' else L; t = ft(len(n)); goal = have = None
        if l in 'oh': g = q[l]['phones']; ph = g; dur = q[l]['duration']; have = np.array([L['t0'], L['t1']]).T.ravel(); goal = np.array([[a['t0'], a['t1']] for a in g]).ravel(); kp = np.r_[True, np.diff(goal) > 1e-4]; have, goal = np.maximum.accumulate(have[kp]), goal[kp]
        else: ph = sounds_of(L); dur = len(n) * HALF
        to = lambda s: s if goal is None else np.where(s > have[-1], goal[-1] + s - have[-1], np.where(s < have[0], goal[0] + s - have[0], np.interp(s, have, goal)))  # Kokoro's time -> ours
        back = lambda s: s if goal is None else np.where(s > goal[-1], have[-1] + s - goal[-1], np.where(s < goal[0], have[0] + s - goal[0], np.interp(s, goal, have)))
        f = ft_.copy(); on = tt_ > 40; med = np.median(tt_[on]); on &= tt_ > .55 * med
        if m in 'xr' and m != 't': f = np.where(ft_ > 40, ft_, tt_); f = np.where(f > .55 * np.median(ft_[ft_ > 40]), f, np.median(ft_[ft_ > 40]))
        if m == 'x': a, b = RG['x'], RG['t']; f = 100 * 2 ** ((b[0] + (12 * np.log2(f / 100) - a[0]) * b[1] / a[1]) / 12)
        if m in 'oh':
            own = q[m if m == l else f'{m}@{l}']; h = np.array(own['hz']); f = np.interp(to(t), ft(len(h)), h)
        f = np.where(on, f, tt_) if m != 't' else tt_ if v == 't' else np.where(on, ft_, tt_)
        if v in 'oh':
            lv = q[v if v == l else f'{v}@{l}']['levels']; c = lambda a, b: n[(t >= a + .2 * (b - a)) & (t <= b - .2 * (b - a))]; V = [(k, float(c(a, b).mean() if len(c(a, b)) else np.interp((a + b) / 2, t, n))) for k, (s, a, b) in enumerate(zip(L['p'], L['t0'], L['t1'])) if s in VOW]; mv = np.mean([a for _, a in V]); assert len(V) == len(lv); D = [2 / .8686 * w - (a - mv) for (_, w), (_, a) in zip(lv, V)]; mid = [(L['t0'][k] + L['t1'][k]) / 2 for k, _ in V]; n = n + np.where(n > -1, np.interp(t, mid, D), 0)
        y = K['t'].sound(u, d, f, n); x = ss.resample_poly(y, 2, 3); N = int(round(dur * 100)) + 2; os.makedirs(f'{out}/{key}/1', exist_ok=True); sf.write(f'{out}/{key}/1/{i}.wav', x.astype(np.float32), 16000, subtype='FLOAT')
        tt = ft(int(dur / HALF) + 2); hz = np.where(np.interp(back(tt), t, on.astype(float)) > .5, np.interp(back(tt), t[on], f[on]), 0); o[key] = dict(phones=ph, duration=round(float(dur), 5), hz=hz.round(2).tolist(), en=np.interp(back(tt), t, n).round(3).tolist(), picture=picture(x, N, goal, have).round(3).tolist())
    json.dump(J, open(F + '.t', 'w')); os.replace(F + '.t', F)
print(who, keys, 'ready;', 'error of the start of a sound with whole steps, mean ms %.1f, worst sentence %.1f' % (1e3 * np.mean(err), 1e3 * np.max(err)) if err else '')
