"""Confirmation by the four-judge rule with several noise seeds per sentence.
  python3 confirm.py render <fresh|arctic> <variants.json> <seeds> [voice]    -> $W/c-<set>/<variant>/<seed>-<iii>.flac (16 kHz)
  python3 confirm.py judge <set> <variants.json> <seeds> <judge|utmos22> [threads]     hyp-<judge>.json per variant (resumes)
  python3 confirm.py report <set> <base> <variant> <seeds> [--dir <dir of the hyp files>]
Sets: fresh = Harvard lists 21-35 (150), arctic = 100 CMU ARCTIC prompts (research/freshset-20261221). Telephone band:
harness augment 'tel' with rng = sentence index, as the earlier confirmations. Errors are the mean over the seeds, the
bootstrap (2000 draws) is over sentences with the same draws for every cell."""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); GP = os.path.abspath(os.path.join(HERE, '..', '..', '..')); sys.path.insert(0, GP)
W = os.environ.get('CONF_WORK', '/tmp/claude-0/s/771556418488/scratchpad/geometry')
J = ['parakeet-tdt', 'whisper-small', 'moonshine-base', 'hubert-large']
def texts(s): return [x['text'] if isinstance(x, dict) else x for x in json.load(open(os.path.join(GP, 'research/freshset-20261221', {'fresh': 'sentences.json', 'arctic': 'arctic.json'}[s])))]
cmd, st = sys.argv[1:3]; T = texts(st); D = os.path.join(W, 'c-' + st)
f = lambda v, e, i: os.path.join(D, v, '%d-%03d.flac' % (e, i))
if cmd == 'render':
    import soundfile as sf, lossrun
    V, S = json.load(open(sys.argv[3])), int(sys.argv[4]); R = lossrun.Runner('conf', sys.argv[5] if len(sys.argv) > 5 else 'man')
    for v, kn in V.items():
        os.makedirs(os.path.join(D, v), exist_ok=True)
        for i, t in enumerate(T):
            for e in range(S):
                if not os.path.exists(f(v, e, i)): sf.write(f(v, e, i), R.audio(kn, t, 7 + e), 16000, subtype='PCM_16')
        print(v, flush=True)
elif cmd == 'judge':
    import soundfile as sf, onnxruntime as ort
    from harness import augment, judges, mos
    V, S, jn, th = json.load(open(sys.argv[3])), int(sys.argv[4]), sys.argv[5], int(sys.argv[6]) if len(sys.argv) > 6 else 1
    m = mos.get('utmos22', threads=th) if jn == 'utmos22' else judges.get(jn, threads=th)
    out = {v: os.path.join(D, v, 'hyp-%s.json' % jn) for v in V}; H = {v: json.load(open(p)) if os.path.exists(p) else {} for v, p in out.items()}
    for i in range(len(T)):
        for v in V:
            for e in range(S):
                x = None
                for c in (['clean'] if jn == 'utmos22' else ['clean', 'tel']):
                    k = '%s|%d|%d' % (c, e, i)
                    if k in H[v]: continue
                    if x is None: x = sf.read(f(v, e, i), dtype='float32')[0]
                    H[v][k] = round(float(m.score(x)), 5) if jn == 'utmos22' else m.transcribe(augment.apply(c, x, rng=i))
            if i % 10 == 9 or i == len(T) - 1: json.dump(H[v], open(out[v], 'w'))
        if i % 10 == 9: print(jn, i + 1, flush=True)
else:
    from harness.text import normalise, edits
    a, b, S = sys.argv[3], sys.argv[4], int(sys.argv[5]); DD = sys.argv[sys.argv.index('--dir') + 1] if '--dir' in sys.argv else D
    n = np.array([len(normalise(t)) for t in T], float); N = len(T); idx = np.random.default_rng(0).integers(0, N, (2000, N)); boots, ds, bad, rows = [], [], [], []
    def E(v, j, c):
        p = os.path.join(DD, v, 'hyp-%s.json' % j)
        if not os.path.exists(p): return None
        h = json.load(open(p))
        if any('%s|%d|%d' % (c, e, i) not in h for e in range(S) for i in range(N)): return None
        return np.array([np.mean([edits(normalise(T[i]), normalise(h['%s|%d|%d' % (c, e, i)])) for e in range(S)]) for i in range(N)])
    for j in J:
        for c in ('clean', 'tel'):
            x, y = E(a, j, c), E(b, j, c)
            if x is None or y is None: rows.append('| %s %s | missing | | |' % (j, c)); continue
            bt = 100 * (y[idx].sum(1) - x[idx].sum(1)) / n[idx].sum(1); d = 100 * (y.sum() - x.sum()) / n.sum(); ds.append(d); boots.append(bt)
            if d > 2 * bt.std(): bad.append(j + ' ' + c)
            rows.append('| %s %s | %.1f | %.1f | %+.2f +- %.2f |' % (j, c, 100 * x.sum() / n.sum(), 100 * y.sum() / n.sum(), d, bt.std()))
    print('%s: %s -> %s, %d sentences, %d noise seeds\n| judge | before % % | after % % | change |\n|---|---|---|---|' .replace('% %', '%%') % (st, a, b, N, S)); print('\n'.join(rows))
    if ds: print('mean of %d cells: %+.2f +- %.2f; cells worse by more than 2 SE: %s' % (len(ds), np.mean(ds), np.mean(boots, 0).std(), ', '.join(bad) or 'none'))
    try:
        m = [np.array([np.mean([json.load(open(os.path.join(DD, v, 'hyp-utmos22.json')))['clean|%d|%d' % (e, i)] for e in range(S)]) for i in range(N)]) for v in (a, b)]
        print('UTMOS22 %.3f -> %.3f: %+.3f +- %.3f' % (m[0].mean(), m[1].mean(), (m[1] - m[0]).mean(), (m[1] - m[0])[idx].mean(1).std()))
    except (OSError, KeyError): print('UTMOS22 missing')
