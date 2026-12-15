#!/usr/bin/env python3
"""Naturalness table: predicted MOS (harness/mos.py: UTMOS22 strong, DNSMOS P.835/P.808) of the current engine's
voices and backends, the bench's other engines and real speech, on the 30 held-out Harvard sentences.

Run from the repository root, after tools/wer-history.py has filled its work directory (same --work):
    nice -n 10 python3 geckopeach/tools/naturalness.py --work <dir>            # score, write CSV and JSON
    python3 geckopeach/tools/naturalness.py --work <dir> --json-only           # JSON from the CSV only
Systems (renders under <work>/wav/<id>/<voice>-NN.wav, as wer-history.py writes them):
  Geckopeach tube man and woman at the engine commit (wer-history.py COMMITS, last entry = the current engine);
  formant and hybrid backends, man and woman (woman renders are made here if missing: wer-history renders only man);
  eSpeak NG en-us / en-us+f3; CHIMERA male / female (the bench's engine, MIT).
Real speech (different sentences): CMU ARCTIC bdl (man) and slt (woman), first 30 utterances each
(huggingface.co/datasets/MikhailT/cmu-arctic, MIT/BSD-style CMU licence), LibriSpeech dev-clean dummy 0-9 (CC BY 4.0).
Checks of the predictors: ARCTIC bdl with pink noise at 5 dB SNR and through the telephone chain ('tel').
Writes docs/geckopeach-naturalness-20261215.csv and the "naturalness" key of geckopeach/wer-history.json
(the chart module geckopeach/wer-chart.js draws it as a second small panel). Scores cache: <work>/mos.json.
Method and results: docs/geckopeach-20261215.md, "Naturalness"; harness/README.md, "Naturalness judges (MOS)"."""
import argparse, csv, importlib.util, io, json, os, sys

import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'geckopeach'))
from harness import audio, augment, mos  # noqa: E402

CSV = os.path.join(ROOT, 'docs', 'geckopeach-naturalness-20261215.csv')
JSON_OUT = os.path.join(ROOT, 'geckopeach', 'wer-history.json')
PREDICTORS = ['utmos22', 'dnsmos-sig', 'dnsmos-ovrl', 'dnsmos-p808']
ARCTIC = 'https://huggingface.co/datasets/MikhailT/cmu-arctic/resolve/main/data/%s'
ARCTIC_FILES = {'bdl': 'bdl-00000-of-00001-0c683a89629915f1.parquet', 'slt': 'slt-00000-of-00001-3dd3ad8fa62951ad.parquet'}


def wer_history():
    spec = importlib.util.spec_from_file_location('wer_history', os.path.join(os.path.dirname(__file__), 'wer-history.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


def systems(wh):
    """(id, name, kind, voice, sentences) per system; id is the render dir under <work>/wav."""
    eng = wh.COMMITS[-1][0]
    e = wh.engine_sha()
    out = [(eng, 'Geckopeach tube (%s)' % eng, 'gecko', v, 'same') for v in ('man', 'woman')]
    out += [('%s-%s' % (b, e), 'Geckopeach %s backend (%s)' % (b, e), b, v, 'same')
            for b in ('formant', 'hybrid') for v in ('man', 'woman')]
    out += [('espeak', 'eSpeak NG ' + ('en-us' if v == 'man' else 'en-us+f3'), 'espeak', v, 'same') for v in ('man', 'woman')]
    out += [('chimera', 'CHIMERA ' + ('male' if v == 'man' else 'female'), 'chimera', v, 'same') for v in ('man', 'woman')]
    return out


def render_woman_backends(wh, work):
    e = wh.engine_sha()
    rpath = os.path.join(work, 'r.mjs')
    open(rpath, 'w').write(wh.RENDERER)
    for b in ('formant', 'hybrid'):
        out = os.path.join(work, 'wav', '%s-%s' % (b, e))
        os.makedirs(out, exist_ok=True)
        todo = [{'text': s, 'voice': 'woman', 'backend': b, 'out': os.path.join(out, 'woman-%02d.wav' % i)}
                for i, s in enumerate(wh.SENTS)]
        todo = [j for j in todo if not os.path.exists(j['out'])]
        if not todo: continue
        jp = os.path.join(out, 'jobs-woman.json')
        json.dump(todo, open(jp, 'w'))
        wh.sh('node', rpath, ROOT, jp)
        print('rendered', b, 'woman', len(todo), flush=True)


def arctic(work, spk, n=30):
    import pyarrow.parquet as pq, soundfile as sf
    p = os.path.join(work, 'arctic-%s.parquet' % spk)
    if not os.path.exists(p):
        from urllib.request import urlretrieve
        urlretrieve(ARCTIC % ARCTIC_FILES[spk], p)
    t = pq.read_table(p, columns=['file', 'audio']).slice(0, n).to_pylist()
    out = []
    for r in t:
        x, fs = sf.read(io.BytesIO(r['audio']['bytes']), dtype='float32')
        out.append(('arctic-%s/%s' % (spk, r['file']), audio.to16k(x, fs)))
    return out


def clips(wh, work):
    """[(system id, name, kind, voice, sentences, [(clip key, audio16k)])]."""
    out = []
    for sid, name, kind, v, sents in systems(wh):
        ps = [os.path.join(work, 'wav', sid, '%s-%02d.wav' % (v, i)) for i in range(len(wh.SENTS))]
        if not all(os.path.exists(p) for p in ps):
            print('missing renders, skipped:', sid, v); continue
        out.append((sid, name, kind, v, sents, [(os.path.relpath(p, work), lambda p=p: audio.load16k(p)) for p in ps]))
    bdl, slt = arctic(work, 'bdl'), arctic(work, 'slt')
    out.append(('arctic-bdl', 'real speech, CMU ARCTIC bdl', 'real', 'man', 'different', [(k, lambda x=x: x) for k, x in bdl]))
    out.append(('arctic-slt', 'real speech, CMU ARCTIC slt', 'real', 'woman', 'different', [(k, lambda x=x: x) for k, x in slt]))
    try:
        ls = wh.librispeech()
        out.append(('librispeech', 'real speech, LibriSpeech dev-clean 0-9', 'real', 'mixed', 'different',
                    [('librispeech/%d' % i, lambda x=x: x) for i, (x, _) in enumerate(ls)]))
    except Exception as e:
        print('librispeech skipped:', e)
    for aug, label in (('pink:5', 'pink noise 5 dB'), ('tel', 'telephone chain')):
        out.append(('arctic-bdl+' + aug, 'check: ARCTIC bdl, ' + label, 'check', 'man', 'different',
                    [(k + '+' + aug, lambda x=x, i=i, a=aug: augment.apply(a, x, np.random.default_rng(i)))
                     for i, (k, x) in enumerate(bdl)]))
    return out


def score_all(wh, work, threads):
    cpath = os.path.join(work, 'mos.json')
    cache = json.load(open(cpath)) if os.path.exists(cpath) else {}
    ut, dn = mos.get('utmos22', threads), mos.get('dnsmos-ovrl', threads)
    rows = []
    for sid, name, kind, v, sents, cl in clips(wh, work):
        per = {p: [] for p in PREDICTORS}
        for key, load in cl:
            if key not in cache:
                x = load()
                s = {'utmos22': ut.score(x)}
                s.update(dn.scores(x))
                cache[key] = s
                json.dump(cache, open(cpath, 'w'))
            for p in PREDICTORS: per[p].append(cache[key][p])
        for p in PREDICTORS:
            a = np.array(per[p])
            rows.append({'system': sid, 'name': name, 'kind': kind, 'voice': v, 'sentences': sents, 'predictor': p,
                         'n': len(a), 'mos': round(float(a.mean()), 3), 'se': round(float(a.std(ddof=1) / np.sqrt(len(a))), 3)})
        print(sid, v, ' '.join('%s %.2f' % (p, np.mean(per[p])) for p in PREDICTORS), flush=True)
    with open(CSV, 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader(); w.writerows(rows)


def write_json(wh):
    rows = list(csv.DictReader(open(CSV)))
    doc = json.load(open(JSON_OUT))
    eng = wh.COMMITS[-1][0]
    pts = [{'commit': r['system'], 'voice': r['voice'], 'predictor': r['predictor'], 'mos': float(r['mos']),
            'se': float(r['se'])} for r in rows if r['kind'] == 'gecko']
    refs = [{'engine': r['system'], 'name': r['name'], 'kind': r['kind'], 'voice': r['voice'], 'predictor': r['predictor'],
             'mos': float(r['mos']), 'se': float(r['se']), 'n': int(r['n']), 'sentences': r['sentences']}
            for r in rows if r['kind'] not in ('gecko', 'check')]
    doc['naturalness'] = {
        'title': 'predicted naturalness (MOS, 1-5, higher is better)',
        'test': 'same 30 held-out Harvard sentences for the engines; real speech on other sentences; level set to '
                '-26 dBFS active speech level before scoring; mean over clips',
        'engine': eng,
        'predictors': {p: {'name': mos.PREDICTORS[p].output, 'licence': mos.PREDICTORS[p].licence,
                           'repo': mos.PREDICTORS[p].repo} for p in PREDICTORS},
        'tool': 'geckopeach/tools/naturalness.py', 'points': pts, 'references': refs}
    with open(JSON_OUT, 'w') as f:
        json.dump(doc, f, indent=1)
    print(JSON_OUT)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', required=True)
    ap.add_argument('--threads', type=int, default=2)
    ap.add_argument('--json-only', action='store_true')
    a = ap.parse_args()
    wh = wer_history()
    if not a.json_only:
        render_woman_backends(wh, a.work)
        score_all(wh, a.work, a.threads)
    write_json(wh)
