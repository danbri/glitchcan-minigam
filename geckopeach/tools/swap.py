"""Replacement test: swap parts of the signal between a recording and the engine, and judge the hybrids.
  python3 -I geckopeach/tools/swap.py prep  <dir> [--donor <rmsdir>]         # long-term spectra (ltas.npz)
  python3 -I geckopeach/tools/swap.py score <dir> <out.jsonl> --judges ctc,parakeet-tdt,utmos22 [--conds a,b] [--shard i/n]
  python3 -I geckopeach/tools/swap.py wav   <dir> <outdir> --conds a,b [--ids a0001,...]
  python3 -I geckopeach/tools/swap.py list
<dir>: tools/ceiling-ref.py (ref.json, recordings), tools/ceiling.mjs render (A, Bt, B) and tools/swap-render.mjs
(Ap, Af, segs-A.json). <rmsdir>: ceiling-ref.py on another ARCTIC speaker, the human control donor.
Analysis and synthesis: WORLD (pyworld: Harvest, CheapTrick, D4C), 16 kHz, 5 ms frames. A frame is (envelope,
aperiodicity, voicing); a hybrid takes parts of the frames from one signal and parts from the other. Level: one gain
per sentence and signal, so that the median vowel-frame energy is equal. Joins: linear ramp over 15 ms in the log
envelope. ctc: negative log-likelihood of the text per character from HuBERT large (CTC forward pass).
Judging runs on the fly; no audio is written by score. Method and results: docs/geckopeach-swap-20261221.md."""
import argparse, json, os, pickle, sys, time
import numpy as np

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
import pyworld as pw  # noqa: E402
from geckopeach.harness import judges, mos, text  # noqa: E402
from geckopeach.harness.audio import load16k, save16k  # noqa: E402

FS, FP = 16000, 5.0
DT = FP / 1000
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
CLASSES = {'vow': VOW, 'lrwy': set('L R W Y'.split()), 'nas': set('M N NG'.split()),
           'stop': set('P T K B D G CH JH'.split()), 'fric': set('F V TH DH S Z SH ZH HH'.split())}
BANDS = {'b0-1k': (0, 1000), 'b1-2.5k': (1000, 2500), 'b2.5-5k': (2500, 5000), 'b5-8k': (5000, 9000), 'b0-2.5k': (0, 2500), 'b2.5-8k': (2500, 9000)}
FREQ = None


class Sig:
    """WORLD frames of one signal: ls = log envelope (power), ap, v = voiced, f0 = Harvest track, unvoiced bridged."""
    def __init__(s, ls, ap, v, f0): s.ls, s.ap, s.v, s.f0 = ls, ap, v, f0
    def copy(s): return Sig(s.ls.copy(), s.ap.copy(), s.v.copy(), s.f0.copy())


def bridge(f0):
    i = np.flatnonzero(f0 > 0)
    return np.interp(np.arange(len(f0)), i, f0[i])


def analyse(x, n=None):
    global FREQ
    x = np.asarray(x, np.float64)
    if n is not None: x = np.pad(x, (0, max(0, n - len(x))))[:n]
    x = x + 1e-6 * np.random.default_rng(0).standard_normal(len(x))  # no log(0) in digital silence
    f0, t = pw.harvest(x, FS, f0_floor=60, f0_ceil=300, frame_period=FP)
    f0 = pw.stonemask(x, f0, t, FS)
    sp = pw.cheaptrick(x, f0, t, FS)
    ap = pw.d4c(x, f0, t, FS)
    FREQ = np.arange(sp.shape[1]) * FS / 2 / (sp.shape[1] - 1)
    return Sig(np.log(sp + 1e-14), ap, f0 > 0, bridge(f0))


def synth(s, f0=None):
    f = np.where(s.v, s.f0 if f0 is None else f0, 0.0)
    ap = np.where(s.v[:, None], s.ap, 1.0)
    y = pw.synthesize(np.ascontiguousarray(f), np.ascontiguousarray(np.exp(s.ls)), np.ascontiguousarray(ap), FS, FP)
    return y.astype(np.float32)


def energy(ls): return 10 * np.log10(np.exp(ls).sum(1))  # dB


def mask(n, segs):
    m = np.zeros(n, bool)
    t = np.arange(n) * DT
    for a, b in segs: m |= (t >= a) & (t < b)
    return m


def ramp(m):
    """0/1 frame mask to weights with a linear ramp centred on each edge (0.25, 0.5, 0.75 over 15 ms)."""
    return np.convolve(np.pad(m.astype(float), 2, mode='edge'), [0, .25, .5, .25, 0], 'same')[2:-2] if m.any() else m.astype(float)


def mix(a, b, w):
    """Frames of a where w = 0, of b where w = 1 (whole frames: envelope, aperiodicity, voicing; f0 stays a's)."""
    W = w[:, None]
    # voicing changes hands at w = 0.5; ap of an unvoiced frame is 1
    aa, ab = np.where(a.v[:, None], a.ap, 1.0), np.where(b.v[:, None], b.ap, 1.0)
    return Sig(a.ls * (1 - W) + b.ls * W, aa * (1 - W) + ab * W, np.where(w > 0.5, b.v, a.v), a.f0.copy())


def warp(s, src, dst, n):
    """Move frames from segment times src to dst (lists of (t0, t1), same phones); n output frames."""
    xs = np.maximum.accumulate(np.array([e for p in dst for e in p]) + 1e-7 * np.arange(2 * len(dst)))
    ys = np.array([e for p in src for e in p])
    t = np.arange(n) * DT
    u = np.interp(t, xs, ys)
    u = np.where(t < xs[0], ys[0] + t - xs[0], np.where(t > xs[-1], ys[-1] + t - xs[-1], u))
    u = np.clip(u / DT, 0, len(s.v) - 1.001)
    i = u.astype(int); w = (u - i)[:, None]
    ap = np.where(s.v[:, None], s.ap, 1.0)
    return Sig(s.ls[i] * (1 - w) + s.ls[i + 1] * w, ap[i] * (1 - w) + ap[i + 1] * w, s.v[np.rint(u).astype(int)],
               s.f0[i] * (1 - w[:, 0]) + s.f0[i + 1] * w[:, 0])


def pairs(ph): return [(p['t0'], p['t1']) for p in ph]


def classmask(n, ph, k): return mask(n, [(p['t0'], p['t1']) for p in ph if p['p'] in CLASSES[k]])


class Item:
    """All signals of one sentence, analysed once, on the recording's clock (R, B, Bt, D) or the rule clock (Ap, Af)."""
    def __init__(it, d, r, segsA, donor=None, ddir=None, ltas=None):
        it.ref, it.id, it.text = r, r['id'], r['text']
        ph = it.ph = r['phones']
        it.phA = segsA[r['id']]
        cache = os.path.join(d, 'cache-' + r['id'] + '.pkl')
        if os.path.exists(cache):
            global FREQ
            o = pickle.load(open(cache, 'rb')); it.raw, it.n, it.nA = o['raw'], o['n'], o['nA']
            it.S = {c: Sig(v[0].astype(np.float64), v[1].astype(np.float64), v[2], v[3]) for c, v in o['S'].items()}
            it.ltas = ltas; FREQ = np.arange(it.S['R'].ls.shape[1]) * FS / 2 / (it.S['R'].ls.shape[1] - 1)
            return
        L = lambda c: load16k(os.path.join(d, c, r['id'] + '.wav'))
        it.raw = {'rec': load16k(os.path.join(d, r['wav'])), 'A': L('A'), 'B': L('B'), 'Bt': L('Bt'), 'Ap': L('Ap'), 'Af': L('Af')}
        n = len(it.raw['rec'])
        it.S = {'R': analyse(it.raw['rec'])}
        for c in ('B', 'Bt'): it.S[c] = analyse(it.raw[c], n)
        for c in ('Ap', 'Af'): it.S[c] = analyse(it.raw[c])
        it.n, it.nA = len(it.S['R'].v), min(len(it.S['Ap'].v), len(it.S['Af'].v))
        if donor:
            q = analyse(load16k(os.path.join(ddir, donor['wav'])))
            assert [p['p'] for p in donor['phones']] == [p['p'] for p in ph], r['id']
            it.S['D'] = warp(q, pairs(donor['phones']), pairs(ph), it.n)
            it.S['D'].f0 = it.S['R'].f0.copy()
        # Level: median vowel-frame energy to 0 dB for every signal.
        for c, s in it.S.items():
            m = classmask(len(s.v), it.phA if c in ('Ap', 'Af') else ph, 'vow')
            s.ls -= np.median(energy(s.ls)[m]) * np.log(10) / 10
        it.ltas = ltas
        pickle.dump({'raw': it.raw, 'n': it.n, 'nA': it.nA, 'S': {c: (s.ls.astype(np.float16), s.ap.astype(np.float16), s.v, s.f0)
                     for c, s in it.S.items()}}, open(cache, 'wb'), protocol=4)

    def masks(it):
        n, ph = it.n, it.ph
        M = {k: classmask(n, ph, k) for k in CLASSES}
        M['pause'] = ~mask(n, pairs(ph))
        e = sorted({x for p in ph for x in (p['t0'], p['t1'])})
        M['edge30'] = mask(n, [(x - .03, x + .03) for x in e]); M['mid30'] = ~M['edge30']
        M['edge15'] = mask(n, [(x - .015, x + .015) for x in e]); M['mid15'] = ~M['edge15']
        # Stops: the release starts 10 ms before the largest 10 ms energy rise above 1 kHz in the recording.
        hi = 10 * np.log10(np.exp(it.S['R'].ls[:, FREQ > 1000]).sum(1))
        clo, rel = [], []
        for p in ph:
            if p['p'] not in CLASSES['stop']: continue
            i0, i1 = int(p['t0'] / DT), min(n - 1, int(p['t1'] / DT))
            rise = hi[min(n - 1, i0 + 2):i1 + 1] - hi[i0:i0 + len(hi[min(n - 1, i0 + 2):i1 + 1])]
            tb = max(p['t0'], (i0 + int(np.argmax(rise))) * DT - .005) if len(rise) else p['t0']
            clo.append((p['t0'], tb)); rel.append((tb, p['t1']))
        M['son'] = M['vow'] | M['lrwy'] | M['nas']; M['obs'] = ~M['son']
        M['closure'], M['release'] = mask(n, clo), mask(n, rel)
        it.share = {k: float(m.mean()) for k, m in M.items()}
        return M

    def bandw(it, k):
        a, b = BANDS[k]
        w = np.clip((FREQ - a) / 200 + .5, 0, 1) * np.clip((b - FREQ) / 200 + .5, 0, 1)
        return w[None, :] if a else np.clip((b - FREQ) / 200 + .5, 0, 1)[None, :]

    def make(it, c):
        """Audio of condition c (CONDS)."""
        S = it.S; R, B = S['R'], S['B']
        if c.startswith('raw:'): return it.raw[c[4:]]
        rule_f0 = S['Bt'].f0
        if c == 'RRR': return synth(R)
        if c == 'ERR': return synth(B, R.f0)
        if c == 'ERE': return synth(S['Bt'])
        if c == 'RRE': return synth(R, rule_f0)
        if c in ('EEE', 'EER', 'REE', 'RER', 'EwE'):
            n = it.nA
            f = S['Ap' if c[2] == 'E' else 'Af'].f0[:n]
            if c[0] == 'R': s = warp(R, pairs(it.ph), pairs(it.phA), n)
            elif c == 'EwE': s = warp(B, pairs(it.ph), pairs(it.phA), n)
            else: s = S['Ap' if c[2] == 'E' else 'Af']; s = Sig(s.ls[:n], s.ap[:n], s.v[:n], s.f0[:n])
            return synth(s, f)
        if c == 'EcR': return synth(warp(S['Ap'], pairs(it.phA), pairs(it.ph), it.n), R.f0)
        op, k = c.split(':')
        if op in ('ffix', 'fbrk', 'fhum'): return it.filt(op, k)
        if op in ('ruleB', 'ruleA'): return it.rule(op, k)
        if op == 'mod':  # the recording with one property changed, no engine part
            if k == 'uniform':  # stretched uniformly to the total speech time of the rule timing
                a0, a1, b0, b1 = it.phA[0]['t0'], it.phA[-1]['t1'], it.ph[0]['t0'], it.ph[-1]['t1']
                return synth(warp(R, [(b0, b1)], [(a0, a1)], it.nA))
            s = R.copy()
            if k[0] == 't':  # envelope smoothed over time, Hann window of k[1:] ms (full width at half maximum)
                h = np.hanning(2 * int(int(k[1:]) / FP) + 1); h /= h.sum(); q = len(h) // 2
                s.ls = np.apply_along_axis(lambda v: np.convolve(np.pad(v, q, mode='edge'), h, 'valid'), 0, R.ls)
            else:  # envelope smoothed over frequency, k[1:] Hz
                h = np.hanning(2 * int(int(k[1:]) / FREQ[1]) + 1); h /= h.sum(); q = len(h) // 2
                s.ls = np.apply_along_axis(lambda v: np.convolve(np.pad(v, q, mode='edge'), h, 'valid'), 1, R.ls)
            return synth(s)
        if op == 'hum':  # another person's frames (donor D) in the recording
            s = S['D'] if k == 'all' else mix(R, S['D'], ramp(it.masks()[k]))
            return synth(s, R.f0)
        a, b = (B, R) if op == 'fix' else (R, B)  # fix: engine base, real part put in; brk: the reverse
        M = it.masks()
        if k in M: s = mix(a, b, ramp(M[k]))
        elif k in BANDS: W = it.bandw(k); s = a.copy(); s.ls = a.ls * (1 - W) + b.ls * W
        elif k == 'edge30lo':
            W = ramp(M['edge30'])[:, None] * it.bandw('b0-2.5k'); s = a.copy(); s.ls = a.ls * (1 - W) + b.ls * W
        elif k == 'dtw':  # the base's own frames, moved in time (at most 60 ms) to the best match with the other signal
            u = it.dtw(a, b); s = warp(a, [(x * DT, x * DT) for x in u], [(i * DT, i * DT) for i in range(it.n)], it.n)
        elif k == 'gv':  # sonorant frames: deviation from the mean spectrum scaled per bin to the other signal's SD
            z = np.clip(it.ltas['sd' + ('R' if op == 'fix' else 'B')] / it.ltas['sd' + ('B' if op == 'fix' else 'R')], .5, 2)
            mu = it.ltas['mu' + ('B' if op == 'fix' else 'R')]; W = ramp(M['son'])[:, None]
            s = a.copy(); s.ls = a.ls + W * (z - 1)[None, :] * (a.ls - mu[None, :])
        elif k == 'env': s = a.copy(); s.ls = b.ls
        elif k == 'ap': s = b.copy(); s.ls = a.ls
        elif k in ('nrg', 'shape'):
            g = ((energy(b.ls) - energy(a.ls)) * np.log(10) / 10)[:, None]
            s = a.copy(); s.ls = a.ls + g if k == 'nrg' else b.ls - g
        elif k == 'ltas':
            D = it.ltas['R'] - it.ltas['B']
            s = a.copy(); s.ls = a.ls + (D if op == 'fix' else -D)[None, :]
        else: raise KeyError(c)
        return synth(s, R.f0)


    def dtw(it, a, b, r=12):
        """For each frame of b, the frame index of a that matches it: dynamic time warping within +-r frames on 24
        mel-band log spectra (mean over the sentence removed), path averaged per b frame and smoothed over 25 ms."""
        c = 2595 * np.log10(1 + FREQ / 700); e = np.linspace(c[4], c[-1], 26)
        W = np.maximum(0, 1 - np.abs(c[None, :] - e[1:-1, None]) / (e[1] - e[0])); W /= W.sum(1, keepdims=True)
        def feat(s):
            f = np.maximum(s.ls, s.ls.max() - 14) @ W.T
            return f - f.mean(0)
        A, B, n = feat(a), feat(b), it.n
        C = np.full((n, 2 * r + 1), np.inf)
        for q in range(2 * r + 1):
            i = np.arange(n); j = i + q - r; ok = (j >= 0) & (j < n)
            C[ok, q] = np.sqrt(((B[i[ok]] - A[j[ok]]) ** 2).mean(1)) + .01 * abs(q - r)
        D = np.full_like(C, np.inf); P = np.zeros(C.shape, int); D[0] = C[0]
        for i in range(n):
            for q in range(2 * r + 1):
                if not np.isfinite(C[i, q]): continue
                o = [(D[i - 1, q], 0)] if i else [(0 if q == r else np.inf, 0)]     # both advance
                if i and q + 1 <= 2 * r: o.append((D[i - 1, q + 1] + .05, 1))       # b advances alone
                if q: o.append((D[i, q - 1] + .05, 2))                              # a advances alone
                v, P[i, q] = min(o); D[i, q] = v + C[i, q]
        i, q, path = n - 1, int(np.argmin(D[n - 1])), {}
        while i >= 0:
            path.setdefault(i, []).append(i + q - r)
            if i == 0: break
            k = P[i, q]
            if k == 2: q -= 1
            else: i -= 1; q += k == 1
        u = np.array([np.mean(path[i]) for i in range(n)])
        return np.maximum.accumulate(np.convolve(np.pad(u, 2, mode='edge'), np.ones(5) / 5, 'valid'))

    def rule(it, op, k):
        """Gain rules on the raw engine render, no recording used except to choose the rule. decl: 5 dB linear fall
        from the first phone to the last; pfade: 45 dB down in pauses and after the last phone, 30 ms ramps; both."""
        x = it.raw['B' if op == 'ruleB' else 'Ap'].copy(); ph = it.ph if op == 'ruleB' else it.phA
        t = np.arange(len(x)) / FS; g = np.zeros(len(x))
        if k in ('decl', 'both'): g -= 5 * np.clip((t - ph[0]['t0']) / (ph[-1]['t1'] - ph[0]['t0']), 0, 1)
        if k in ('pfade', 'both'):
            for a, b in [(p['t1'], q['t0']) for p, q in zip(ph, ph[1:]) if q['t0'] - p['t1'] > .04] + [(ph[-1]['t1'], 1e3)]:
                g -= 45 * np.clip((t - a) / .03, 0, 1) * np.clip((b - t) / .03, 0, 1)
        return (x * 10 ** (g / 20)).astype(np.float32)

    def filt(it, op, k):
        """The envelope swap without a vocoder: the raw waveform of the base through a zero-phase time-varying filter
        whose gain is the envelope ratio (other / base) in the chosen frames and bands, so the excitation stays the
        base's own and the unchanged signal is exactly the raw one."""
        a, b, x = (it.S['B'], it.S['R'], it.raw['B']) if op == 'ffix' else (it.S['R'], it.S['B' if op == 'fbrk' else 'D'], it.raw['rec'])
        n = len(it.raw['rec']); x = np.pad(x, (0, max(0, n - len(x))))[:n]
        g = np.clip(b.ls - a.ls, -9.2, 6.9) / 2  # log amplitude, -40 .. +30 dB
        if k == 'nrg': g = g * 0 + ((energy(b.ls) - energy(a.ls)) * np.log(10) / 20)[:, None]
        elif k == 'slow':
            # Phone-level loudness only: the mean level difference per sonorant, joined linearly, held at the ends.
            e = energy(b.ls) - energy(a.ls); T, V = [], []
            for p in it.ph:
                m = mask(len(g), [(p['t0'], p['t1'])])
                if p['p'] in CLASSES['vow'] | CLASSES['lrwy'] | CLASSES['nas'] and m.any(): T.append((p['t0'] + p['t1']) / 2); V.append(e[m].mean())
            g = g * 0 + np.interp(np.arange(len(g)) * DT, T, np.clip(V, -12, 12))[:, None] * np.log(10) / 20
        elif k == 'ltas': g = g * 0 + (it.ltas['R'] - it.ltas['B'])[None, :] * (.5 if op == 'ffix' else -.5)
        elif k in BANDS: g = g * it.bandw(k)
        elif k != 'env': g = g * ramp(it.masks()[k])[:, None]
        N, H = 400, int(FS * DT)  # 25 ms Hann, 5 ms hop, 1024-point FFT (the bins of the envelope)
        w = np.hanning(N + 1)[:N]
        xp = np.pad(x.astype(np.float64), (N // 2, N + 1024)); y = np.zeros(len(xp)); z = np.zeros(len(xp))
        for i in range(len(g)):
            fr = np.zeros(1024); fr[312:712] = xp[i * H:i * H + N] * w
            o = np.fft.irfft(np.fft.rfft(fr) * np.exp(g[i]))
            j = i * H - 312; lo = max(0, -j); hi = min(1024, len(y) - j)
            y[j + lo:j + hi] += o[lo:hi]; z[i * H:i * H + N] += w
        return (y / np.maximum(z, 1e-3))[N // 2:N // 2 + n].astype(np.float32)


PARTS = ['vow', 'lrwy', 'nas', 'stop', 'fric', 'pause', 'closure', 'release', 'edge30', 'mid30']
CONDS = (['raw:rec', 'raw:B', 'raw:A', 'raw:Ap', 'RRR', 'ERR', 'RRE', 'ERE', 'RER', 'EER', 'REE', 'EEE', 'EwE', 'EcR', 'hum:all']
         + ['fix:' + p for p in PARTS] + ['brk:' + p for p in PARTS]
         + [o + ':' + b for o in ('fix', 'brk') for b in list(BANDS)[:4] + ['env', 'nrg', 'shape', 'ltas']]
         + ['hum:' + p for p in ('vow', 'lrwy', 'nas', 'stop', 'fric', 'edge30', 'mid30')])
FCONDS = [o + ':' + k for o in ('ffix', 'fbrk') for k in ['env', 'vow', 'lrwy', 'nas', 'stop', 'fric', 'pause', 'edge30',
          'mid30'] + list(BANDS)[:4] + ['nrg', 'ltas']]
CONDS2 = ['ruleB:decl', 'ruleB:pfade', 'ruleB:both', 'ruleA:decl', 'ruleA:pfade', 'ruleA:both', 'ffix:slow', 'fbrk:slow', 'mod:uniform',
          'mod:t30', 'mod:t60', 'mod:f200', 'mod:f500'] + [o + ':' + k for o in ('fix', 'brk') for k in ('son', 'obs', 'b0-2.5k', 'b2.5-8k')]
CONDS3 = [o + ':' + k for o in ('fix', 'brk', 'hum') for k in ('edge15', 'mid15')] + [o + ':' + k for o in ('fix', 'brk') for k in ('edge30lo', 'dtw', 'gv')]
CONDS4 = ['fhum:env', 'fhum:vow', 'fhum:edge30', 'fhum:nrg']


# ---------- CTC loss ----------

def log_softmax(z):
    z = z - z.max(-1, keepdims=True)
    return z - np.log(np.exp(z).sum(-1, keepdims=True))


def ctc_nll(lp, lab, blank):
    """-log p(lab | lp), CTC forward recursion in the log domain. lp: frames x symbols."""
    ext = np.full(2 * len(lab) + 1, blank); ext[1::2] = lab
    skip = np.zeros(len(ext), bool); skip[3::2] = ext[3::2] != ext[1:-2:2]
    a = np.full(len(ext), -np.inf); a[0], a[1] = lp[0, blank], lp[0, lab[0]]
    for t in range(1, len(lp)):
        b = np.logaddexp(a, np.concatenate([[-np.inf], a[:-1]]))
        c = np.concatenate([[-np.inf, -np.inf], a[:-2]])
        a = np.where(skip, np.logaddexp(b, c), b) + lp[t, ext]
    return -np.logaddexp(a[-1], a[-2])


def ctc_labels(J, s):
    inv = {v: k for k, v in J.itos.items()}
    s = ''.join(ch if ch.isalpha() or ch == "'" else ' ' for ch in s.upper())
    return [inv[ch] for ch in '|'.join(s.split())]


def ctc_run(J, x):
    """Same input conditioning as Judge.transcribe: peak 0.9, 0.25 s pads, zero mean, unit variance."""
    x = np.asarray(x, np.float32); x = x * (0.9 / max(1e-9, np.abs(x).max()))
    x = np.concatenate([judges.PAD, x, judges.PAD])
    x = (x - x.mean()) / np.sqrt(x.var() + 1e-7)
    feed = {'input_values': x[None].astype(np.float32)}
    if 'attention_mask' in J.inputs: feed['attention_mask'] = np.ones((1, len(x)), np.int64)
    return J.sess.run(None, feed)[0][0]


def greedy(J, z):
    out, prev = [], -1
    for i in z.argmax(-1):
        if i != prev and i != J.blank: out.append(J.itos.get(int(i), ''))
        prev = i
    return ''.join(t for t in out if not t.startswith('<')).replace('|', ' ')


# ---------- commands ----------

def load(a):
    refs = json.load(open(os.path.join(a.dir, 'ref.json')))
    segs = json.load(open(os.path.join(a.dir, 'segs-A.json')))
    don = {}
    if a.donor:
        for r in json.load(open(os.path.join(a.donor, 'ref.json'))): don[r['id'].split('-')[-1]] = r
    f = os.path.join(a.dir, 'ltas.npz')
    lt = dict(np.load(f)) if os.path.exists(f) else None
    for r in refs:
        if a.ids and r['id'].split('-')[-1] not in a.ids.split(','): continue
        yield Item(a.dir, r, segs, don.get(r['id'].split('-')[-1]), a.donor, lt)


def prep(a):
    acc, son, share = {}, {}, {}
    for it in load(a):
        m = classmask(it.n, it.ph, 'vow')
        for c in ('R', 'B', 'D'):
            if c in it.S: acc.setdefault(c, []).append(it.S[c].ls[m] if len(it.S[c].v) == it.n else it.S[c].ls[m[:len(it.S[c].v)]])
        M = it.masks()
        for c in 'RB': son.setdefault(c, []).append(it.S[c].ls[M['son']])
        for k, v in it.share.items(): share.setdefault(k, []).append(v * it.n)
        share.setdefault('n', []).append(it.n)
    k = np.hanning(41); k /= k.sum()  # smooth over about 300 Hz
    sm = lambda v: np.convolve(np.pad(v, 20, mode='edge'), k, 'valid')
    np.savez(os.path.join(a.dir, 'ltas.npz'), **{c: sm(np.concatenate(v).mean(0)) for c, v in acc.items()},
             **{'mu' + c: np.concatenate(v).mean(0) for c, v in son.items()}, **{'sd' + c: sm(np.concatenate(v).std(0)) for c, v in son.items()})
    N = sum(share.pop('n'))
    print(json.dumps({k: round(sum(v) / N, 3) for k, v in share.items()}))


def score(a):
    conds = FCONDS if a.conds == 'filter' else CONDS2 if a.conds == 'second' else CONDS3 if a.conds == 'third' else CONDS4 if a.conds == 'fourth' else a.conds.split(',') if a.conds else CONDS
    js = a.judges.split(',')
    done = set()
    if os.path.exists(a.out):
        for l in open(a.out):
            o = json.loads(l); done.add((o['id'], o['c'], o['j']))
    i0, i1 = map(int, a.shard.split('/'))
    J = {}
    f = open(a.out, 'a')
    for k, it in enumerate(load(a)):
        if k % i1 != i0: continue
        t0 = time.time(); nc = 0
        for c in conds:
            todo = [j for j in js if (it.id, c, j) not in done]
            if not todo or (c.startswith('hum') and 'D' not in it.S): continue
            x = it.make(c); nc += 1
            for j in todo:
                if j not in J: J[j] = mos.get(j, threads=1) if j == 'utmos22' else judges.get('hubert-large' if j == 'ctc' else 'w2v2-base' if j == 'ctc2' else j, threads=1)
                o = {'id': it.id, 'c': c, 'j': j}
                if j == 'utmos22': o['v'] = round(J[j].score(x), 4)
                elif j.startswith('ctc'):
                    z = ctc_run(J[j], x); lab = ctc_labels(J[j], it.text)
                    lp = log_softmax(z.astype(np.float64))
                    o['v'] = round(float(ctc_nll(lp, lab, J[j].blank)) / len(lab), 5)  # loss of the text per character
                    o['g'] = round(float(-lp.max(-1).sum()) / len(lab), 5); o['h'] = greedy(J[j], z)
                else: o['h'] = J[j].transcribe(x)
                if 'h' in o: o['e'], o['n'] = text.edits(text.normalise(it.text), text.normalise(o['h'])), len(text.normalise(it.text))
                f.write(json.dumps(o) + '\n')
            f.flush()
        print(it.id, nc, 'conditions', round(time.time() - t0), 's', flush=True)


def wavs(a):
    os.makedirs(a.out, exist_ok=True)
    for it in load(a):
        for c in a.conds.split(','):
            x = it.make(c); save16k(os.path.join(a.out, f"{it.id}-{c.replace(':', '_')}.wav"), mos.level(x))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['prep', 'score', 'wav', 'list'])
    ap.add_argument('dir', nargs='?'); ap.add_argument('out', nargs='?')
    ap.add_argument('--judges', default='ctc,parakeet-tdt,utmos22'); ap.add_argument('--conds'); ap.add_argument('--ids')
    ap.add_argument('--donor'); ap.add_argument('--shard', default='0/1')
    a = ap.parse_args()
    if a.cmd == 'list': print(len(CONDS), *CONDS, len(FCONDS), *FCONDS)
    else: {'prep': prep, 'score': score, 'wav': wavs}[a.cmd](a)
