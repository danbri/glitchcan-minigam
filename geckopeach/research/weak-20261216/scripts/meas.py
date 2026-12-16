# python3 meas.py <dir> <voice>  : per vowel of function words: dur ms, level dB re median accented vowel, F1 F2 (Burg, mid 40-60%)
import sys, json, numpy as np, parselmouth, collections
d, v = sys.argv[1:3]
A = json.load(open(f'{d}/ann-{v}.json')); fmax = 5000 if v == 'man' else 5500
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
rows = []
for s in A:
    snd = parselmouth.Sound(f"{d}/{s['wav']}"); fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
    x = snd.values[0]; fs = snd.sampling_frequency
    def lev(t0, t1):
        a, b = int((t0 + 0.2*(t1-t0))*fs), int((t1 - 0.2*(t1-t0))*fs); return 10*np.log10(np.mean(x[a:b]**2)+1e-12)
    vs = [p for p in s['phones'] if p['p'] in V]
    acc = [lev(p['t0'], p['t1']) for p in vs if p['stress'] == 1 and not p['func']]
    ref = np.median(acc) if acc else 0
    for p in vs:
        if not p['func']: continue
        tm = (p['t0']+p['t1'])/2
        f1 = np.nanmedian([fm.get_value_at_time(1, tm + k*(p['t1']-p['t0'])*0.1) for k in (-1, 0, 1)])
        f2 = np.nanmedian([fm.get_value_at_time(2, tm + k*(p['t1']-p['t0'])*0.1) for k in (-1, 0, 1)])
        rows.append(dict(w=p['word'], p=p['p'], st=p['stress'], weak=p['weak'], dur=1000*(p['t1']-p['t0']), lev=lev(p['t0'], p['t1'])-ref, f1=f1, f2=f2))
json.dump(rows, open(f'{d}/fw-{v}.json', 'w'))
by = collections.defaultdict(list)
for r in rows: by[r['w']].append(r)
for w in sorted(by, key=lambda w: -len(by[w])):
    R = by[w]
    print(f"{w:6s} n={len(R):2d} {R[0]['p']}{R[0]['st']} weak={sum(r['weak'] for r in R)} dur {np.median([r['dur'] for r in R]):4.0f} lev {np.median([r['lev'] for r in R]):+5.1f} F1 {np.nanmedian([r['f1'] for r in R]):4.0f} F2 {np.nanmedian([r['f2'] for r in R]):5.0f}")
