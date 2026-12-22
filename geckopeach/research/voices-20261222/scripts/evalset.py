"""Evaluate settings on a sentence set.  python3 evalset.py <shard k/n> <voice> <set> <settings.json> <measures> [seed] [names]
settings.json {name: {knob: value}}. Letters of <measures>: w w2v2-base, h hubert-large, u UTMOS22, p m s the three other judges
(clean and telephone each). All values go to the cache of lossrun.py; report.py reads it. Resumable."""
import json, os, sys, time
import common as c
M = {'w': ['w2v2-base|clean', 'w2v2-base|tel'], 'h': ['hubert-large|clean', 'hubert-large|tel'], 'u': ['utmos22'], 'p': ['parakeet-tdt|clean|hyp', 'parakeet-tdt|tel|hyp'],
     'm': ['moonshine-base|clean|hyp', 'moonshine-base|tel|hyp'], 's': ['whisper-small|clean|hyp', 'whisper-small|tel|hyp']}
if __name__ == '__main__':
    k, n = map(int, sys.argv[1].split('/')); voice, st, f, ms = sys.argv[2:6]; seeds = [int(x) for x in (sys.argv[6] if len(sys.argv) > 6 else '7').split(',')]
    ST = json.load(open(f)); names = sys.argv[7].split(',') if len(sys.argv) > 7 else list(ST)
    R = c.lossrun.Runner(os.environ.get('SHARD', 'e%d' % k), voice); t0 = time.time(); S = c.SETS[st]
    for seed in seeds:
        for q, t in enumerate(S):
            if q % n != k: continue
            for nm in names: R.eval(ST[nm], t, [x for l in ms for x in M[l]], seed)
            if q // n % 5 == 0: print(voice, st, 'seed', seed, 'sentence', q, 'new', R.new, round(time.time() - t0), 's', flush=True)
    print('DONE', sys.argv[1:], round(time.time() - t0), flush=True)
