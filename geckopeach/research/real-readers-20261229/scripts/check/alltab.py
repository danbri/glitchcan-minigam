"""Table of all.py: our place among the readers of the same sex in each measure, largest distance first.  python3 alltab.py <all.json> <who.json> <out.json> [utmos.json] [us]   us: only readers from the USA and Canada"""
import json, sys, numpy as np
from lay import V
f, who, out, *o = sys.argv[1:]; R = json.load(open(f)); W = json.load(open(who)); U = json.load(open(o[0])) if o and o[0].endswith('json') else {}; us = 'us' in o; OUT = {}
def mean_contour(names, key, ids): # mean of the readers for each place in each sentence
    M = {}
    for i in ids:
        L = [np.array([np.nan if v is None else v for v in key(R[n][i])]) for n in names if i in R[n]]; n0 = max(set(map(len, L)), key=list(map(len, L)).count); L = [l for l in L if len(l) == n0]
        if len(L) > 3: M[i] = np.nanmean(L, 0)
    return M
ld = lambda o: np.log(np.maximum(o['dur'], .01)) - np.mean(np.log(np.maximum(o['dur'], .01)))
def st(o): f = np.array([np.nan if v is None else v for v in o['f0']]); return 12 * np.log2(f / 100)
def lo(o): f = np.array([np.nan if v is None else v for v in o['loud']]); return f - np.nanmean(f)
def corr(a, b): k = np.isfinite(a) & np.isfinite(b); return np.corrcoef(a[k], b[k])[0, 1] if k.sum() > 3 else np.nan
def vals(n, others, ids):
    Q = {i: R[n][i] for i in ids if i in R[n]}; r = {}; vow = {i: [m[0] in V for m in []] for i in Q}
    med = np.nanmedian(np.concatenate([st(o) for o in Q.values()])); s = {i: st(o) - med for i, o in Q.items()}; mc = mean_contour(others, lambda o: st(o) - np.nanmean(st(o)), Q); md = mean_contour(others, ld, Q); ml = mean_contour(others, lo, Q)
    r['rhythm: sounds for 1 s, without pauses'] = np.mean([o['n'] / (o['total'] - o['pause']) for o in Q.values()]); r['rhythm: pauses, % of the time'] = 100 * np.mean([o['pause'] / o['total'] for o in Q.values()])
    r['rhythm: spread of the lengths (SD of log)'] = np.mean([ld(o).std() for o in Q.values()]); r['rhythm: lengths like the mean reader (r)'] = np.mean([corr(ld(o), md[i]) for i, o in Q.items() if i in md and len(md[i]) == o['n']]); r['rhythm: vowels, spread of the lengths'] = np.mean([ld(o)[~np.isnan(lo(o))].std() for o in Q.values()])
    def last(o): k = np.flatnonzero(~np.isnan(lo(o))); return ld(o)[k[-1]] - ld(o)[k[:-1]].mean()
    r['rhythm: last vowel against the others (log)'] = np.mean([last(o) for o in Q.values()]); r['rhythm: speed from sentence to sentence (SD of log)'] = np.std([np.log(o['n'] / (o['total'] - o['pause'])) for o in Q.values()])
    r['melody: middle, Hz'] = 100 * 2 ** (med / 12); r['melody: width in a sentence (SD, semitones)'] = np.nanmean([np.nanstd(v) for v in s.values()]); r['melody: 5 to 95 % (semitones)'] = np.subtract(*np.nanquantile(np.concatenate(list(s.values())), [.95, .05])); r['melody: like the mean reader (r)'] = np.nanmean([corr(s[i], mc[i]) for i in s if i in mc and len(mc[i]) == len(s[i])])
    fin = lambda v: v[np.isfinite(v)]; r['melody: last vowel against the middle'] = np.mean([fin(v)[-1] for v in s.values() if len(fin(v)) > 3]); r['melody: from vowel to vowel (mean step)'] = np.mean([np.abs(np.diff(fin(v))).mean() for v in s.values()]); r['melody: height from sentence to sentence (SD)'] = np.std([np.nanmean(v) for v in s.values()])
    r['melody: movement inside a vowel (mean size)'] = np.mean([abs(m) for o in Q.values() for m in o['move'] if m is not None and abs(m) < 8]); k = [np.polyfit(np.arange(len(fin(v))) / len(fin(v)), fin(v), 1)[0] for v in s.values() if len(fin(v)) > 4]; r['melody: fall from start to end'] = np.mean(k)
    r['loudness: from vowel to vowel (SD, dB)'] = np.mean([np.nanstd(lo(o)) for o in Q.values()]); r['loudness: like the mean reader (r)'] = np.nanmean([corr(lo(o), ml[i]) for i, o in Q.items() if i in ml and len(ml[i]) == o['n']])
    for j, b in enumerate(('0.1-0.7', '0.7-1.5', '1.5-2.5', '2.5-4', '4-7')): z = np.concatenate([o['hnr'][j] for o in Q.values()]); r[f'voice: pulses against noise, {b} kHz (dB)'] = np.median(z)
    r['voice: change of the period (jitter, %)'] = 100 * np.nanmedian([o['jitter'] for o in Q.values()]); r['voice: change of the loudness (shimmer, %)'] = 100 * np.nanmedian([o['shimmer'] for o in Q.values()]); r['voice: peak of the cepstrum (dB)'] = np.mean([o['cpps'] for o in Q.values()]); r['voice: part of the vowels with voice'] = np.mean([o['voicedvowel'] for o in Q.values()])
    r['transitions: speed at the borders (dB in 20 ms)'] = np.median(np.concatenate([o['edge'] for o in Q.values()])); r['transitions: the fastest 10 %'] = np.quantile(np.concatenate([o['edge'] for o in Q.values()]), .9); r['transitions: speed inside sounds'] = np.median(np.concatenate([o['mid'] for o in Q.values()])); r['transitions: borders against inside'] = r['transitions: speed at the borders (dB in 20 ms)'] / r['transitions: speed inside sounds']
    m = np.mean([np.array(o['mod']) / sum(o['mod']) for o in Q.values()], 0)
    for j, b in enumerate(('1-4', '4-8', '8-16', '16-32', '32-64')): r[f'transitions: change of the spectrum at {b} Hz (dB)'] = 10 * np.log10(m[j])
    G = {}
    for o in Q.values():
        for p, v in o['mids']: G.setdefault(p, []).append(v)
    A = np.mean(np.concatenate([np.array(v) for v in G.values()]), 0); r['single sounds: one sound from place to place (SD, dB)'] = np.mean([np.array(v).std(0).mean() for v in G.values() if len(v) >= 5]); c = np.array([np.mean(v, 0) for k, v in G.items() if len(v) >= 5 and k in V]); r['single sounds: distance between the vowels (dB)'] = c.std(0).mean()
    if n in U: r['UTMOS22'] = np.mean([U[n][i] for i in Q if i in U[n]])
    return r
for sex, forms in (('F', ('airhigh', 'airreal')), ('M', ('presenthigh', 'presentreal'))):
    N = [n for n in R if n in W and W[n]['sex'] == sex and (not us or W[n]['accent'] in ('American', 'Canadian'))]; ids = sorted(R[forms[0]]); T = {n: vals(n, [m for m in N if m != n], ids) for n in N}; F = {n: vals(n, N, ids) for n in forms}; rows = []
    for k in F[forms[0]]:
        v = np.array([t[k] for t in T.values() if k in t]); m, s = np.median(v), max(1.4826 * np.median(np.abs(v - np.median(v))), .5 * v.std()); rows.append((k, *[(F[n][k], (F[n][k] - m) / s, float((v < F[n][k]).mean())) for n in forms], m, *np.quantile(v, [.05, .95])))
    rows.sort(key=lambda r: -abs(r[2][1])); print(f'\n{sex}: {len(N)} readers, {len(ids)} sentences.   measure | {forms[0]} | {forms[1]} (distance in SD, place 0-100) | readers: middle [5 %, 95 %]')
    for k, a, b, m, l, h in rows: print(f"{k:58s} {a[0]:8.2f} {b[0]:8.2f} ({b[1]:+5.1f}, {100*b[2]:3.0f}){'*' if b[0] < l or b[0] > h else ' '} {m:8.2f} [{l:.2f}, {h:.2f}]")
    OUT[sex] = {k: dict(old=round(float(a[0]), 3), new=round(float(b[0]), 3), sd=round(float(b[1]), 2), place=round(b[2], 2), middle=round(float(m), 3), low=round(float(l), 3), high=round(float(h), 3)) for k, a, b, m, l, h in rows}
json.dump(OUT, open(out, 'w'), indent=0)
