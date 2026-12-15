"""Command line of the tuning harness. Run from the repository root:
  python3 -m geckopeach.harness run    CFG [--run-dir D] [--gens N]     one process does everything, resumable
  python3 -m geckopeach.harness plan   CFG|D                            write the plan of the current generation
  python3 -m geckopeach.harness run    CFG|D --shard I/N                score shard I of N of the current generation
  python3 -m geckopeach.harness merge  CFG|D                            all shards in: update the optimiser, next gen
  python3 -m geckopeach.harness report CFG|D [--final] [--no-write] [--force]
  python3 -m geckopeach.harness status CFG|D
  python3 -m geckopeach.harness bench-split CFG [--splits 1x4,2x2,4x1] [--n 24]   judge workers x threads
The run directory defaults to geckopeach/harness/runs/<name>. Full guide: geckopeach/harness/README.md."""
import argparse, json, os, sys, time

from . import config as C
from .runner import Run, fmt


def run_dir_of(path, override=None):
    if override:
        return override, (None if os.path.isdir(path) else C.load(path))
    if os.path.isdir(path):
        return path, None
    cfg = C.load(path)
    return os.path.join(C.REPO, 'geckopeach', 'harness', 'runs', cfg['name']), cfg


def open_run(path, override=None):
    d, cfg = run_dir_of(path, override)
    if os.path.exists(os.path.join(d, 'config.json')):
        if cfg is not None:
            Run.create(cfg, d)  # prints a note if the file or the engine changed
        return Run(d)
    if cfg is None:
        sys.exit(f'{d}: not a run directory (give the experiment file to start one)')
    return Run.create(cfg, d)


def cmd_run(a):
    run = open_run(a.cfg, a.run_dir)
    from . import backends
    print(f'run dir {run.dir}; backends {backends.describe()}; engine {run.R["engine"]}', flush=True)
    if a.shard:
        if run.finished():
            print('run already finished'); return
        i, n = map(int, a.shard.split('/'))
        t = time.time()
        p = run.plan()
        r = run.work((i, n), p['gen'])
        print(json.dumps({'gen': p['gen'], 'shard': a.shard, **r, 'secs': round(time.time() - t, 1)}))
        run.close()
        return
    stop_at = run.state()['gen'] + a.gens if a.gens else None
    while not run.finished() and (stop_at is None or run.state()['gen'] < stop_at):
        t = time.time()
        p = run.plan()
        n_c = sum(c['safe'] for c in p['cands'])
        print(f"gen {p['gen']}: {len(p['cands'])} candidates ({len(p['cands']) - n_c} rejected by the safety gate), "
              f"{len(p['jobs'])} jobs{' + heldout gate' if p['gate'] else ''}; plan {p['plan_secs']} s", flush=True)
        run.work((0, 1), p['gen'])
        rec = run.merge()
        print(fmt(rec) + f'  [{time.time() - t:.0f} s]', flush=True)
    run.close()


def cmd_plan(a):
    run = open_run(a.cfg, a.run_dir)
    if run.finished():
        print(json.dumps({'done': True})); return
    p = run.plan()
    print(json.dumps({'gen': p['gen'], 'cands': len(p['cands']), 'rejected': sum(not c['safe'] for c in p['cands']),
                      'jobs': len(p['jobs']), 'gate': p['gate']}))


def cmd_merge(a):
    run = open_run(a.cfg, a.run_dir)
    if run.finished():
        print('run already finished'); return
    print(fmt(run.merge()))


def cmd_status(a):
    run = open_run(a.cfg, a.run_dir)
    st = run.state()
    print(json.dumps({'gen': st['gen'], 'of': run.cfg['search']['generations'], 'done': st.get('done', False),
                      'adopted_gen': st['adopted']['gen'], 'adopted_heldout': st['adopted']['heldout']}))


def cmd_report(a):
    from .report import report
    d, _ = run_dir_of(a.cfg, a.run_dir)
    report(d, final=a.final, write=not a.no_write, force=a.force)


def cmd_bench(a):
    """Throughput of the judge pool for several workers x threads splits, on renders of the start knobs."""
    from . import evaluate as E, sentences
    from .render import RenderPool, knob_hash
    cfg = C.load(a.cfg)
    names, defaults, ranges, start = C.resolve_knobs(cfg)
    knobs = {**defaults, **start}
    sents = (sentences.TRAIN * 4)[:a.n]
    rp = RenderPool(cfg['workers']['render'], cfg['cache_dir'])
    wavs = rp.render([(knobs, s, cfg['voices'][0]) for s in sents])
    rp.close()
    jobs = []
    for j in cfg['judges']:
        for i, (s, w) in enumerate(zip(sents, wavs)):
            a_ = list(cfg['augments'])[i % len(cfg['augments'])]
            jobs.append({'key': f'{j}{i}', 'wav': w, 'text': s, 'augment': a_, 'aug_seed': i, 'judge': j})
    for sp in a.splits.split(','):
        w, t = map(int, sp.split('x'))
        pool = E.JudgePool(w, t)
        t0 = time.time()
        pool.map([dict(j, key=f'warm{k}') for k, j in enumerate(jobs[:max(w, 1) * len(cfg['judges'])])])  # load models
        t1 = time.time()
        pool.map(jobs)
        dt = time.time() - t1
        pool.close()
        print(f'{w} workers x {t} threads: {len(jobs)} jobs in {dt:.1f} s = {dt / len(jobs):.3f} s per job '
              f'(warm-up {t1 - t0:.1f} s)', flush=True)


def main():
    ap = argparse.ArgumentParser(prog='python3 -m geckopeach.harness', description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    for name, fn in [('run', cmd_run), ('plan', cmd_plan), ('merge', cmd_merge), ('status', cmd_status),
                     ('report', cmd_report), ('bench-split', cmd_bench)]:
        p = sub.add_parser(name)
        p.add_argument('cfg', help='experiment file (YAML/JSON) or run directory')
        p.add_argument('--run-dir')
        p.set_defaults(fn=fn)
        if name == 'run':
            p.add_argument('--shard', help='I/N: score only shard I of N of the current generation, then stop')
            p.add_argument('--gens', type=int, help='stop after this many more generations')
        if name == 'report':
            p.add_argument('--final', action='store_true', help='also score start and adopted on the final set')
            p.add_argument('--no-write', action='store_true')
            p.add_argument('--force', action='store_true', help='write knobs even if check.mjs fails')
        if name == 'bench-split':
            p.add_argument('--splits', default='1x4,2x2,4x1')
            p.add_argument('--n', type=int, default=24)
    a = ap.parse_args()
    a.fn(a)


if __name__ == '__main__':
    main()
