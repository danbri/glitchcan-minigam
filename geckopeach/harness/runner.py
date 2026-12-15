"""Orchestration of a tuning run: plan a generation, work on a shard of its jobs, merge, repeat.
Run directory (everything needed to resume or to continue on another machine):
  config.json            the resolved experiment (knob names, ranges, defaults, start, engine id, git commit)
  state.json             generation counter, optimiser state, adopted knobs and their heldout score
  gens/gNNNN/plan.json   candidates (knobs, safety verdict), the job list, optimiser state after ask
  gens/gNNNN/shard-I-of-N.jsonl   results of one shard
  results.jsonl          every merged job result; log.jsonl one line per generation; safety.jsonl check cache
Usage: geckopeach/harness/README.md."""
import glob, json, os, time
import numpy as np

from . import config as C, evaluate as E, safety as S, search, sentences
from .render import RenderPool, engine_id, git_sha, knob_hash


def _w(path, obj):
    tmp = f'{path}.{os.getpid()}.tmp'
    with open(tmp, 'w') as f:
        json.dump(obj, f, indent=1)
    os.replace(tmp, path)


def _r(path):
    with open(path) as f:
        return json.load(f)


def _jsonl(path):
    if not os.path.exists(path):
        return []
    with open(path) as f:
        return [json.loads(l) for l in f if l.strip()]


class Run:
    def __init__(self, run_dir):
        self.dir = run_dir
        self.cfg = _r(os.path.join(run_dir, 'config.json'))
        self._rpool = self._jpool = None

    # ---- set-up ----
    @staticmethod
    def create(cfg, run_dir):
        os.makedirs(os.path.join(run_dir, 'gens'), exist_ok=True)
        cp = os.path.join(run_dir, 'config.json')
        names, defaults, ranges, start = C.resolve_knobs(cfg)
        eng = engine_id()
        full = {**cfg, 'resolved': {'names': names, 'defaults': defaults, 'ranges': ranges, 'start': start,
                                    'engine': eng, 'git': git_sha()}}
        if os.path.exists(cp):
            old = _r(cp)
            if old['resolved']['engine'] != eng:
                print(f'note: engine changed since this run started ({old["resolved"]["engine"]} -> {eng}); '
                      'renders and job results are keyed by engine, so old ones are not reused')
            old_cfg = {k: v for k, v in old.items() if k != 'resolved'}
            if old_cfg != cfg:
                print('note: experiment file differs from the run directory copy; the run directory copy is used')
            return Run(run_dir)
        _w(cp, full)
        run = Run(run_dir)
        z0 = run.to_z(start)
        opt = search.make(cfg['search']['method'], z0, cfg['search'], cfg['seed'])
        _w(os.path.join(run_dir, 'state.json'), {'gen': 0, 'opt': opt.to_state(), 'adopted': {
            'z': z0.tolist(), 'knobs': run.knobs(z0), 'hash': knob_hash(run.knobs(z0)), 'heldout': None, 'gen': None}})
        return run

    @property
    def R(self):
        return self.cfg['resolved']

    @property
    def nat(self):
        """naturalness section (runs made before it existed have none: off)."""
        return {**C.DEFAULTS['naturalness'], **self.cfg.get('naturalness', {})}

    def state(self):
        return _r(os.path.join(self.dir, 'state.json'))

    def to_z(self, knobs):
        return np.clip(np.array([(knobs.get(n, self.R['defaults'][n]) - lo) / (hi - lo)
                                 for n, (lo, hi) in ((n, self.R['ranges'][n]) for n in self.R['names'])], float), 0, 1)

    def knobs(self, z):
        """Full knob dict (every knob the engine has; tuned ones from z, the rest from the start file/defaults)."""
        base = {n: self.R['start'].get(n, v) for n, v in self.R['defaults'].items()}
        for i, n in enumerate(self.R['names']):
            lo, hi = self.R['ranges'][n]
            base[n] = round(float(lo + np.clip(z[i], 0, 1) * (hi - lo)), 6)
        return base

    def opt(self, st):
        o = search.make(self.cfg['search']['method'], np.zeros(len(self.R['names'])), self.cfg['search'], self.cfg['seed'])
        o.from_state(st)
        return o

    def gdir(self, gen):
        d = os.path.join(self.dir, 'gens', f'g{gen:04d}')
        os.makedirs(d, exist_ok=True)
        return d

    # ---- safety, cached per knob hash ----
    def safety(self, knob_list):
        path = os.path.join(self.dir, 'safety.jsonl')
        sc = self.cfg['safety']
        tag = ','.join(sc['checks'])
        cache = {(r['hash'], r['checks']): r for r in _jsonl(path)}
        todo = [k for k in {knob_hash(k): k for k in knob_list}.values() if (knob_hash(k), tag) not in cache]
        if todo and sc['mode'] != 'off':
            res = S.check_many(todo, sc['checks'], workers=max(1, self.cfg['workers']['render']))
            with open(path, 'a') as f:
                for k, r in zip(todo, res):
                    row = {'hash': knob_hash(k), 'checks': tag, **r}
                    cache[(row['hash'], tag)] = row
                    f.write(json.dumps(row) + '\n')
        out = []
        for k in knob_list:
            r = cache.get((knob_hash(k), tag), {'ok': True, 'crest': {}, 'finite': {}, 'fails': []})
            out.append(S.verdict(r, sc) if sc['mode'] != 'off' else (True, 0.0, None))
        return out

    # ---- plan ----
    def plan(self, gen=None):
        st = self.state()
        gen = st['gen'] if gen is None else gen
        path = os.path.join(self.gdir(gen), 'plan.json')
        if os.path.exists(path):
            return _r(path)
        cfg, G = self.cfg, self.cfg['search']['generations']
        t = time.time()
        rng = np.random.default_rng([cfg['seed'], gen])
        opt = self.opt(st['opt'])
        gate_only = gen >= G
        if gate_only:  # after the last update: only the heldout gate for the final mean
            zs, labels = [opt.mean()], ['mu']
        else:
            zs, labels = opt.ask(gen, rng)
        cands = []
        for z, lab in zip(zs, labels):
            k = self.knobs(z)
            cands.append({'label': lab, 'z': [float(x) for x in z], 'knobs': k, 'hash': knob_hash(k)})
        adopted = st['adopted']
        gate = gate_only or (cfg['heldout']['every'] and gen % cfg['heldout']['every'] == 0)
        extra = [{'label': 'adopted', 'z': adopted['z'], 'knobs': adopted['knobs'], 'hash': adopted['hash']}] if gate else []
        verdicts = self.safety([c['knobs'] for c in cands + extra])
        for c, (safe, pen, crest) in zip(cands + extra, verdicts):
            c.update(safe=safe, penalty=round(pen, 4), crest=crest)
        sc = cfg['sentences']
        train = sentences.resolve(sc['train'])
        batch = [train[i] for i in sorted(rng.choice(len(train), min(sc['batch'], len(train)), replace=False))]
        jobs = []

        def add(c, set_name, sents, tag):
            if not c['safe']:
                return  # hard constraint: an unsafe candidate is never rendered or judged
            for v in cfg['voices']:
                for s in sents:
                    for a in cfg['augments']:
                        seed = E.aug_seed(cfg['seed'], tag, s, a)
                        for j in cfg['judges']:
                            jobs.append({'key': E.job_key(c['hash'], v, s, a, seed, j, self.R['engine']),
                                         'cand': c['hash'], 'set': set_name, 'voice': v, 'text': s, 'augment': a,
                                         'aug_seed': seed, 'judge': j})
                    nat = self.nat
                    if nat['mode'] != 'off':  # naturalness judges: one augment, every candidate, same sentences
                        a = nat['augment']
                        seed = E.aug_seed(cfg['seed'], tag, s, a)
                        for m in nat['judges']:
                            j = E.MOS_PREFIX + m
                            jobs.append({'key': E.job_key(c['hash'], v, s, a, seed, j, self.R['engine']),
                                         'cand': c['hash'], 'set': set_name, 'voice': v, 'text': s, 'augment': a,
                                         'aug_seed': seed, 'judge': j})
        if not gate_only:
            for c in cands:
                add(c, 'train', batch, f'g{gen}')
        if gate:
            for c in [cands[0]] + extra:
                add(c, 'heldout', sentences.resolve(sc['heldout']), 'heldout')
        seen, uniq = set(), []
        for j in jobs:
            if j['key'] not in seen:
                seen.add(j['key']); uniq.append(j)
        uniq.sort(key=lambda j: (j['cand'], j['voice'], j['text'], j['judge'], j['augment']))  # shards share renders
        p = {'gen': gen, 'gate': bool(gate), 'gate_only': gate_only, 'batch': batch, 'cands': cands, 'extra': extra,
             'jobs': uniq, 'opt_after_ask': opt.to_state(), 'engine': self.R['engine'], 'plan_secs': round(time.time() - t, 1)}
        _w(path, p)
        return p

    # ---- work ----
    def done_keys(self, gen):
        keys = {r['key']: r for r in _jsonl(os.path.join(self.dir, 'results.jsonl'))}
        for f in glob.glob(os.path.join(self.gdir(gen), 'shard-*.jsonl')):
            keys.update({r['key']: r for r in _jsonl(f)})
        return keys

    def pools(self):
        w = self.cfg['workers']
        if self._rpool is None:
            self._rpool = RenderPool(w['render'], self.cfg['cache_dir'], self.R['engine'])
            self._jpool = E.JudgePool(w['judge'], w['threads'])
        return self._rpool, self._jpool

    def work(self, shard=(0, 1), gen=None, quiet=False):
        p = self.plan(gen)
        i, n = shard
        N = len(p['jobs'])
        mine = p['jobs'][i * N // n:(i + 1) * N // n]
        done = self.done_keys(p['gen'])
        todo = [j for j in mine if j['key'] not in done]
        if not todo:
            return {'jobs': len(mine), 'ran': 0, 'render_s': 0, 'judge_s': 0}
        rp, jp = self.pools()
        knobs = {c['hash']: c['knobs'] for c in p['cands'] + p['extra']}
        t = time.time()
        wavs = rp.render([(knobs[j['cand']], j['text'], j['voice']) for j in todo])
        t_render = time.time() - t
        out_path = os.path.join(self.gdir(p['gen']), f'shard-{i}-of-{n}.jsonl')
        meta = {j['key']: j for j in todo}
        t = time.time()
        with open(out_path, 'a') as f:
            def save(r):
                f.write(json.dumps({**{k: v for k, v in meta[r['key']].items() if k != 'wav'}, **r, 'gen': p['gen']}) + '\n')
                f.flush()
            jp.map([{**j, 'wav': w} for j, w in zip(todo, wavs)], save)
        t_judge = time.time() - t
        if not quiet:
            print(f'  shard {i}/{n}: {len(todo)} jobs, render {t_render:.1f} s ({rp.stats["renders"]} new, '
                  f'{rp.stats["hits"]} cached), judge {t_judge:.1f} s ({t_judge / len(todo):.2f} s per job)', flush=True)
        return {'jobs': len(mine), 'ran': len(todo), 'render_s': round(t_render, 1), 'judge_s': round(t_judge, 1)}

    # ---- merge ----
    def mos(self, rows_by_cand, c):
        """Weighted mean MOS of a candidate (naturalness judges), None when naturalness is off or not scored."""
        nat = self.nat
        return None if nat['mode'] == 'off' else E.mos_mean(rows_by_cand.get(c['hash'], []), nat['judges'])

    def score(self, rows_by_cand, c):
        """Lower is better. objective mode adds weight * (5 - MOS) / 4 (MOS 5 adds nothing, MOS 1 adds weight)."""
        cfg = self.cfg
        s, table = E.aggregate(rows_by_cand.get(c['hash'], []), cfg['judges'], cfg['augments'], cfg['score']['wer_cap'])
        if not c['safe']:
            return None, table
        m = self.mos(rows_by_cand, c)
        if self.nat['mode'] == 'objective' and m is not None:
            s += self.nat['weight'] * (5.0 - m) / 4.0
        return s + c['penalty'], table

    def mos_guard(self, m, ref):
        """guard mode: True if MOS m is acceptable against the reference MOS ref (the mean's, or the adopted's)."""
        nat = self.nat
        if nat['mode'] != 'guard' or m is None:
            return True
        if nat['min_mos'] is not None and m < nat['min_mos']:
            return False
        return ref is None or m >= ref - nat['max_drop']

    def merge(self):
        st = self.state()
        gen = st['gen']
        p = self.plan(gen)
        done = self.done_keys(gen)
        missing = [j for j in p['jobs'] if j['key'] not in done]
        if missing:
            raise SystemExit(f'merge: generation {gen} has {len(missing)} of {len(p["jobs"])} jobs without results '
                             '(run the missing shards first)')
        have = {r['key'] for r in _jsonl(os.path.join(self.dir, 'results.jsonl'))}
        with open(os.path.join(self.dir, 'results.jsonl'), 'a') as f:
            for j in p['jobs']:
                if j['key'] not in have:
                    f.write(json.dumps({**j, **{k: done[j['key']].get(k) for k in ('hyp', 'wer', 'mos', 'secs')},
                                        'gen': gen}) + '\n')
        by = {}
        for j in p['jobs']:
            by.setdefault((j['set'], j['cand']), []).append({**j, 'wer': done[j['key']]['wer'],
                                                              'mos': done[j['key']].get('mos')})
        train = {h: v for (s_, h), v in by.items() if s_ == 'train'}
        held = {h: v for (s_, h), v in by.items() if s_ == 'heldout'}
        scores = [self.score(train, c)[0] for c in p['cands']]
        rec = {'gen': gen, 'time': time.strftime('%Y-%m-%dT%H:%M:%S')}
        if self.nat['mode'] != 'off':
            moss = [self.mos(train, c) for c in p['cands']]
            rec['mu_mos'] = moss[0]
            if not p['gate_only']:
                ok = [m for m in moss[1:] if m is not None]
                rec['group_mos'] = float(np.mean(ok)) if ok else None
                if self.nat['mode'] == 'guard':  # a candidate that loses naturalness against the mean ranks worst
                    bad = [i for i in range(1, len(scores)) if scores[i] is not None and not self.mos_guard(moss[i], moss[0])]
                    for i in bad:
                        scores[i] = None
                    rec['mos_rejected'] = len(bad)
        if not p['gate_only']:
            opt = self.opt(p['opt_after_ask'])
            opt.tell([np.array(c['z']) for c in p['cands']], [c['label'] for c in p['cands']], scores)
            st['opt'] = opt.to_state()
            ok = [s for s in scores[1:] if s is not None]
            rec.update(mu_train=scores[0], group_mean=float(np.mean(ok)) if ok else None,
                       group_best=min(ok) if ok else None, rejected=sum(s is None for s in scores),
                       crest_max=max((c['crest'] or 0) for c in p['cands']))
        if p['gate']:
            ad = st['adopted']
            hs = {c['hash']: self.score(held, c)[0] for c in [p['cands'][0]] + p['extra']}
            ad_score = hs.get(ad['hash'])
            mu_c = p['cands'][0]
            mu_score = hs.get(mu_c['hash'])
            rec.update(mu_heldout=mu_score, adopted_heldout=ad_score)
            ad['heldout'] = ad_score  # same sentences and noise seeds at every gate, so comparable
            nat_ok = True
            if self.nat['mode'] != 'off':
                byh = {c['hash']: self.mos(held, c) for c in [mu_c] + p['extra']}
                rec.update(mu_heldout_mos=byh.get(mu_c['hash']), adopted_heldout_mos=byh.get(ad['hash']))
                nat_ok = self.mos_guard(byh.get(mu_c['hash']), byh.get(ad['hash']))
                ad['heldout_mos'] = byh.get(ad['hash'])
                if not nat_ok:
                    rec['mos_blocked'] = True
            if nat_ok and mu_c['hash'] != ad['hash'] and mu_score is not None and (ad_score is None or mu_score < ad_score - self.cfg['heldout']['min_gain']):
                st['adopted'] = {'z': mu_c['z'], 'knobs': mu_c['knobs'], 'hash': mu_c['hash'], 'heldout': mu_score,
                                 'heldout_mos': rec.get('mu_heldout_mos'), 'gen': gen}
                rec['adopted'] = True
        st['gen'] = gen + 1
        if p['gate_only']:
            st['done'] = True
        with open(os.path.join(self.dir, 'log.jsonl'), 'a') as f:
            f.write(json.dumps(rec) + '\n')
        _w(os.path.join(self.dir, 'state.json'), st)
        return rec

    def eval_set(self, cands, set_name):
        """Score knob sets (dicts with knobs, hash, label) on a sentence set outside the search (report --final).
        Same noise seeds as the heldout gate (tag = set name). Results go to results.jsonl with set = set_name."""
        cfg = self.cfg
        sents = sentences.resolve(cfg['sentences'].get(set_name, set_name))
        verdicts = self.safety([c['knobs'] for c in cands])
        jobs = []
        for c, (safe, pen, crest) in zip(cands, verdicts):
            c.update(safe=safe, penalty=pen, crest=crest)
            for v in cfg['voices']:
                for s_ in sents:
                    for a in cfg['augments']:
                        seed = E.aug_seed(cfg['seed'], set_name, s_, a)
                        for j in cfg['judges']:
                            jobs.append({'key': E.job_key(c['hash'], v, s_, a, seed, j, self.R['engine']), 'cand': c['hash'],
                                         'set': set_name, 'voice': v, 'text': s_, 'augment': a, 'aug_seed': seed, 'judge': j})
        res_path = os.path.join(self.dir, 'results.jsonl')
        done = {r['key']: r for r in _jsonl(res_path)}
        todo = list({j['key']: j for j in jobs if j['key'] not in done}.values())
        if todo:
            rp, jp = self.pools()
            knobs = {c['hash']: c['knobs'] for c in cands}
            wavs = rp.render([(knobs[j['cand']], j['text'], j['voice']) for j in todo])
            with open(res_path, 'a') as f:
                for r in jp.map([{**j, 'wav': w} for j, w in zip(todo, wavs)]):
                    row = {**next(j for j in todo if j['key'] == r['key']), **r, 'gen': None}
                    done[r['key']] = row
                    f.write(json.dumps(row) + '\n')
        return [{**j, 'wer': done[j['key']]['wer'], 'hyp': done[j['key']]['hyp']} for j in jobs]

    def finished(self):
        st = self.state()
        return st.get('done', False)

    def close(self):
        if self._rpool:
            self._rpool.close(); self._jpool.close()


def fmt(rec):
    f = lambda v: '-' if v is None else f'{v:.3f}'
    s = f"gen {rec['gen']:3d}"
    if 'mu_train' in rec:
        s += f"  mean {f(rec['mu_train'])}  group {f(rec['group_mean'])}  best {f(rec['group_best'])}  " \
             f"rejected {rec['rejected']}  crest max {rec['crest_max']:.1f} dB"
    if 'mu_mos' in rec:
        s += f"  MOS mean {f(rec['mu_mos'])} group {f(rec.get('group_mos'))} rejected {rec.get('mos_rejected', 0)}"
    if 'mu_heldout' in rec:
        s += f"  | heldout mean {f(rec['mu_heldout'])} adopted {f(rec['adopted_heldout'])}" + \
             (f"  MOS {f(rec.get('mu_heldout_mos'))} / {f(rec.get('adopted_heldout_mos'))}" if 'mu_heldout_mos' in rec else '') + \
             ('  MOS-BLOCKED' if rec.get('mos_blocked') else '') + ('  ADOPTED' if rec.get('adopted') else '')
    return s
