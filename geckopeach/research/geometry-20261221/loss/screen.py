"""Paired screen of variants: CTC loss (w2v2-base, hubert-large; clean, tel) and UTMOS22, seeds averaged per sentence.
  python3 screen.py run <shard> <of> <variants.json> <set> <n> <seeds> [measures]     variants.json: {name: {knobs}}
  python3 screen.py report <variants.json> <set> <n> <seeds> [base]
sets: val (first n of sets.VAL: the old 150), line (sets.LINE), aa (ARCTIC a-set: research/weaka-20261221 aa sentences)"""
import glob, json, os, sys, time
import numpy as np
import lossrun, sets
from stats import paired
from ctcloss import ctc_text
MS = ['w2v2-base|clean', 'w2v2-base|tel', 'hubert-large|clean', 'hubert-large|tel', 'utmos22']
AA = os.path.join(sets.GP, 'research/geometry-20261221/aa.json')
def texts(s, n):
    if s == 'val': return [sets.S150[i] for i in sets.VAL][:n]
    if s == 'line': return [sets.S150[i] for i in sets.LINE][:n]
    return [x['text'] if isinstance(x, dict) else x for x in json.load(open(AA))][:n]
cmd = sys.argv[1]
if cmd == 'run':
    k, of, vf, s, n, sd = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5], int(sys.argv[6]), int(sys.argv[7])
    ms = sys.argv[8].split(',') if len(sys.argv) > 8 else MS
    R = lossrun.Runner('s%d-%d' % (k, os.getpid())); V = json.load(open(vf)); t0 = time.time()
    ff = os.path.join(lossrun.WORK, 'fp-%s-%s-%d.json' % (os.path.basename(vf)[:-5], s, k)); fps = json.load(open(ff)) if os.path.exists(ff) else {}
    for q, t in enumerate(texts(s, n)):
        if q % of != k or all('%s|%s|%d|%d' % (v, s, q, e) in fps for v in V for e in range(sd)): continue
        for v, kn in V.items():
            for e in range(sd): fps['%s|%s|%d|%d' % (v, s, q, e)] = R.eval(kn, t, ms, 7 + e)[0]
        print(q, R.new, round(time.time() - t0), flush=True)
        json.dump(fps, open(ff, 'w'))
        if int(open('/proc/self/statm').read().split()[1]) * 4096 > 3.0e9: R.p.kill(); os.execv(sys.executable, [sys.executable] + sys.argv)  # the ONNX arena grows with every clip length
else:
    LM = [] if 'mos' in sys.argv else MS[:4]
    if not LM: MS = ['utmos22']; sys.argv.remove('mos')
    vf, ss, n, sd = sys.argv[2], sys.argv[3].split(','), int(sys.argv[4]), int(sys.argv[5]); base = sys.argv[6] if len(sys.argv) > 6 else 'base'
    C, FP = {}, {}
    for f in glob.glob(os.path.join(lossrun.WORK, 'cache-*.jsonl')):
        for l in open(f):
            try: r = json.loads(l)
            except ValueError: continue
            C[r['k']] = r['v']
    own = 'fp-%s-' % os.path.basename(vf)[:-5]  # the renders of this variant file win (the engine base can differ between files)
    for f in sorted(glob.glob(os.path.join(lossrun.WORK, 'fp-*.json')), key=lambda f: os.path.basename(f).startswith(own)): FP.update(json.load(open(f)))
    V = json.load(open(vf))
    for s in ss:
        T = texts(s, n); I = [q for q in range(len(T)) if all('%s|%s|%d|%d' % (v, s, q, e) in FP for v in V for e in range(sd))]
        CH = np.array([len(ctc_text(T[q])) for q in I], float)
        def val(v, m): return np.array([np.mean([(lambda x: x[0] if isinstance(x, list) else x)(C[FP['%s|%s|%d|%d' % (v, s, q, e)] + '|' + m]) for e in range(sd)]) for q in I])
        print('%s: %d sentences, %d seeds. loss in nats per character; change +- SE (z)' % (s, len(I), sd))
        print('| variant | w2v2 clean | w2v2 tel | hubert clean | hubert tel | all four | UTMOS22 |\n|---|---|---|---|---|---|---|')
        B = {m: val(base, m) for m in MS}
        print('| %s | ' % base + ' | '.join('%.3f' % ((B[m] * CH).sum() / CH.sum()) for m in LM) + (' | %.3f' % (sum((B[m] * CH).sum() for m in LM) / 4 / CH.sum()) if LM else '') + ' | %.3f |' % B['utmos22'].mean())
        for v in V:
            if v == base: continue
            X = {m: val(v, m) for m in MS}; o = [paired(B[m] * CH, X[m] * CH, CH) for m in LM]
            if LM: o.append(paired(sum(B[m] for m in LM) / 4 * CH, sum(X[m] for m in LM) / 4 * CH, CH))
            u = paired(B['utmos22'], X['utmos22'], np.ones(len(I)))
            print('| %s | ' % v + ' | '.join('%+.3f +- %.3f (%+.1f)' % x for x in o + [u]) + ' |')
