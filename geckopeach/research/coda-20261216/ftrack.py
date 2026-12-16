import sys, json, parselmouth, numpy as np
w = sys.argv[1]; words = sys.argv[2].split(','); fmax = float(sys.argv[3]) if len(sys.argv) > 3 else 5000
seg = json.load(open(w + '.json')); snd = parselmouth.Sound(w); fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
it = snd.to_intensity(100, 0.005)
for s in seg:
    wd = s['word'] if isinstance(s['word'], str) else str(s['word'])
    if not any(x in wd.lower() for x in words): continue
    for t in np.arange(s['t0'], s['t1'], 0.015):
        print(f"{s['p']:3} {t:.3f} " + ' '.join(f"{fm.get_value_at_time(j, t):5.0f}" for j in (1, 2, 3)) + f"  {it.get_value(t):5.1f} dB")
