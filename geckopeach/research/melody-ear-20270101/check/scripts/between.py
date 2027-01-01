"""python3 between.py <cache.pkl> <key.json>: the clips of a question against each other, in the SOUND: M less T in pitch (all; without the last word; only the last word), R less M in the times of the letters, last sound, words of M outside all ten readers, the end and the start of the pitch"""
import io, contextlib, sys; A = sys.argv
with contextlib.redirect_stdout(io.StringIO()): exec(open('near.py').read())
for q in Q:
    i, p = q['sentence'], q['person'][0]; o = {k: O['clip', k, i] for k in 'TMR'}; R = {k: study(lambda i: o[k], [i], p)[i] for k in 'TMR'}; g = np.arange(0, o['T']['n'], .005); y = {k: curve(o[k], g) for k in 'TM'}; k = np.isfinite(y['T']) & np.isfinite(y['M']); last = words(o['T'])[-1]; e = g > o['T']['t'][last[0]] - .03; d = y['M'] - y['T']; f = lambda s: rms(d[k & s])
    wT, wM, wR = [let(o[c]) for c in 'TMR']; n = (wR - wR[0]) - (wM - wM[0]); sh = (wT - wT[0]) - (wM - wM[0]); a = lambda c: np.array([rms(np.diff(wR) - np.diff(wM)), np.abs(np.diff(wR) - np.diff(wM)).max()])
    text = q['text'].split(); h = R['M']; H = h['H'] - np.nanmean(h['H'], 1, keepdims=True); u = h['h'] - np.nanmean(h['h']); out = [f"{text[n_]} {u[n_]:+.1f}" for n_ in range(len(u)) if u[n_] > np.nanmax(H[:, n_]) or u[n_] < np.nanmin(H[:, n_])]
    end = {c: np.nanmean(curve(o[c], np.arange(0, o[c]['n'], .005))[lambda z: np.flatnonzero(np.isfinite(z))[-16:]] if 0 else (lambda z: z[np.isfinite(z)][-16:])(curve(o[c], np.arange(0, o[c]['n'], .005)))) - np.nanmedian(o[c]['f0'][1]) for c in 'TMR'}
    print(f"q{q['question']} {i} {p}: M less T {f(k):.1f} st (without the last word {f(~e):.1f}, last word {f(e):.1f}), middle {np.median(y['M'][k]) - np.median(y['T'][k]):+.1f} | R less M: letters {1e3 * np.sqrt(np.mean(np.square(wR - wM - np.mean(wR - wM)))):.0f} ms RMS, largest {1e3 * np.abs(n).max():.0f}, steps {a(0)[0] * 1e3:.0f} (largest {a(0)[1] * 1e3:.0f}); M less T letters {1e3 * np.sqrt(np.mean(sh ** 2)):.0f} ms | last 80 ms of pitch under the middle " + ', '.join(f'{c} {v:.1f}' for c, v in end.items()) + ' | M outside: ' + '; '.join(out))
# all 20
for p in 'wm':
    V = []
    for i in IDS:
        o = {k: O[p, k, i] for k in 'TMR'}; g = np.arange(0, o['T']['n'], .005); d = curve(o['M'], g) - curve(o['T'], g); k = np.isfinite(d); e = g > o['T']['t'][words(o['T'])[-1][0]] - .03; V.append([rms(d[k]), rms(d[k & ~e]), rms(d[k & e]), 1e3 * np.std(let(o['R']) - let(o['M']))])
    print(p, '20 sentences: M less T, without the last word, last word, st; R less M, ms', np.mean(V, 0).round(1))
