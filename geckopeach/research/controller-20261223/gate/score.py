#!/usr/bin/env python3
"""Score a folder of renders of T20 against the fixed baselines and the gate. One command:

    nice -n 10 python3 score.py <folder with bdl-b0004.wav ...>  [--ids file] [--json out.json]

Any sample rate, any level. Prints the four parts (0 = real, 1.00 = our live voices; reference WITHOUT bdl), their mean `ear`, the value over the recording, the paired differences to planner, live man, WORLD
and the recording (+- SE over the sentences), and the gate. Results are kept in <folder>/score.json; a file that did not change is not scored again. About 0.6 CPU s for each second of speech.
Exit code: 0 PASS, 1 FAIL, 2 NOT SURE, 3 not all sentences are there. The baselines are only for T20: do not train on them. The words are not checked here: a voice that passes must also pass the recognisers.
--sets <dir> scores each sub-folder of <dir> (no gate, any file names); --save <file> then writes them as baselines. Rules and limits: README.md in this folder."""
import argparse, glob, json, os, sys, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); EAR = H + '/../../natural-20261222/ear'; K = ('near6', 'near9', 'fault7', 'utmos'); _M = {}
def models():
    if not _M:
        sys.path.insert(0, EAR); import ear as E, jax; from harness import mos
        P, A = E.models(); _, B = E.models('nobdl'); f = jax.jit(lambda P, A, B, y, m: (E.raw(P, B, y, m), E.raw(P, A, y, m))); _M.update(E=E, f=lambda y, m: f(P, A, B, y, m), ut=mos.get('utmos22', 1), s=[np.array([E.scale(r)[k] for k in K]) for r in ('nobdl', '')])
    return _M
def clip(p):
    """[[near6, near9, fault7, utmos] without bdl, the same with the old reference], on the scale 0 = real, 1 = live"""
    import soundfile as sf
    M = models(); x, fs = sf.read(p); x = M['E'].norm(x, fs, 1); a = M['f'](*M['E'].pad(x)); u = 5 - float(M['ut'].score(x)); return [((np.r_[np.asarray(v), u] - s[:, 0]) / (s[:, 1] - s[:, 0])).round(4).tolist() for v, s in zip(a, M['s'])]
def folder(d, ids=None):
    """{id: clip()} for the WAV files of d; kept in d/score.json with the checksum of each file"""
    c = d + '/score.json'; J = json.load(open(c)) if os.path.exists(c) else {}; o = {}; n = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(p)[:-4]; i = 'bdl-' + i if ids and i not in ids and 'bdl-' + i in ids else i
        if ids and i not in ids: continue
        h = zlib.crc32(open(p, 'rb').read())
        if i not in J or J[i]['crc'] != h: J[i] = dict(crc=h, v=clip(p)); n += 1
        o[i] = J[i]['v']
    if n: json.dump(J, open(c, 'w'))
    return o
ms = lambda v: (v.mean(0), v.std(0, ddof=1) / len(v) ** .5 if len(v) > 1 else 0 * v[0]); wm = lambda v: np.concatenate([v, v.mean(-1, keepdims=True)], -1)   # parts, then their mean
def row(n, v, f='%7.2f +-%5.2f'): m, s = ms(v); print('%-26s' % n + ' '.join(f % q for q in zip(m, s)))
def gate(D, lim, z=1.73):
    """D [sentences, 4]: value minus the recording. -> verdict, list of (part, mean, SE, limit, word)"""
    m, s = ms(D); r = [(k, a, b, lim[k], 'over' if a > lim[k] else 'ok' if a + z * b <= lim[k] else 'not sure') for k, a, b in zip(K, m, s)]; w = [q[4] for q in r]; return 'FAIL' if 'over' in w else 'NOT SURE' if 'not sure' in w else 'PASS', r
def main():
    a = argparse.ArgumentParser(); a.add_argument('dir'); a.add_argument('--ids', default=H + '/../t20.txt'); a.add_argument('--json'); a.add_argument('--sets', action='store_true'); a.add_argument('--save'); a = a.parse_args()
    head = '%-26s' % '' + ' '.join('%16s' % k for k in (*K, 'EAR (mean)'))
    if a.sets:
        S = {os.path.basename(d): folder(d) for d in sorted(glob.glob(a.dir + '/*')) if glob.glob(d + '/*.wav')}; print(head)
        for n, d in S.items(): row(f'{n} n={len(d)}', wm(np.array([v[0] for v in d.values()]))); row('   old reference', wm(np.array([v[1] for v in d.values()])))
        if a.save: json.dump(S, open(a.save, 'w'))
        return 0
    ids = open(a.ids).read().split(); B = json.load(open(H + '/baselines.json')); lim = json.load(open(H + '/gate.json'))['limits']; o = folder(a.dir.rstrip('/'), ids); I = [i for i in ids if i in o and i in B['rec']]
    if len(I) < len(ids): print(f'WARNING: {len(I)} of {len(ids)} sentences. Missing:', *[i for i in ids if i not in I])
    if len(I) < 2: return 3
    X = np.array([o[i][0] for i in I]); b = lambda n, k=0: np.array([B[n][i][k] for i in I]); print(f'{a.dir}: n = {len(I)}, 0 = real, 1.00 = our live voices, lower is better; mean +- SE\n' + head); row('this folder', wm(X))
    for n in ('rec', 'world', 'planner', 'live', 'ring', 'flat'): row('  ' + n, wm(b(n)))
    print('paired differences (this folder minus the baseline; negative = this folder is better)')
    for n in ('planner', 'live', 'world', 'rec'): row('  minus ' + n, wm(X - b(n)), '%+7.2f +-%5.2f')
    v, r = gate(X - b('rec'), lim); print('gate: value minus the recording, limit for each part'); [print('  %-7s %+5.2f +- %.2f  limit %.2f  %s' % q) for q in r]
    print('RESULT:', v if len(I) == len(ids) else v + ' (NOT VALID: sentences are missing)'); print('for comparison with older tables (old reference, bdl is in it): ear %.2f +- %.2f, planner %.2f, live %.2f, WORLD %.2f' % (*[float(q) for q in ms(np.array([o[i][1] for i in I]).mean(1))], *[b(n, 1).mean() for n in ('planner', 'live', 'world')]))
    if a.json: json.dump(dict(dir=a.dir, n=len(I), result=v, ids=I, parts=X.tolist(), gate=r, minus={n: [q.tolist() for q in ms(wm(X - b(n)))] for n in ('planner', 'live', 'world', 'rec')}), open(a.json, 'w'), indent=0)
    return 3 if len(I) < len(ids) else {'PASS': 0, 'FAIL': 1, 'NOT SURE': 2}[v]
if __name__ == '__main__': sys.exit(main())
