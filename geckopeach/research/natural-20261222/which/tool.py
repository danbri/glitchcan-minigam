"""A recording gets other times and another pitch curve. Rules: README.md, section 4. Two tools: change(..., tool='psola') = overlap-add of Praat, 'world' = pyworld.
  python3 tool.py choice [out folder]     the choice of the tool: eight sentences to the times and the pitch of rms and back"""
import sys
import librosa, pyworld
from parselmouth.praat import call
from scipy.signal import resample_poly
from people import *
FS = 48000; VOWEL = set('AA AE AH AO AW AX AY EH ER EY IH IX IY OW OY UH UW'.split()); GLIDE = set('W Y R L'.split()); STOP = set('P T K B D G DX CH JH'.split()); NASAL = set('M N NG'.split())
kind = lambda p: 'v' if p in VOWEL else 'g' if p in GLIDE else 's' if p in STOP else 'n' if p in NASAL else '_' if p == '_' else 'f'
def match(A, B):
    """pairs (i, j) of two phone lists by the least cost; None = no partner"""
    c = lambda a, b: 0 if a == b else 9 if '_' in (a, b) else .5 if kind(a) == kind(b) else 1.2
    n, m = len(A), len(B); D = np.zeros((n + 1, m + 1)); D[:, 0] = np.arange(n + 1) * .8; D[0] = np.arange(m + 1) * .8
    for i in range(1, n + 1):
        for j in range(1, m + 1): D[i, j] = min(D[i - 1, j - 1] + c(A[i - 1], B[j - 1]), D[i - 1, j] + .8, D[i, j - 1] + .8)
    o = []; i, j = n, m
    while i or j:
        if i and j and abs(D[i, j] - D[i - 1, j - 1] - c(A[i - 1], B[j - 1])) < 1e-9: i -= 1; j -= 1; o.append((i, j))
        elif i and abs(D[i, j] - D[i - 1, j] - .8) < 1e-9: i -= 1; o.append((i, None))
        else: j -= 1; o.append((None, j))
    return o[::-1]
def units(S, T, new=.08):
    """units [start, end in the source, length in the target, sounds, pause?]; new = shortest pause that is a pause of its own"""
    U = []
    for i, j in match([p[0] for p in S], [p[0] for p in T]):
        s = S[i][2] - S[i][1] if i is not None else 0.; t = T[j][2] - T[j][1] if j is not None else 0.; q = (S[i] if i is not None else T[j])[0]; U.append([s, t, [q], q == '_' and max(s, t) >= new, i is None or j is None])
    def join(k, l): a, b = sorted((k, l)); U[a] = [U[a][0] + U[b][0], U[a][1] + U[b][1], U[a][2] + U[b][2], False, False]; U.pop(b)
    k = 0
    while k < len(U):  # a sound without a partner, and a very short pause, go to a neighbour
        if not U[k][3] and (U[k][4] or U[k][2] == ['_']): l = k - 1 if k and not U[k - 1][3] else k + 1; join(k, l); k = 0
        else: k += 1
    k = 0
    while k + 1 < len(U):  # no border between a vowel and /w y r l/ or another vowel
        a, b = kind(U[k][2][-1]), kind(U[k + 1][2][0])
        if not U[k][3] and not U[k + 1][3] and a in 'vg' and b in 'vg': join(k, k + 1)
        else: k += 1
    ln = lambda u: abs(np.log(max(u[1], 1e-4) / max(u[0], 1e-4)))
    while True:
        bad = [k for k, u in enumerate(U) if not u[3] and not LIMIT[0] <= u[1] / max(u[0], 1e-4) <= LIMIT[1]]
        if not bad: break
        k = max(bad, key=lambda k: ln(U[k])); near = [l for l in (k - 1, k + 1) if 0 <= l < len(U) and not U[l][3]]; assert near, U; join(k, min(near, key=lambda l: abs(np.log((U[l][1] + U[k][1]) / (U[l][0] + U[k][0])))))
    return U
def world(x, fs):
    f, t = pyworld.harvest(x, fs, f0_floor=60., f0_ceil=300.); f = pyworld.stonemask(x, f, t, fs); return f, t, pyworld.cheaptrick(x, f, t, fs), pyworld.d4c(x, f, t, fs)
def mixed(y, g, back, f, end):
    """PSOLA with own marks: in voice each new period is the mix of the two periods of the recording round its place; in hiss 10 ms pieces each 5 ms from places moved by chance (up to 4 ms)"""
    r = np.random.default_rng(0); n = int(end * FS); z = np.zeros(n + FS); w = np.zeros(n + FS); y = np.pad(y, FS // 10); o = FS // 10; d = np.diff(g); t = 0.
    def grain(c, a, b, at, v):  # centre in the source (s), length of the two sides (samples), place in the new sound (samples)
        i = int(round(c * FS)) + o; h = np.r_[.5 - .5 * np.cos(np.pi * np.arange(a) / a), .5 + .5 * np.cos(np.pi * np.arange(b) / b)]; q = y[i - a:i + b]; l = at - a; k = max(0, -l); q, h = q[k:], h[k:]; e = len(q); z[l + k:l + k + e] += v * q[:len(h)] * h[:e]; w[l + k:l + k + e] += v * h[:e]
    while t < end:
        s = float(back(t)); k = int(np.searchsorted(g, s)) - 1; at = int(round(t * FS))
        if 0 <= k < len(d) and d[k] < 1 / 57:
            u = (s - g[k]) / d[k]; p = 1 / float(f(t))
            for j, v in ((k, 1 - u), (k + 1, u)):
                if v > .02: a = d[j - 1] if j > 0 and d[j - 1] < 1 / 57 else d[min(j, len(d) - 1)]; b = d[j] if j < len(d) and d[j] < 1 / 57 else a; grain(g[j], int(min(a, 1.2 * p) * FS), int(min(b, 1.2 * p) * FS), at, v)
            t += p
        else: j = r.uniform(-.004, .004) if abs((float(back(min(t + .005, end))) - s) / .005 - 1) > .02 else 0.; lo = g[k] + .005 if 0 <= k < len(g) else 0; hi = g[k + 1] - .005 if k + 1 < len(g) else 1e9; c = s + j if lo < s + j < hi else s; grain(max(c, 0), 240, 240, at, 1.); t += .005
    return (z / np.maximum(w, .6))[:n]
def rubber(y, xs, ys, t, st):
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + '/a.wav', y, FS, 'FLOAT'); open(d + '/t', 'w').write(''.join('%d %d\n' % (a * FS, b * FS) for a, b in sorted(set(zip(xs[1:-1], ys[1:-1]))))); open(d + '/p', 'w').write('0 %.3f\n' % st[0] + ''.join('%d %.3f\n' % (a * FS, b) for a, b in zip(t, st)))
        subprocess.run(['rubberband', '-3', '-F', '-D', str(ys[-1]), '-M', d + '/t', '--pitchmap', d + '/p', d + '/a.wav', d + '/b.wav'], check=True, capture_output=True); return sf.read(d + '/b.wav')[0]
LIMIT = [.4, 2.5]
def change(x, fs, S, T, C, tool, new=.08):
    """x (fs) with the sounds S gets the times of the sounds T (scaled to the length of S) and the pitch curve C = (times on the clock of T, Hz). -> sound (48 kHz), sounds S at their new times, facts"""
    x = resample_poly(x, FS // fs, 1); s0, s1 = S[0][1], S[-1][2]; t0 = T[0][1]; k = (s1 - s0) / (T[-1][2] - t0); T = [[p, (a - t0) * k + s0, (b - t0) * k + s0] for p, a, b in T]; U = units(S, T, new); own = curve(x, FS); med = middle(own); ct = (C[0] - t0) * k + s0; cf = np.log(C[1] / np.median(C[1]))
    # the room noise of the recording for a new pause; a pause that goes away is cut out; then only real stretches are left
    quiet = x[:int(max(s0 - .01, .02) * FS)]; at = s0; parts = [x[:int(s0 * FS)]]; A = [(0., 0.), (s0, s0)]; V = []; now = s0; out = s0
    for u in U:
        a = x[int(at * FS):int((at + u[0]) * FS)]; at += u[0]; n = u[0]
        if u[3] and (u[0] < 1e-6 or u[1] < 1e-6 or not LIMIT[0] <= u[1] / u[0] <= LIMIT[1]): z = int(u[1] * FS); a = np.tile(np.r_[quiet, quiet[::-1]], z // (2 * len(quiet)) + 1)[:z] if u[0] < 1e-6 else np.tile(np.r_[a, a[::-1]], z // (2 * len(a)) + 1)[:z]; n = u[1]
        parts.append(a); V.append((now, now + n, out, out + u[1])); now += n; out += u[1]
    y = np.concatenate(parts + [x[int(at * FS):]]); spl = any(u[3] and abs(v[1] - v[0] - u[0]) > 1e-6 for u, v in zip(U, V)); xs = [0., s0] + [v[1] for v in V] + [len(y) / FS]; ys = [0., s0] + [v[3] for v in V] + [V[-1][3] + len(y) / FS - V[-1][1]]; xs, ys = np.array(xs), np.array(ys); to = lambda t: np.interp(t, xs, ys); back = lambda t: np.interp(t, ys, xs); goal = lambda t: np.interp(t, ct, cf); up = 1.
    own2 = curve(y, FS); smooth = lambda t: np.interp(t, own2[0], np.log(own2[1]))
    if tool in ('psola', 'mix'):
        snd = parselmouth.Sound(y, FS); man = call(snd, 'To Manipulation', .005, 60, 300)
        pp = call(man, 'Extract pulses'); g = np.array([call(pp, 'Get time from index', i + 1) for i in range(int(call(pp, 'Get number of points')))]); m, d = (g[1:] + g[:-1]) / 2, np.diff(g); ok = d < 1 / 60 * 1.05; m, d = m[ok], d[ok]
        own_ = np.clip(-np.log(d) - smooth(m), -.04, .04); dur = call('Create DurationTier', 'd', 0, len(y) / FS)
        for a, b, c, e in zip(xs, xs[1:], ys, ys[1:]):
            if b - a > 1e-4: r = max((e - c) / (b - a), 1e-3); call(dur, 'Add point', a + 1e-5, r); call(dur, 'Add point', b - 1e-5, r)
        call([man, dur], 'Replace duration tier')
    elif tool == 'world': y16 = resample_poly(y, 1, 3); f0, tt, sp, ap = world(y16, 16000)
    for _ in range(4):
        if tool == 'psola':
            pt = call('Create PitchTier', 'p', 0, len(y) / FS)
            for a, r in zip(m, own_): call(pt, 'Add point', float(a), float(med * up * np.exp(goal(to(a)) + r)))
            call([man, pt], 'Replace pitch tier'); z = call(man, 'Get resynthesis (overlap-add)').values[0]
        elif tool == 'mix': z = mixed(y, g, back, lambda t: med * up * np.exp(goal(t) + np.interp(back(t), m, own_)), ys[-1])
        elif tool == 'rubber': z = rubber(y, xs, ys, own2[0], 12 / np.log(2) * (np.log(med * up) + goal(to(own2[0])) - np.log(own2[1])))
        else:
            q = np.arange(0, ys[-1], .005); w = back(q) / .005; l = np.clip(np.floor(w).astype(int), 0, len(f0) - 2); r = np.clip(w - l, 0, 1)[:, None]; mix = lambda v: np.exp((1 - r) * np.log(np.maximum(v[l], 1e-16)) + r * np.log(np.maximum(v[l + 1], 1e-16))); near = np.clip(np.round(w).astype(int), 0, len(f0) - 1)
            z = pyworld.synthesize(np.ascontiguousarray(np.where(f0[near] > 0, med * up * np.exp(goal(q)), 0.)), np.ascontiguousarray(mix(sp)), np.ascontiguousarray(mix(ap)), 16000, 5.); z = resample_poly(z, 3, 1)
        got = middle(curve(z, FS)) / med
        if abs(got - 1) < .005: break
        up /= got
    un = [(v[1] - v[0], v[3] - v[2]) for v, u in zip(V, U) if not u[3]]; w = np.array([b for _, b in un]); lr = np.log(np.array([b / a for a, b in un])); mu = (w * lr).sum() / w.sum(); q = np.arange(s0, V[-1][3], .01); v = np.interp(back(q), own2[0], np.arange(len(own2[0]))); vo = np.abs(own2[0][np.round(v).astype(int)] - back(q)) < .006; dp = 12 / np.log(2) * (goal(q) - smooth(back(q)) + np.log(med)); dp = dp[vo] - np.median(dp[vo])
    return z, [[p, float(to(a)), float(to(b))] for p, a, b in S] if not spl else None, dict(units=len(U), stretch=float(np.sqrt((w * (lr - mu) ** 2).sum() / w.sum())), most=[float(np.exp(lr.min())), float(np.exp(lr.max()))], pitch=float(np.abs(dp).mean()), pauses=[[round(u[0], 3), round(u[1], 3)] for u in U if u[3]], median=float(got * med))
mel = lambda x: 10 * np.log10(librosa.feature.melspectrogram(y=(x / np.sqrt(np.mean(x ** 2))).astype(np.float32), sr=16000, n_fft=512, win_length=400, hop_length=160, n_mels=80, fmin=60, fmax=7300) + 1e-3)  # as in ../ladder2/dist.py
def dist(z, x): z = resample_poly(z, 1, 3); n = min(len(z), len(x)); return min(np.abs(mel(np.roll(z[:n], -k)) - mel(x[:n])).mean() for k in range(-80, 81, 16))
def hnr(x, fs): h = parselmouth.Sound(np.asarray(x, float), fs).to_harmonicity_cc(.01, 75, .1, 1.).values; return float(h[h > -100].mean())
if __name__ == '__main__' and sys.argv[1] == 'choice':
    o = sys.argv[2] if len(sys.argv) > 2 else W + 'which/choice'; M = {t: [] for t in ('psola', 'world')}
    for i in DEV:
        x, S = sound('bdl', i), phones('bdl', i); T, y = phones('rms', i), sound('rms', i); own = curve(x, 16000); sf.write(o + '/' + 'rec/' + i + '.wav', x, 16000) if os.path.isdir(o + '/rec') else (os.makedirs(o + '/rec', exist_ok=True), sf.write(f'{o}/rec/{i}.wav', x, 16000))
        for t in M:
            a, _, _ = change(x, 16000, S, S, own, t); z, S2, f = change(x, 16000, S, T, curve(y, 16000), t, new=9.); b, _, _ = change(resample_poly(z, 1, 3), 16000, S2, S, own, t, new=9.)
            for n, v in (('same', a), ('rms', z), ('back', b)): os.makedirs(f'{o}/{t}-{n}', exist_ok=True); sf.write(f'{o}/{t}-{n}/{i}.wav', v, FS, 'FLOAT')
            M[t].append((dist(a, x), dist(b, x), hnr(a, FS) - hnr(x, 16000), hnr(b, FS) - hnr(x, 16000), hnr(z, FS) - hnr(x, 16000))); print(i, t, np.round(M[t][-1], 2), 'stretch %.2f (%.2f to %.2f) pitch %.1f st, units %d' % (f['stretch'], *f['most'], f['pitch'], f['units']), flush=True)
    for t, v in M.items(): v = np.array(v); print(t, 'n', len(v), 'distance same %.2f, there and back %.2f dB; harmonics to noise, change: same %+.1f, back %+.1f, rms times %+.1f dB' % tuple(v.mean(0)))
