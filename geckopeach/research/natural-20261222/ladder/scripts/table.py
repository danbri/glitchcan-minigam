"""python3 -I table.py <rows.jsonl> [--md out.md]: each measure at each step against the men, sorted by the distance of the live voice to the range of the men.
d = (value - mean of the men) / SD between the men. beyond = distance to the nearest man, in SD (0 = inside the range). SE: bootstrap over sentences, 500 draws."""
import json, sys
import numpy as np
MEN = ['bdl', 'rms', 'aew', 'jmk', 'awb', 'ahw', 'ksp']; ST = ['rec', 'src', 'env', 'eng', 'engL', 'pros', 'live']; EX = ['smo', 'var', 'tran', 'cent']
G = {'source, regularity': 'jitter shimmer cpps per_lo per_mid per_hi', 'source, pulse shape': 'pulse_conc ripple depth24 noise_coh', 'tilt': 'tilt tilt_in tilt_between hi48', 'envelope variance': 'gv_lo gv_hi gv_vow_lo gv_vow_hi',
     'envelope movement': 'mod_2_6 mod_6_12 mod_12_25 mod_25_50 step_mid step_edge step_ratio F1move F2move', 'bandwidth': 'B1 B2 B3', 'pitch': 'f0_micro f0_speed f0_sd f0_fall', 'loudness': 'lev_sd_vow lev_in lev_fall levmod_2_8 levmod_8_20',
     'level of consonants': 'L_nas L_liq L_ufric L_vfric L_closure', 'rhythm': 'phones_s vow_cv npvi pctV stress_ratio'}
LAB = dict(jitter='jitter, %', shimmer='shimmer, %', cpps='cepstral peak (CPPS), dB', per_lo='period-to-period likeness, 0.1-1 kHz', per_mid='period-to-period likeness, 1-3 kHz', per_hi='period-to-period likeness, 3-7 kHz',
  pulse_conc='share of the residual energy within 0.75 ms of the closure', ripple='residual after the closure (closed phase), dB re the pulse', depth24='rise and fall of the 2-4 kHz band in one period, dB', noise_coh='noise at 3-7 kHz that follows the pulse, 0-2',
  tilt='spectral tilt of vowels, dB/octave', tilt_in='tilt, SD inside a vowel', tilt_between='tilt, SD between vowels', hi48='4-7.5 kHz in vowels, dB', gv_lo='envelope variance, mel-cepstra 1-6, dB', gv_hi='envelope variance, mel-cepstra 7-24, dB',
  gv_vow_lo='the same in vowels, 1-6, dB', gv_vow_hi='the same in vowels, 7-24, dB', mod_2_6='envelope movement 2-6 Hz, dB', mod_6_12='envelope movement 6-12 Hz, dB', mod_12_25='envelope movement 12-25 Hz, dB', mod_25_50='envelope movement 25-50 Hz, dB',
  step_mid='spectral change per 5 ms, vowel centres', step_edge='spectral change per 5 ms, boundaries', step_ratio='boundaries / centres', F1move='F1 movement in a vowel, %', F2move='F2 movement in a vowel, %', B1='B1, Hz', B2='B2, Hz', B3='B3, Hz',
  f0_micro='pitch micro-movement (under 100 ms), cents', f0_speed='pitch speed, semitones/s', f0_sd='pitch SD, semitones', f0_fall='pitch fall, first to last third, semitones', lev_sd_vow='SD of the vowel levels, dB', lev_in='level SD inside a vowel, dB', lev_fall='level fall, first to last third, dB',
  levmod_2_8='loudness movement 2-8 Hz, dB', levmod_8_20='loudness movement 8-20 Hz, dB', L_nas='nasals re vowels, dB', L_liq='/l r w y/ re vowels, dB', L_ufric='/f th s sh/ re vowels, dB', L_vfric='/v dh z/ re vowels, dB', L_closure='lowest level in stops re vowels, dB',
  phones_s='phones per second', vow_cv='vowel duration, SD / mean', npvi='nPVI of vowels', pctV='vowel share of time, %', stress_ratio='stressed / unstressed vowel length')
def load(fs):
    D = {}
    for f in fs:
        for l in open(f): r = json.loads(l); D.setdefault(r['c'], {})[r['i']] = r['m']
    return D
def main():
    a = sys.argv[1:]; md = a.index('--md') if '--md' in a else None; D = load(a[:md] if md is not None else a); men = [m for m in MEN if m in D]; st = [s for s in ST + EX if s in D]
    ids = sorted(set.intersection(*[set(D[c]) for c in men + st])); rng = np.random.default_rng(0); B = rng.integers(0, len(ids), (500, len(ids)))
    A = {c: {k: np.array([D[c][i][k] if D[c][i][k] is not None else np.nan for i in ids], float) for k in LAB} for c in D if set(ids) <= set(D[c])}
    with np.errstate(all='ignore'):
        rows = []
        for g, ks in G.items():
            for k in ks.split():
                M = np.array([np.nanmean(A[m][k]) for m in men]); v = {s: float(np.nanmean(A[s][k])) for s in st}; sd = M.std(ddof=1); bey = lambda x: (x - M.max()) / sd if x > M.max() else (x - M.min()) / sd if x < M.min() else 0.
                # each man against the other six: how far out is a real man?
                loo = [0 if np.delete(M, j).min() <= M[j] <= np.delete(M, j).max() else min(abs(M[j] - np.delete(M, j))) / np.delete(M, j).std(ddof=1) for j in range(len(M))]
                se = float(np.nanstd(np.nanmean(A['live'][k][B], 1))); dse = {s: float(np.nanstd(np.nanmean((A[s][k] - A['rec'][k])[B], 1))) for s in st}
                rows.append(dict(k=k, g=g, M=M, mean=M.mean(), sd=sd, v=v, se=se, dse=dse, bey={s: bey(v[s]) for s in st}, d={s: (v[s] - M.mean()) / sd for s in st}, loo=max(loo), raw=float(np.nanmean(A['raw-rec'][k])) if 'raw-rec' in A else np.nan))
    rows.sort(key=lambda r: (-abs(r['bey']['live']), -abs(r['d']['live'])))
    f = lambda x: '%.3g' % x if abs(x) < 1000 else '%.0f' % x; q = lambda b: '0' if b == 0 else '%+.1f' % b
    L = [f'{len(ids)} sentences. Men: ' + ', '.join(men) + '. Steps: value (distance beyond the range of the men, in SD between the men; 0 = inside).', '',
         '| measure | group | men: mean (SD) | range | recording, not processed | ' + ' | '.join(st) + ' | SE live |', '|' + '---|' * (6 + len(st))]
    for r in rows: L.append(f"| {LAB[r['k']]} | {r['g']} | {f(r['mean'])} ({f(r['sd'])}) | {f(r['M'].min())} to {f(r['M'].max())} | {f(r['raw'])} | " + ' | '.join(f"{f(r['v'][s])} ({q(r['bey'][s])})" for s in st) + f" | {f(r['se'])} |")
    t = '\n'.join(L); print(t)
    if md is not None: open(a[md + 1], 'w').write(t + '\n'); json.dump([{**{k: v for k, v in r.items() if k != 'M'}, 'M': dict(zip(men, r['M'].round(5).tolist()))} for r in rows], open(a[md + 1].replace('.md', '.json'), 'w'))
if __name__ == '__main__': main()
