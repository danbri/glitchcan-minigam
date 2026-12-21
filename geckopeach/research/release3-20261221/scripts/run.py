"""Evaluate knob settings on a sentence set (docs/geckopeach-release3-20261221.md).
  python3 run.py <shard> <set>[:<first n>] <seeds> <measures|w|b|j> <spec.json> [voice]
spec: {name: {knob: value}}. measures: w = w2v2-base clean+tel, b = both CTC judges clean+tel, u = utmos22, j = the three other
judges clean+tel (parakeet-tdt, moonshine-base, whisper-small); letters combine ('bu'). One row per value set goes to
<R3_WORK>/rows-<shard>.jsonl: {v: voice, n: name, s: set, i, seed, m: {measure: value}}. table.py reads them."""
import json, os, sys, time
import lossrun, sets
M = {'w': ['w2v2-base|clean', 'w2v2-base|tel'], 'h': ['hubert-large|clean', 'hubert-large|tel'], 'u': ['utmos22'],
     'p': ['parakeet-tdt|clean|hyp', 'parakeet-tdt|tel|hyp'], 'm': ['moonshine-base|clean|hyp', 'moonshine-base|tel|hyp'], 's': ['whisper-small|clean|hyp', 'whisper-small|tel|hyp']}
M['b'] = M['w'] + M['h']; M['j'] = M['p'] + M['m'] + M['s']
shard, st, seeds, ms, spec = sys.argv[1:6]; voice = sys.argv[6] if len(sys.argv) > 6 else 'man'
st, _, n = st.partition(':'); S = sets.SETS[st]; S = S[:int(n)] if n else S
meas = [x for c in ms for x in M[c]]
part = os.environ.get('PART', '0/1').split('/')  # sentence shard k/n
R = lossrun.Runner(shard, voice)
out = open(os.path.join(lossrun.WORK, 'rows-%s.jsonl' % shard), 'a')
t0 = time.time()
for name, kn in json.load(open(spec)).items():
    for seed in [int(x) for x in seeds.split(',')]:
        for i, s in enumerate(S):
            if i % int(part[1]) != int(part[0]): continue
            f, r = R.eval(kn, s, meas, seed)
            out.write(json.dumps({'v': voice, 'n': name, 's': st, 'i': i, 'seed': seed, 'm': r}) + '\n')
        out.flush()
        print(time.strftime('%H:%M'), voice, name, st, 'seed', seed, 'new', R.new, round(time.time() - t0), 's', flush=True)
