"""Step 2: the validation variants on 60 sentences.  python3 validate.py <shard> <of> <measures>   (env LOSS_WORK)"""
import json, os, sys, time
import lossrun, sets
VAR = {
    'base': ({}, 7), 'seed8': ({}, 8), 'seed9': ({}, 9),
    # known good changes undone
    'no_funcIH': ({'VOWEL_KNOBS.funcIH': -1}, 7), 'no_votCR': ({'CONS_KNOBS.votCR': 0}, 7), 'no_latArea': ({'CONS_KNOBS.latArea': 0}, 7),
    'no_onset': ({'VOWEL_KNOBS.onsetRamp': 0, 'VOWEL_KNOBS.onsetCreak': 0}, 7), 'no_velumShut': ({'CONS_KNOBS.velumShut': 0}, 7),
    'no_wRamp': ({'GESTURE_KNOBS.wRamp': 0, 'GESTURE_KNOBS.wRelease': 0}, 7), 'no_weakForms': ({'FRONT_KNOBS.weakForms': 0}, 7),
    'no_accentPeakSyl': ({'VOICE_KNOBS.accentPeakSyl': 0}, 7),
    # known bad changes applied
    'rate115': ({'RATE_KNOBS.rate': 1.15}, 7), 'hfNoise012': ({'SRC.hfNoise': 0.12, 'SRC.hfFloor': 0.5}, 7),
}
if __name__ == '__main__':
    k, n, ms = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3].split(',')
    R = lossrun.Runner('v%d' % k)
    out = {}
    t0 = time.time()
    for q, i in enumerate(sets.VAL):
        if q % n != k: continue
        for v, (kn, seed) in VAR.items():
            f, r = R.eval(kn, sets.S150[i], ms, seed)
            out['%s|%d' % (v, i)] = f
        print(q, i, R.new, round(time.time() - t0), flush=True)
    json.dump(out, open(os.path.join(lossrun.WORK, 'val-fp-%d.json' % k), 'w'))
