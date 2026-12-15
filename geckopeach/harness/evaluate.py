"""Scoring for the tuning harness.
A job is a pure function of (candidate knobs, voice, sentence, augment chain, augment seed, judge): render (cached),
resample to 16 kHz, augment with a seeded generator, transcribe, WER. Its key hashes all of these and the engine id,
so a job's result can be computed anywhere (any shard, any machine) and reused on resume.
Judging runs in a pool of worker processes; each loads a judge model once and keeps it (pin threads with
workers.threads). Score of a candidate = weighted mean over judges x augments (weights from the experiment file)
of the mean capped WER over voices x sentences.
Usage: geckopeach/harness/README.md."""
import hashlib, json, os, time
import multiprocessing as mp
import numpy as np


def job_key(cand_hash, voice, text, augment, aug_seed, judge, eng):
    s = json.dumps([cand_hash, voice, text, augment, int(aug_seed), judge, eng])
    return hashlib.sha256(s.encode()).hexdigest()[:24]


def aug_seed(base_seed, gen_tag, text, augment):
    """Common random numbers: every candidate of a generation gets the same noise for a (sentence, augment)."""
    h = hashlib.sha256(json.dumps([base_seed, gen_tag, text, augment]).encode()).hexdigest()
    return int(h[:8], 16)


# ---- worker process ----
_threads = 1


def _init(threads):
    global _threads
    _threads = threads
    for v in ('OMP_NUM_THREADS', 'MKL_NUM_THREADS', 'OPENBLAS_NUM_THREADS'):
        os.environ[v] = str(threads)
    try:
        import torch
        torch.set_num_threads(threads)
    except Exception:
        pass


def _judge(name):
    from . import backends
    j = backends.judges()
    try:
        return j.get(name, threads=_threads)
    except TypeError:
        return j.get(name)


MOS_PREFIX = 'mos:'  # a judge named mos:<predictor> is a naturalness judge (harness/mos.py), not an ASR


def run_one(job):
    """job: {key, wav, text, augment, aug_seed, judge}. Returns {key, hyp, wer, secs} (ASR judge) or
    {key, hyp: '', wer: None, mos, secs} (judge mos:<predictor>)."""
    from . import backends
    from .render import load16k
    t = time.time()
    audio = load16k(job['wav'])
    audio = backends.augment().apply(job['augment'], audio, np.random.default_rng(job['aug_seed']))
    if job['judge'].startswith(MOS_PREFIX):
        from . import mos
        m = mos.get(job['judge'][len(MOS_PREFIX):], threads=_threads).score(audio)
        return {'key': job['key'], 'hyp': '', 'wer': None, 'mos': float(m), 'secs': round(time.time() - t, 3)}
    hyp = _judge(job['judge']).transcribe(audio)
    return {'key': job['key'], 'hyp': hyp, 'wer': float(backends.text().wer(job['text'], hyp)),
            'secs': round(time.time() - t, 3)}


class JudgePool:
    """workers processes x threads each. workers=0 runs in this process (debugging)."""

    def __init__(self, workers, threads):
        self.workers, self.threads = workers, threads
        self.pool = mp.get_context('spawn').Pool(workers, initializer=_init, initargs=(threads,)) if workers else None
        if not workers:
            _init(threads)

    def map(self, jobs, on_result=None):
        # Sorted by judge, so each worker mostly meets one model (each still loads any judge it is given).
        jobs = sorted(jobs, key=lambda j: (j['judge'], j['key']))
        it = self.pool.imap_unordered(run_one, jobs, chunksize=1) if self.pool else map(run_one, jobs)
        out = []
        for r in it:
            out.append(r)
            if on_result:
                on_result(r)
        return out

    def close(self):
        if self.pool:
            self.pool.close(); self.pool.join()


def aggregate(rows, judges, augments, wer_cap):
    """rows: dicts with judge, augment, wer. -> (score, table {judge: {augment: mean WER}})."""
    table = {}
    for r in rows:
        if r.get('wer') is None: continue  # MOS rows (mos_mean)
        table.setdefault(r['judge'], {}).setdefault(r['augment'], []).append(min(r['wer'], wer_cap))
    num = den = 0.0
    out = {}
    for j, wj in judges.items():
        for a, wa in augments.items():
            v = table.get(j, {}).get(a)
            if not v:
                continue
            m = float(np.mean(v))
            out.setdefault(j, {})[a] = m
            num += wj * wa * m; den += wj * wa
    return (num / den if den else float('nan')), out


def mos_mean(rows, predictors):
    """rows: dicts with judge, mos (judge = mos:<predictor>). -> weighted mean MOS over predictors (each the mean over
    its rows), or None if there are none."""
    num = den = 0.0
    for p, w in predictors.items():
        v = [r['mos'] for r in rows if r['judge'] == MOS_PREFIX + p and r.get('mos') is not None]
        if v:
            num += w * float(np.mean(v)); den += w
    return num / den if den else None
