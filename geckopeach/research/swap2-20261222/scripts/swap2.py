"""Replacement test 2: make the hybrids, then judge them one judge at a time (one model in memory).
  python3 -I swap2.py make  <work> <base> <tier>            # <work>/<base>/ from ref2.py and render2.mjs -> <work>/clips/<base>/<tier>/<id>.npz
  python3 -I swap2.py judge <work> <base> <tier> <judge> <out.jsonl> [--conds a,b]
  python3 -I swap2.py list
Base bdl has donor rms; base aew has donor bdl. Method of the frames, joins and levels: tools/swap.py (WORLD, 16 kHz, 5 ms).
Names: E = engine, R = the base recording, D = the donor (a second man, moved to the base's phone times).
  fix:<part>  engine with the real part        fixD:<part>  engine with the donor's part
  brk:<part>  recording with the engine's part hum:<part>   recording with the donor's part
  a suffix ':old' = the engine of 2026-12-20 (master 92546e23) in place of the present one.
Parts of tools/swap.py: b0-2.5k, b2.5-8k, edge15, edge30, mid15, mid30, vow, stop, closure, release, lrwy, nas, fric, dtw, env.
New parts, envelope only. Each phone has a node at its centre (diphthong: at 30 and 70 %; stop and affricate: centre of the
closure and centre of the release; also the pauses). The node value is the mean log envelope over 20 ms. P = the nodes joined
by straight lines (the SHAPES), M = envelope - P (the MOVEMENT). shp = P from the other signal, mov = M from the other
signal; shp@k, mov@k = only the nodes, or only the frames, of class k. shp + mov = env.
  Before the split every envelope gets a floor, 40 dB under the base's median vowel frame in each bin: the engine's closures are
  digital silence, and without the floor a small error in time gives a burst of up to 40 dB. For the same reason
  a hybrid may not be louder, in a bin, than the louder of its two signals within 30 ms.
  lin:<x>  P of x alone, no M.  law:<x>  the nodes of x held, with 60 ms cosine changes centred on the recorded boundaries.
Prosody: three letters, envelope, timing, f0, as in the first test (E = engine rule); RRD = the donor's f0 (scaled to the
base's median); RDR = the donor's phone times; RDD both."""
import argparse, importlib.util, json, os, sys, time
import numpy as np
from scipy.ndimage import maximum_filter1d
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('swap', os.path.join(HERE, '../../../tools/swap.py')); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
from geckopeach.harness import judges, mos, text  # noqa: E402  (swap.py sets the path)
from geckopeach.harness.audio import load16k  # noqa: E402

DONOR = {'bdl': 'rms', 'aew': 'bdl'}
CL = ['vow', 'stop', 'lrwy', 'nas', 'fric']
MAINP = ['env', 'b0-2.5k', 'b2.5-8k', 'edge15', 'edge30', 'mid30'] + CL + ['dtw', 'shp', 'mov']
SPLIT = [f'{o}@{k}' for o in ('shp', 'mov') for k in CL]
OLDP = [p for p in MAINP if p not in ('env', 'b2.5-8k')]
F = lambda op, ps, s='': [f'{op}:{p}{s}' for p in ps]
VAR = ['fast15', 'fast20', 'fastq15', 'fastc15', 'hyper12', 'hyper08', 'lead10']
VARA = ['fast15', 'fastc15', 'hyper12', 'rate12', 'rate12fast15']
REL = ['relL', 'relF', 'relLF']
TIERS = {
    'W': ['rawA:' + v for v in VARA],  # added after the first scores: variants at the engine's own times, no WORLD (base raw:Ap)
    'X': [f'rawA:{v}' for v in REL] + [f'rawB:{v}' for v in REL],  # added after the first scores: earlier openings, raw (bases raw:Ap, raw:B)
    'V': ['ERR:' + v for v in VAR],  # added after the first scores: engine variants of variants.mjs, as ERR
    'A': ['raw:rec', 'raw:B', 'raw:Ap', 'RRR', 'ERR', 'EEE', 'REE'] + F('fix', MAINP) + F('fix', SPLIT),
    'O': ['raw:B:old', 'ERR:old', 'EEE:old'] + F('fix', OLDP, ':old'),
    'B': ['RRE', 'RER', 'EER', 'ERE', 'RRD', 'RDR', 'RDD', 'lin:R', 'lin:E', 'lin:D', 'law:R', 'law:E', 'law:D', 'fix:closure', 'fix:release', 'fix:mid15']
         + ['EcR']  # added after the first scores of tier A: the rule-timing frames of the engine moved to the recorded times
         + F('brk', MAINP[:-2] + ['closure', 'release', 'mid15']) + F('hum', MAINP + ['closure', 'release', 'mid15']) + F('fixD', MAINP + SPLIT + ['closure', 'release']),
    'S': ['raw:rec', 'raw:B', 'RRR', 'ERR'] + F('fix', OLDP) + F('fix', SPLIT) + F('brk', ['edge15', 'edge30', 'mid30'] + CL) + F('hum', ['edge15', 'edge30', 'mid30'] + CL + ['shp', 'mov']) + F('fixD', ['b0-2.5k', 'edge15', 'edge30', 'mid30', 'vow', 'stop', 'shp', 'mov']),
}
FLOOR = 40  # dB; see above
SUB = None  # --ids: a JSON list of prompt ids
DIPH = set('AY AW OY EY OW'.split())


class It(m.Item):
    def __init__(s, d, r, donor, dd, need):
        s.id, s.text, s.ph, s.ref, s.ltas = r['id'], r['text'], r['phones'], r, None
        L = lambda c: load16k(os.path.join(d, c, s.id + '.wav'))
        s.segs = {k: json.load(open(os.path.join(d, f'segs-A{k}.json')))[s.id] for k in ({''} | ({'-old'} if '-old' in need else set()))}
        s.raw = {'rec': load16k(os.path.join(d, r['wav']))}
        n = len(s.raw['rec']); s.S = {'R': m.analyse(s.raw['rec'])}; s.n = len(s.S['R'].v)
        q = m.analyse(load16k(os.path.join(dd, donor['wav'])))
        assert [p['p'] for p in donor['phones']] == [p['p'] for p in s.ph]
        s.phD = donor['phones']; s.S['D'] = m.warp(q, m.pairs(s.phD), m.pairs(s.ph), s.n); s.f0D = s.S['D'].f0.copy(); s.S['D'].f0 = s.S['R'].f0.copy()
        for c in need:
            if c == '-old': continue
            s.raw[c] = L(c); s.S[c] = m.analyse(s.raw[c], None if c[0] == 'A' else n)
        for c, x in s.S.items():
            ph = s.segs['-old' if c.endswith('-old') else ''] if c[0] == 'A' else s.ph
            x.ls -= np.median(m.energy(x.ls)[m.classmask(len(x.v), ph, 'vow')]) * np.log(10) / 10
        s.M = s.masks(); s.masks = lambda: s.M
        s.nodes(); s.memo = {}
        s.floor = np.median(s.S['R'].ls[s.M['vow']], 0) - FLOOR * np.log(10) / 10

    def nodes(s):
        """Times and classes of the nodes; the release start of a stop is the one of masks()."""
        T, K = [], []
        rel = s.M['release']; t = np.arange(s.n) * m.DT; prev = 0.0
        def pause(a, b):
            if b - a > .02: T.append((a + b) / 2); K.append('pause')
        for p in s.ph:
            pause(prev, p['t0']); prev = p['t1']; a, b = p['t0'], p['t1']; k = next(k for k, v in m.CLASSES.items() if p['p'] in v)
            if k == 'stop':
                i = np.flatnonzero((t >= a) & (t < b) & rel); tb = t[i[0]] if len(i) else b
                if tb - a > .0075: T.append((a + tb) / 2); K.append(k)
                if b - tb > .0075: T.append((tb + b) / 2); K.append(k)
            elif p['p'] in DIPH: T += [a + .3 * (b - a), a + .7 * (b - a)]; K += [k, k]
            else: T.append((a + b) / 2); K.append(k)
        pause(prev, s.n * m.DT)
        s.nt, s.nk = np.array(T), np.array(K); s.t = t

    def at(s, x):
        """Node values of an envelope: mean over 20 ms (5 frames)."""
        i = np.clip(np.rint(s.nt / m.DT).astype(int), 2, s.n - 3); return np.mean([x.ls[i + d] for d in (-2, -1, 0, 1, 2)], 0)

    def path(s, V):
        j = np.clip(np.searchsorted(s.nt, s.t) - 1, 0, len(s.nt) - 2)
        w = np.clip((s.t - s.nt[j]) / (s.nt[j + 1] - s.nt[j]), 0, 1)[:, None]; return V[j] * (1 - w) + V[j + 1] * w

    def law(s, V):
        """Each node held; a raised-cosine change of 60 ms (less when the nodes are closer) centred on the boundary between two nodes."""
        e = sorted({x for p in s.ph for x in (p['t0'], p['t1'])} | {s.t[i] for i in np.flatnonzero(np.diff(s.M['release'].astype(int)) == 1) + 1})
        o = np.repeat(V[:1], s.n, 0)
        for j in range(len(s.nt) - 1):
            a, b = s.nt[j], s.nt[j + 1]; c = [x for x in e if a <= x <= b]; c = c[len(c) // 2] if c else (a + b) / 2
            h = max(.005, min(.03, c - a, b - c)); w = np.clip((s.t - c + h) / (2 * h), 0, 1); w = (.5 - .5 * np.cos(np.pi * w))[:, None]
            o = o * (1 - w) + V[j + 1] * w
        return o

    def dec(s, c):
        if c not in s.memo:
            x = s.S[c].copy(); x.ls = np.maximum(x.ls, s.floor); V = s.at(x); s.memo[c] = (V, x.ls - s.path(V))
        return s.memo[c]

    def make2(s, c):
        if c.startswith('ERR:') and c[4:] in VAR: return m.synth(s.S['B-' + c[4:]], s.S['R'].f0)
        old = c.endswith(':old'); c = c[:-4] if old else c; o = '-old' if old else ''
        S = s.S; R, D = S['R'], S['D']
        if c.startswith('raw:'): return s.raw[c[4:] if c == 'raw:rec' else c[4:] + o]
        pr, pd = m.pairs(s.ph), m.pairs(s.phD)
        if c == 'RRR': return m.synth(R)
        if c == 'ERR': return m.synth(S['B' + o], R.f0)
        if c == 'ERE': return m.synth(S['Bt'])
        if c == 'EcR': return m.synth(m.warp(S['Ap'], m.pairs(s.segs['']), pr, s.n), R.f0)
        if c == 'RRE': return m.synth(R, S['Bt'].f0)
        if c[0] in 'RE' and len(c) == 3 and c[1] == 'E':
            q = S[('Ap' if c[2] == 'E' else 'Af') + o]; return m.synth(m.warp(R, pr, m.pairs(s.segs[o]), len(q.v)) if c[0] == 'R' else q, q.f0)
        if c in ('RRD', 'RDR', 'RDD'):
            v = R.v; f = R.f0 if c[2] == 'R' else s.f0D * np.exp(np.median(np.log(R.f0[v])) - np.median(np.log(s.f0D[v])))
            q = R.copy(); q.f0 = f
            if c[1] == 'D': n = int((pd[-1][1] + .25) / m.DT); q = m.warp(q, pr, pd, n)
            return m.synth(q)
        op, k = c.split(':'); src = {'R': R, 'D': D, 'E': S.get('B')}
        if op in ('lin', 'law'):
            q = src[k].copy(); V = s.dec({'E': 'B'}.get(k, k))[0]; q.ls = s.path(V) if op == 'lin' else s.law(V); return m.synth(q, R.f0)
        an, bn = {'fix': ('B' + o, 'R'), 'fixD': ('B' + o, 'D'), 'brk': ('R', 'B' + o), 'hum': ('R', 'D')}[op]; a, b = S[an], S[bn]
        q = a.copy(); p, _, cl = k.partition('@')
        if p in ('shp', 'mov'):
            (Va, Ma), (Vb, Mb) = s.dec(an), s.dec(bn)
            if p == 'shp': q.ls = s.path(np.where((s.nk == cl)[:, None], Vb, Va) if cl else Vb) + Ma
            else: w = m.ramp(s.M[cl])[:, None] if cl else 1; q.ls = s.path(Va) + Ma + w * (Mb - Ma)
            q.ls = np.minimum(q.ls, maximum_filter1d(np.maximum(a.ls, b.ls), 13, axis=0))
        elif k in s.M: q = m.mix(a, b, m.ramp(s.M[k]))
        elif k in m.BANDS: w = s.bandw(k); q.ls = a.ls * (1 - w) + b.ls * w
        elif k == 'dtw': u = s.dtw(a, b); q = m.warp(a, [(x * m.DT, x * m.DT) for x in u], [(i * m.DT, i * m.DT) for i in range(s.n)], s.n)
        elif k == 'env': q.ls = b.ls
        else: raise KeyError(c)
        return m.synth(q, R.f0)


def refs(work, base):
    P = lambda s: {r['id']: r for r in json.load(open(os.path.join(work, s, 'ref.json')))}
    a, d = P(base), P(DONOR[base]); f = [os.path.join(work, base, x) for x in ('bad.json', 'bad-old.json')]
    bad = {i for x in f if os.path.exists(x) for i, _ in json.load(open(x))}
    bad |= {i for i in a if i in d and [p['p'] for p in a[i]['phones']] != [p['p'] for p in d[i]['phones']]}
    sub = SUB and set(json.load(open(SUB)))
    return [(a[i], d[i]) for i in a if i in d and i not in bad and (not sub or i in sub)]


def items(work, base, need):
    for r, d in refs(work, base): yield It(os.path.join(work, base), r, d, os.path.join(work, DONOR[base]), need)


def make(a):
    out = os.path.join(a.work, 'clips', a.base, a.tier); os.makedirs(out, exist_ok=True); C = TIERS[a.tier]
    need = {'A': ['B', 'Ap'], 'O': ['-old', 'B-old', 'Ap-old'], 'B': ['B', 'Bt', 'Ap', 'Af'], 'S': ['B'], 'V': ['B-' + v for v in VAR]}.get(a.tier)
    if a.tier in 'WX':
        for r, _ in refs(a.work, a.base): np.savez_compressed(os.path.join(out, r['id'] + '.npz'), **{c: np.round(load16k(os.path.join(a.work, a.base, c[3] + '-' + c[5:], r['id'] + '.wav')) * 32767).astype(np.int16) for c in C})
        return
    for r, d in refs(a.work, a.base):
        f = os.path.join(out, r['id'] + '.npz')
        if os.path.exists(f): continue
        t0 = time.time(); it = It(os.path.join(a.work, a.base), r, d, os.path.join(a.work, DONOR[a.base]), need); o = {}
        for c in C:
            x = np.asarray(it.make2(c), np.float32); assert np.isfinite(x).all(), c
            o[c] = np.round(x * (32000 / max(1e-9, np.abs(x).max()))).astype(np.int16)
        np.savez_compressed(f + '.tmp.npz', **o); os.rename(f + '.tmp.npz', f); print(r['id'], round(time.time() - t0, 1), 's', flush=True)


def judge(a):
    done = set()
    if os.path.exists(a.out):
        for l in open(a.out): o = json.loads(l); done.add((o['b'], o['id'], o['c'], o['j']))
    C = a.conds.split(',') if a.conds else TIERS[a.tier]
    th = 2 if os.getloadavg()[0] < 3 else 1  # the machine is shared
    J = mos.get(a.judge, threads=th) if a.judge == 'utmos22' else judges.get('hubert-large' if a.judge == 'ctc' else a.judge, threads=th)
    out = open(a.out, 'a'); t0 = time.time(); k = 0
    for r, _ in refs(a.work, a.base):
        Z = np.load(os.path.join(a.work, 'clips', a.base, a.tier, r['id'] + '.npz')); ref = text.normalise(r['text'])
        for c in C:
            if (a.base, r['id'], c, a.judge) in done: continue
            x = Z[c].astype(np.float32) / 32768; o = {'b': a.base, 'id': r['id'], 'c': c, 'j': a.judge}; k += 1
            if a.judge == 'utmos22': o['v'] = round(J.score(x), 4)
            else:
                if a.judge == 'ctc':
                    z = m.ctc_run(J, x); lab = m.ctc_labels(J, r['text']); lp = m.log_softmax(z.astype(np.float64)); o['v'] = round(float(m.ctc_nll(lp, lab, J.blank)) / len(lab), 5); o['h'] = m.greedy(J, z)
                else: o['h'] = J.transcribe(x)
                o['e'], o['n'] = text.edits(ref, text.normalise(o['h'])), len(ref)
            out.write(json.dumps(o) + '\n')
        out.flush()
    print(a.base, a.tier, a.judge, k, 'clips', round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['make', 'judge', 'list'])
    for x in ('work', 'base', 'tier', 'judge', 'out'): ap.add_argument(x, nargs='?')
    ap.add_argument('--conds'); ap.add_argument('--ids'); a = ap.parse_args(); SUB = a.ids
    if a.cmd == 'list': print({k: (len(v), v) for k, v in TIERS.items()})
    else: {'make': make, 'judge': judge}[a.cmd](a)
