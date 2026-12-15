"""Self-test and calibration table: every judge on real speech (LibriSpeech) and on eSpeak NG Harvard
sentences, under a few augments. Prints corpus WER per judge x (source, augment) and seconds per clip.

  python3 -m geckopeach.harness.selftest                     # quick: 3 + 3 clips, clean,phone,pink:10,reverb:0.6
  python3 -m geckopeach.harness.selftest --libri 10 --harvard 20 --augs clean --speed --out r.json
  options: --judges a,b  --augs 'clean,reverb:0.6+pink:15'  --threads N  --seed S  --speed (time 1 and 4 threads on 3 clean clips of each source)
Exit 1 if a judge fails to load or clean real-speech WER of a judge exceeds 25% (the judge is broken)."""
import argparse, json, sys, time
import numpy as np
from . import judges, augment, data, text


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--judges', default=','.join(judges.JUDGES))
    ap.add_argument('--augs', default='clean,phone,pink:10,reverb:0.6')
    ap.add_argument('--libri', type=int, default=3)
    ap.add_argument('--harvard', type=int, default=3)
    ap.add_argument('--threads', type=int, default=0)
    ap.add_argument('--seed', type=int, default=0)
    ap.add_argument('--speed', action='store_true', help='also time clean clips with 1 and 4 threads')
    ap.add_argument('--out')
    a = ap.parse_args(argv)

    clips = [('real', i, t, x) for i, t, x in data.librispeech(a.libri)]
    try:
        clips += [('espeak', i, t, data.espeak(t)) for i, t in data.harvard()[:a.harvard]]
    except RuntimeError as e:
        print('skip eSpeak NG:', e)
    augs = [s for s in a.augs.split(',') if s and all(augment.available(n) for n, _ in augment.parse(s))]
    skipped = [s for s in a.augs.split(',') if s and s not in augs]
    if skipped: print('skip augments (missing dependency):', ', '.join(skipped))
    # one fixed degraded copy per (clip, augment), same for every judge
    deg = {(c[1], s): augment.apply(s, c[3], np.random.default_rng([a.seed, k, j]))
           for k, c in enumerate(clips) for j, s in enumerate(augs)}

    res, rows, bad = {}, [], []
    for jn in a.judges.split(','):
        try:
            t0 = time.time(); J = judges.get(jn, a.threads or None); load = time.time() - t0
        except Exception as e:
            print('%s: load failed: %s' % (jn, e)); bad.append(jn); continue
        r = res[jn] = {'load_s': round(load, 1), 'wer': {}, 'sec_per_clip': None}
        dec = n = 0
        for s in augs:
            for src in ('real', 'espeak'):
                cs = [c for c in clips if c[0] == src]
                if not cs: continue
                hyps = []
                for c in cs:
                    t1 = time.time(); h = J.transcribe(deg[(c[1], s)]); dec += time.time() - t1; n += 1
                    hyps.append(h)
                    rows.append({'judge': jn, 'aug': s, 'src': src, 'id': c[1], 'ref': c[2], 'hyp': h,
                                 'wer': round(text.wer(c[2], h), 3)})
                r['wer']['%s|%s' % (src, s)] = text.corpus_wer([c[2] for c in cs], hyps)
        r['sec_per_clip'] = round(dec / max(1, n), 3)
        if a.speed:
            for th in (1, 4):
                Jt = judges.get(jn, th); Jt.transcribe(clips[0][3])  # warm up
                ts = {}
                for src in ('real', 'espeak'):
                    cs = [c for c in clips if c[0] == src][:3]
                    t1 = time.time()
                    for c in cs: Jt.transcribe(c[3])
                    ts[src] = round((time.time() - t1) / max(1, len(cs)), 3)
                r['speed_t%d' % th] = ts
        print('%-15s loaded %.1f s, %.2f s/clip' % (jn, load, r['sec_per_clip']), flush=True)
        if r['wer'].get('real|clean', 0) > 0.25: bad.append(jn)
        for k in [k for k in judges._cache if k[0] == jn]: del judges._cache[k]   # free memory (HuBERT is 1.3 GB)

    keys = ['%s|%s' % (src, s) for s in augs for src in ('real', 'espeak') if any(c[0] == src for c in clips)]
    print('\ncorpus WER %%  (real = LibriSpeech dev-clean x%d, espeak = eSpeak NG Harvard x%d)'
          % (sum(c[0] == 'real' for c in clips), sum(c[0] == 'espeak' for c in clips)))
    print('judge'.ljust(15) + ''.join(k.replace('|', ' ').rjust(max(9, len(k) + 1)) for k in keys) + '  s/clip')
    for jn, r in res.items():
        print(jn.ljust(15) + ''.join(('%.1f' % (100 * r['wer'][k])).rjust(max(9, len(k) + 1)) for k in keys)
              + ('%8.2f' % r['sec_per_clip']))
    if a.speed:
        print('\nseconds per clip, clean (1 thread / 4 threads): real, espeak')
        for jn, r in res.items():
            if 'speed_t1' in r:
                print(jn.ljust(15), '%.2f / %.2f   %.2f / %.2f' % (r['speed_t1'].get('real', 0), r['speed_t4'].get('real', 0),
                                                              r['speed_t1'].get('espeak', 0), r['speed_t4'].get('espeak', 0)))
    if a.out:
        json.dump({'date': time.strftime('%Y-%m-%d'), 'args': vars(a), 'results': res, 'rows': rows},
                  open(a.out, 'w'), indent=1)
        print('wrote', a.out)
    if bad:
        print('FAILED:', ', '.join(bad)); return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
