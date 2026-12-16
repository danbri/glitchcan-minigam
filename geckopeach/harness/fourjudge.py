"""Four-judge rule on held-out sentences for a finished run: score the start knobs and the run's final ES mean
(or a knobs JSON) on HELDOUT + HELDOUT2 under every judge x augment, with paired-bootstrap SE per cell.
Rule (the geckopeach skill, "Woman voice bar (four-judge rule)"): accept only if the mean change over judges x
conditions is < 0 and no judge-condition is worse by more than 2 paired-bootstrap SE.
  python3 -m geckopeach.harness.fourjudge RUN_DIR [--voices man] [--judges a,b,..] [--augments a,b,..]
      [--sets heldout,heldout2] [--knobs K.json] [--out OUT_DIR]
Scores go to OUT_DIR (default RUN_DIR-fourjudge, a harness run directory: resumable, same render cache).
Prints a markdown table and writes OUT_DIR/fourjudge.json."""
import argparse, json, os
import numpy as np

from . import sentences
from .render import knob_hash
from .runner import Run, _r


def boot_se(d, n=2000, seed=0):
    rng = np.random.default_rng(seed)
    d = np.asarray(d, float)
    return float(np.std([d[rng.integers(0, len(d), len(d))].mean() for _ in range(n)], ddof=1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('run_dir')
    ap.add_argument('--voices', default='man')
    ap.add_argument('--judges', default='parakeet-tdt,whisper-small.en,moonshine-base,hubert-large')
    ap.add_argument('--augments', default=None, help='default: the run\'s augments')
    ap.add_argument('--sets', default='heldout,heldout2')
    ap.add_argument('--knobs', default=None, help='knobs JSON to test instead of the final ES mean')
    ap.add_argument('--out', default=None)
    ap.add_argument('--workers', type=int, default=2)
    ap.add_argument('--mos', default='utmos22', help='naturalness predictor (harness/mos.py) on clean renders; none: off')
    a = ap.parse_args()
    src = Run(a.run_dir)
    st = src.state()
    start = src.knobs(src.to_z(src.R['start']))
    if a.knobs:
        new = {**start, **json.load(open(a.knobs))}
    else:
        new = src.knobs(np.array(src.opt(st['opt']).mean()))
    sents = sum((sentences.resolve(s) for s in a.sets.split(',')), [])
    cfg = {k: v for k, v in src.cfg.items() if k != 'resolved'}
    cfg.update(name=cfg['name'] + '-fourjudge', voices=a.voices.split(','),
               judges={j: 1.0 for j in a.judges.split(',')},
               augments={x: 1.0 for x in (a.augments.split(',') if a.augments else src.cfg['augments'])},
               sentences={**cfg['sentences'], 'heldout': sents})
    cfg['search'] = {**cfg['search'], 'generations': 0}
    cfg['workers'] = {**cfg['workers'], 'judge': a.workers}
    out = a.out or a.run_dir.rstrip('/') + '-fourjudge'
    run = Run.create(cfg, out)
    cands = [{'label': 'start', 'knobs': start, 'hash': knob_hash(start)},
             {'label': 'new', 'knobs': new, 'hash': knob_hash(new)}]
    rows = run.eval_set(cands, 'heldout')
    run.close()
    cap = cfg['score']['wer_cap']
    val = {}
    for c in cands:  # by hash, so a run with new == start still fills both labels
        for r in rows:
            if r['cand'] == c['hash']:
                val[(c['label'], r['voice'], r['judge'], r['augment'], r['text'])] = min(r['wer'], cap)
    cells, diffs = [], []
    print('| voice | judge | condition | start WER | new WER | change | paired-bootstrap SE | change / SE |')
    print('|---|---|---|---|---|---|---|---|')
    for v in cfg['voices']:
        for j in cfg['judges']:
            for x in cfg['augments']:
                d = [val[('new', v, j, x, s)] - val[('start', v, j, x, s)] for s in sents]
                b = np.mean([val[('start', v, j, x, s)] for s in sents])
                n_ = np.mean([val[('new', v, j, x, s)] for s in sents])
                se = boot_se(d)
                z = np.mean(d) / se if se > 0 else 0.0
                cells.append({'voice': v, 'judge': j, 'augment': x, 'start': b, 'new': n_, 'diff': float(np.mean(d)),
                              'se': se, 'z': z})
                diffs.append(np.mean(d))
                print(f'| {v} | {j} | {x} | {b:.3f} | {n_:.3f} | {np.mean(d):+.3f} | {se:.3f} | {z:+.1f} |')
    mean = float(np.mean(diffs))
    worst = max(cells, key=lambda c: c['z'])
    ok = bool(mean < 0 and worst['z'] <= 2)
    print(f'\nmean change over {len(cells)} cells: {mean:+.4f}; worst cell {worst["judge"]} {worst["augment"]} '
          f'{worst["diff"]:+.3f} ({worst["z"]:+.1f} SE); four-judge rule: {"PASS" if ok else "FAIL"}')
    mres = None
    if a.mos != 'none':  # naturalness guard: reject if MOS falls by more than 2 paired-bootstrap SE (clean renders)
        from . import mos
        from .render import RenderPool, load16k
        m = mos.get(a.mos)
        rp = RenderPool(2, cfg['cache_dir'])
        sc = {}
        for c in cands:
            for v in cfg['voices']:
                paths = rp.render([(c['knobs'], s, v) for s in sents])
                sc[(c['label'], v)] = [float(m.score(load16k(p_))) for p_ in paths]
        rp.close()
        mres = []
        for v in cfg['voices']:
            d = np.array(sc[('new', v)]) - np.array(sc[('start', v)])
            se = boot_se(d)
            mres.append({'voice': v, 'mos': a.mos, 'start': float(np.mean(sc[('start', v)])),
                         'new': float(np.mean(sc[('new', v)])), 'diff': float(d.mean()), 'se': se})
            print(f'{a.mos} {v}: start {np.mean(sc[("start", v)]):.3f} new {np.mean(sc[("new", v)]):.3f} '
                  f'change {d.mean():+.3f} +- {se:.3f} (paired bootstrap)')
            if se > 0 and d.mean() < -2 * se:
                ok = False
                print(f'naturalness guard: {a.mos} fell by more than 2 SE: FAIL')
    print(f'overall: {"PASS" if ok else "FAIL"}')
    json.dump({'sentences': len(sents), 'cells': cells, 'mean': mean, 'pass': bool(ok), 'mos': mres,
               'new_knobs': {k: v for k, v in new.items() if v != start.get(k)}},
              open(os.path.join(out, 'fourjudge.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
