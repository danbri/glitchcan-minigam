"""Report on a run: the generation log, a WER table per judge x augment (start knobs against adopted knobs, on the
heldout set and, with --final, on the final set), and the adopted knobs written to
geckopeach/data/knobs-<voice>-<run>.json after a full safety check (check.mjs stability and words, with the knobs
applied; a failing candidate is not written unless --force).
Usage: geckopeach/harness/README.md."""
import glob, json, os
import numpy as np

from . import safety as S
from .config import REPO
from .render import knob_hash
from .runner import Run, _jsonl, fmt


def mos_table(rows, title):
    """Naturalness judges (judge mos:<predictor>): mean MOS per label, paired difference +- SE over sentences."""
    rows = [r for r in rows if r.get('mos') is not None]
    if not rows:
        return
    labels = list(dict.fromkeys(r['label'] for r in rows))
    print(f'\n{title}: naturalness (mean predicted MOS, 1-5, higher is better)')
    for j in sorted({r['judge'] for r in rows}):
        per = {l: {(r['voice'], r['text']): r['mos'] for r in rows if r['label'] == l and r['judge'] == j} for l in labels}
        line = j.ljust(18) + ''.join(f'{l} {np.mean(list(per[l].values())):.3f}  ' for l in labels if per[l])
        if len(labels) > 1:
            d = [per[labels[1]][k] - per[labels[0]][k] for k in per[labels[0]] if k in per[labels[1]]]
            if len(d) > 1:
                line += f'{labels[1]} - {labels[0]} {np.mean(d):+.3f} +- {np.std(d, ddof=1) / np.sqrt(len(d)):.3f}'
        print(line)


def table(rows, cfg, cap, title):
    mos_table(rows, title)
    rows = [r for r in rows if r.get('wer') is not None]
    by = {}
    for r in rows:
        by.setdefault((r['label'], r['judge'], r['augment']), []).append(min(r['wer'], cap))
    labels = list(dict.fromkeys(r['label'] for r in rows))
    print(f'\n{title} (mean capped WER over {len({r["text"] for r in rows})} sentences x {len(cfg["voices"])} voice(s))')
    print('judge'.ljust(18) + 'augment'.ljust(22) + ''.join(l.rjust(10) for l in labels) + ('  2nd-1st' if len(labels) > 1 else ''))
    for j in cfg['judges']:
        for a in cfg['augments']:
            vals = [np.mean(by[(l, j, a)]) if (l, j, a) in by else None for l in labels]
            d = f'{vals[1] - vals[0]:+9.3f}' if len(vals) > 1 and None not in vals[:2] else ''
            print(j.ljust(18) + a.ljust(22) + ''.join(('%10.3f' % v) if v is not None else '         -' for v in vals) + d)
    # Paired difference over sentence x voice x judge x augment cells, weighted score
    for other in labels[1:]:
        pa = {(r['voice'], r['text'], r['judge'], r['augment']): min(r['wer'], cap) for r in rows if r['label'] == labels[0]}
        pb = {(r['voice'], r['text'], r['judge'], r['augment']): min(r['wer'], cap) for r in rows if r['label'] == other}
        sents = sorted({k[1] for k in pa})
        w = lambda k: cfg['judges'][k[2]] * cfg['augments'][k[3]]
        per = []
        for s in sents:  # per-sentence weighted difference, then its mean and standard error
            ks = [k for k in pa if k[1] == s and k in pb]
            if ks:
                per.append(sum(w(k) * (pb[k] - pa[k]) for k in ks) / sum(w(k) for k in ks))
        if len(per) > 1:
            print(f'weighted {other} - {labels[0]}: {np.mean(per):+.3f} +- {np.std(per, ddof=1) / np.sqrt(len(per)):.3f} '
                  f'(SE over {len(per)} sentences)')


def report(run_dir, final=False, write=True, force=False):
    run = Run(run_dir)
    cfg, R, st = run.cfg, run.R, run.state()
    cap = cfg['score']['wer_cap']
    print(f"run {cfg['name']}: method {cfg['search']['method']}, {len(R['names'])} knobs, engine {R['engine']} "
          f"(git {str(R['git'])[:10]}), generation {st['gen']} of {cfg['search']['generations']}"
          + (' (done)' if st.get('done') else ''))
    for rec in _jsonl(os.path.join(run_dir, 'log.jsonl')):
        print(fmt(rec))
    start = {'label': 'start', 'knobs': run.knobs(run.to_z(R['start'])), 'hash': None}
    start['hash'] = knob_hash(start['knobs'])
    ad = st['adopted']
    adopted = {'label': 'adopted', 'knobs': ad['knobs'], 'hash': ad['hash']}
    print(f"\nadopted: from generation {ad['gen']} (None = the start knobs), heldout score {ad['heldout']}")
    res = _jsonl(os.path.join(run_dir, 'results.jsonl'))
    # the mean at the last heldout gate (scored even when not adopted; absent if the safety gate rejected it)
    mean_hash = None
    for pth in sorted(glob.glob(os.path.join(run_dir, 'gens', 'g*', 'plan.json'))):
        p = json.load(open(pth))
        if p['gate']:
            if p['cands'][0]['safe']:
                mean_hash, mean_gen = p['cands'][0]['hash'], p['gen']
    if mean_hash:
        print(f'mean: the optimiser mean scored at the gate of generation {mean_gen}')
    for set_name in ['heldout'] + (['final'] if final else []):
        if set_name == 'final':
            rows = run.eval_set([dict(start), dict(adopted)], 'final')
        else:
            rows = [r for r in res if r['set'] == 'heldout' and r['cand'] in (start['hash'], adopted['hash'], mean_hash)]
        lab = {mean_hash: 'mean', adopted['hash']: 'adopted', start['hash']: 'start'} if mean_hash else {}
        lab.update({adopted['hash']: 'adopted', start['hash']: 'start'})  # start wins when they are the same knobs
        rows = [{**r, 'label': lab[r['cand']]} for r in rows]
        order = {'start': 0, 'adopted': 1, 'mean': 2}
        rows.sort(key=lambda r: order[r['label']])
        if rows:
            table(rows, cfg, cap, f'{set_name} set')
    run.close()
    moved = {n: ad['knobs'][n] for n in R['names'] if abs(ad['knobs'][n] - R['defaults'][n]) > 1e-9}
    moved.update({n: v for n, v in R['start'].items() if n not in moved and n not in R['names']})
    print('\nadopted knobs moved from the start (share of the range):')
    for n in R['names']:
        lo, hi = R['ranges'][n]
        d = (ad['knobs'][n] - start['knobs'][n]) / (hi - lo)
        if abs(d) > 1e-6:
            print(f'  {n:28s} {start["knobs"][n]:10.4g} -> {ad["knobs"][n]:10.4g}  ({d:+.2f})')
    if not write:
        return
    if ad['gen'] is None:
        print('\nnothing adopted (the start knobs held on heldout): no knobs file written')
        return
    chk = S.check(ad['knobs'], ('stability', 'words'))
    print(f"\nsafety (check.mjs stability + words, knobs applied): {'ok' if chk['ok'] else 'FAIL'}; crest {chk['crest']}")
    for f in chk['fails']:
        print('  FAIL', f)
    if not chk['ok'] and not force:
        print('not written (use --force to write anyway)')
        return
    for v in cfg['voices']:
        out = os.path.join(REPO, 'geckopeach', 'data', f'knobs-{v}-{cfg["name"]}.json')
        with open(out, 'w') as f:
            json.dump(moved, f, indent=1)
        print('wrote', os.path.relpath(out, REPO))
