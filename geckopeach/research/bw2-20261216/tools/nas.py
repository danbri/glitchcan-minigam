# nas.py FMAX dir... : Burg F1-F3 bandwidths (median, Hz) in nasal murmurs (M N NG, middle 60%) of render or recording dirs with ann.json
import json, sys, os, numpy as np, parselmouth
fmax = float(sys.argv[1])
for d in sys.argv[2:]:
    B = []
    for r in json.load(open(os.path.join(d, 'ann.json'))):
        snd = parselmouth.Sound(os.path.join(d, r['wav']))
        if snd.sampling_frequency > 16000: snd = snd.resample(16000)
        fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
        for p in r['phones']:
            if p['p'] not in ('M', 'N', 'NG') or p['t1'] - p['t0'] < 0.04: continue
            ts = np.linspace(p['t0'] + 0.2 * (p['t1'] - p['t0']), p['t1'] - 0.2 * (p['t1'] - p['t0']), 5)
            B.append(np.nanmedian([[fm.get_bandwidth_at_time(j, t) for j in (1, 2, 3)] for t in ts], 0))
    print(d[-24:], 'nasal murmur Burg B1-B3', np.round(np.nanmedian(np.array(B), 0)), 'n=%d' % len(B))
