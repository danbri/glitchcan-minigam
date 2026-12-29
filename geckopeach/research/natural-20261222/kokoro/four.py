"""Clips a b c d (part A2 of README.md) as 48 or 24 kHz WAV.   python3 four.py <texts.json> <work folder> [a b c d e]
a Kokoro. b man 3 at the lengths, pauses, pitch (Hz) and vowel levels of Kokoro. c man 3 with its rhythm of today, register and length of the speech of a. d Kokoro at the lengths, pauses, pitch and vowel levels of c.
e man 3 with the pupil of Kokoro (pupil48.json): its lengths, pauses, pitch and vowel levels; one factor and one shift for each text give the length of the speech and the middle pitch of a. 0.45 s between two sentences, as on the page.
Vowel level = dB of the vowel in the SOUND minus the mean of its kind in the same voice (50 texts), minus the mean of the sentence. b: effort line of physics.js, d: the energy input of Kokoro's decoder; both are moved until the levels agree (four rounds)."""
import json, os, subprocess, sys, numpy as np, soundfile as sf, parselmouth
from kok import Kokoro, phrases; from labels import label, HALF, LATE; from swap import steps, levels, kinds, rel, VOW
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../../'; W = '/home/user/wt-diff-dl/kokoro/'; NET = G + 'data/net-man3.bin'
def node(*a): r = subprocess.run(['nice', 'node', *map(str, a)], capture_output=True, text=True); assert r.returncode == 0, r.stderr[-800:]; return r.stdout
def middle(f): p = parselmouth.Sound(f).to_pitch_ac(time_step=.005, pitch_floor=55, pitch_ceiling=300).selected_array['frequency']; return float(np.median(p[p > 0]))
def sayas(T, D, out): json.dump({i: dict(text=T[i], **D[i]) for i in T}, open(out + '.json', 'w')); node(H + '/sayas.mjs', NET, out + '.json', out); return json.load(open(out + '/info.json'))
def voice_kinds():
    f = W + 'kinds.json'
    if not os.path.exists(f):
        L = json.load(open(W + 'l50.json')); o = {}
        for n, t in (('kokoro', lambda i: (L[i]['t0'], L[i]['t1'])), ('man3', lambda i, J=json.load(open(W + 'm50/info.json')): ([p[1] for p in J[i]['phones']], [p[2] for p in J[i]['phones']]))): o[n] = kinds([levels(*sf.read(f"{W}{'k50' if n == 'kokoro' else 'm50'}/{i}.wav"), L[i]['p'], *t(i)) for i in L], [L[i]['p'] for i in L])
        json.dump(o, open(f, 'w'))
    return json.load(open(f))
def match(T, L, D, out, want, kind, rounds=4):
    """man 3 at the times and pitch D with the vowel levels `want` (dB, nan = no vowel)"""
    E = {i: np.zeros(len(L[i]['p'])) for i in T}
    for r in range(rounds + 1):
        for i in T:
            k = [k for k, p in enumerate(L[i]['p']) if p in VOW]; D[i]['effort'] = dict(t=[(D[i]['t0'][j] + D[i]['t1'][j]) / 2 for j in k], v=[float(E[i][j]) for j in k])
        J = sayas(T, D, out); err = []
        for i in T:
            q = [(a + J[i]['zero'] * 0, b) for _, a, b in J[i]['phones']]; g = want[i] - rel(levels(*sf.read(f'{out}/{i}.wav'), L[i]['p'], *zip(*q)), L[i]['p'], kind); err.append(g[np.isfinite(g)]); E[i] = np.clip(E[i] + .7 * np.nan_to_num(g), -14, 8); E[i] -= np.mean([E[i][j] for j, p in enumerate(L[i]['p']) if p in VOW])
        print('   levels, round', r, 'RMS error %.2f dB' % np.sqrt(np.mean(np.concatenate(err) ** 2)), flush=True)
def kokoro_as(K, u, L, own, info, want, kind, rounds=4):
    """Kokoro's sound at the times, pitch and levels of `info` (join/say.mjs): sound, times, error of the starts (s)"""
    t0, t1 = map(np.array, zip(*[(a, b) for _, a, b in info['phones']])); d, z, got = steps(u, own, L['p'], L['w'], t0, t1); e = got + z - t0; f, n = K.melody(u, d); tf = (np.arange(len(f)) + .5) * HALF + z - LATE; g = np.array(info['gci']); tm = (g[1:] + g[:-1]) / 2; hz = np.interp(tf, tm, 1 / np.diff(g)); hz = np.convolve(np.pad(hz, 1, 'edge'), [.25, .5, .25], 'valid'); on = f > max(40, .55 * np.median(f[f > 40])); f2 = np.where(on, hz, f); a0 = t0 + e; a1 = np.r_[a0[1:], t1[-1]]; a1 = np.minimum(a1, np.maximum(t1 + e, a0 + .025)); E = np.zeros(len(t0)); V = [k for k, p in enumerate(L['p']) if p in VOW]
    for r in range(rounds + 1):
        c = np.interp(tf, [(a0[k] + a1[k]) / 2 for k in V], [E[k] for k in V]) if len(V) > 1 else np.zeros(len(tf)); y = K.sound(u, d, f2, n + c / 4.343); q = want - rel(levels(y, 24000, L['p'], a0 - z, a1 - z), L['p'], kind); err = np.sqrt(np.nanmean(q ** 2)); E = np.clip(E + .7 * np.nan_to_num(q), -14, 8); E -= E[V].mean()
    return y, a0 - z, a1 - z, e, err
if __name__ == '__main__':
    T = json.load(open(sys.argv[1])); o = os.path.abspath(sys.argv[2]) + '/'; todo = sys.argv[3:] or list('abcd'); P = phrases(T); K = Kokoro(threads=2); KD = voice_kinds(); [os.makedirs(o + s, exist_ok=True) for s in 'abcd']; U = {i: K.units(P[i]) for i in T}; F = {i: K.front(U[i]) for i in T}; L = {i: label(U[i], P[i], *F[i]) for i in T}
    json.dump(L, open(o + 'labels.json', 'w'))
    if 'a' in todo:
        for i in T: sf.write(f'{o}a/{i}.wav', K.sound(U[i], *F[i]), 24000, 'FLOAT'); print('a', i, K.text(U[i]))
    lev = {i: rel(levels(*sf.read(f'{o}a/{i}.wav'), L[i]['p'], L[i]['t0'], L[i]['t1']), L[i]['p'], KD['kokoro']) for i in T}
    if 'b' in todo: match(T, L, {i: dict(t0=L[i]['t0'], t1=L[i]['t1'], hz=L[i]['hz'], step=HALF) for i in T}, o + 'b', lev, KD['man3'])
    if 'c' in todo:
        J = {}
        for i in T:
            r = p = 1.; goal = L[i]['t1'][-1] - L[i]['t0'][0]; hz = middle(f'{o}a/{i}.wav')
            for z in range(4):
                json.dump({i: T[i]}, open(o + 'c1.json', 'w')); node(H + '/../join/say.mjs', NET, o + 'c1.json', o + 'c', f'rate={r:.4f}', f'pitch={p:.4f}'); q = json.load(open(o + 'c/info.json'))[i]; n = q['phones'][-1][2] - q['phones'][0][1]; m = middle(f'{o}c/{i}.wav')
                if abs(n / goal - 1) < .01 and abs(m / hz - 1) < .01: break
                r *= n / goal; p *= hz / m
            J[i] = dict(q, rate=r, pitch=p, middle=m, goal=hz, length=n, goal_length=goal); print('c', i, 'rate %.3f pitch %.3f, middle %.1f of %.1f Hz, length %.2f of %.2f s' % (r, p, m, hz, n, goal), flush=True)
        json.dump(J, open(o + 'c.json', 'w'))
    if 'e' in todo:
        S = {}; os.makedirs(o + 'e', exist_ok=True)  # one utterance for each sentence, as net-timing.js
        for i in T:
            q = []; S[i] = []
            for ph in P[i]:
                q.append(ph)
                if ph['end'] in '.?!' or ph is P[i][-1]: S[i].append(q); q = []
        json.dump({f'{i}|{k}': dict(phrases=q) for i in T for k, q in enumerate(S[i])}, open(o + 'e1.json', 'w')); node(H + '/say.mjs', o + 'e1.json', o + 'e2.json', 'p=' + H + '/pupil48.json'); Q = json.load(open(o + 'e2.json'))['p']; D = {}; want = {}
        for i in T:
            goal = L[i]['t1'][-1] - L[i]['t0'][0]; q = [Q[f'{i}|{k}'] for k in range(len(S[i]))]; own = sum(z['t1'][-1] - z['t0'][0] for z in q); f = (goal - .45 * (len(q) - 1)) / own; at = .05; t0 = []; t1 = []; kt = []; kv = []; lv = []; n = 0
            for z in q:
                g = lambda v: ((np.array(v) - z['t0'][0]) * f + at).tolist(); t0 += g(z['t0']); t1 += g(z['t1']); kt += g([a for a, _ in z['kn']]); kv += [b for _, b in z['kn']]; w = np.full(len(z['t0']), np.nan)
                for s_, l in zip(z['syl'], z['lev']):
                    if s_[0] >= 0 and l is not None: w[s_[0]] = 4 * l
                lv += (w).tolist(); at = t1[-1] + .45
            tt = (np.arange(int((t1[-1] + .1) / HALF)) + .5) * HALF; hz = 100 * 2 ** (np.interp(tt, kt, kv) / 12); D[i] = dict(t0=t0, t1=t1, hz=hz.tolist(), step=HALF); want[i] = np.array(lv) - np.nanmean(lv); a = middle(f'{o}a/{i}.wav'); print('e', i, 'length factor %.3f' % f, flush=True)
        for r in range(3):
            sayas(T, D, o + 'e')
            for i in T: a, m = middle(f'{o}a/{i}.wav'), middle(f'{o}e/{i}.wav'); D[i]['hz'] = (np.array(D[i]['hz']) * a / m).tolist(); print('e', i, 'middle %.1f of %.1f Hz' % (m, a), flush=True)
        match(T, L, D, o + 'e', want, KD['man3'])
    if 'd' in todo:
        J = json.load(open(o + 'c.json'))
        for i in T:
            w = rel(levels(*sf.read(f'{o}c/{i}.wav'), L[i]['p'], [p[1] for p in J[i]['phones']], [p[2] for p in J[i]['phones']]), L[i]['p'], KD['man3']); y, t0, t1, e, err = kokoro_as(K, U[i], L[i], F[i][0], J[i], w, KD['kokoro']); sf.write(f'{o}d/{i}.wav', y, 24000, 'FLOAT'); json.dump(dict(t0=t0.tolist(), t1=t1.tolist()), open(f'{o}d/{i}.json', 'w')); print('d', i, 'starts: largest error %.0f ms; levels: RMS error %.2f dB; middle %.1f Hz' % (1e3 * np.abs(e).max(), err, middle(f'{o}d/{i}.wav')), flush=True)
