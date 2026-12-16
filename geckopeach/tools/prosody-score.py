"""Score the prosody-transfer conditions (tools/prosody-transfer.mjs render) with the harness judges and UTMOS22.

    nice -n 10 python3 -I geckopeach/tools/prosody-score.py score <workdir> --judges parakeet,whisper-small [--conds A,D] [--threads 2]
    python3 -I geckopeach/tools/prosody-score.py table <workdir> [--base A] [--json out.json]

<workdir> holds one directory per condition (A, D, F, E, DF, DFE, kokoro), each with manifest.json and WAVs.
`score` adds per-clip WERs (augments clean and tel; augment seed = sentence index) and UTMOS22 (clean) to
<workdir>/scores.json (resumable; run several processes with different --judges: each writes its own
scores-<judges>.json, and `table` reads them all). `table` prints, per condition and voice, the judge-mean WER clean
and tel, each judge, UTMOS22, and the paired difference to --base with a bootstrap SE over sentences (2000 draws); --cells adds each judge x
condition difference (the four-judge rule: reject a change that makes one cell worse by more than 2 SE).
Method and results: the geckopeach skill, "Prosody from a teacher"; docs/geckopeach-text-to-control-20261215.md, s. 9.
"""
import argparse
import glob
import json
import os
import sys

import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, ROOT)
from harness import audio, augment, judges, mos, text  # noqa: E402

JUDGES = ['parakeet-tdt', 'whisper-small', 'moonshine-base', 'hubert-large']
AUGS = ['clean', 'tel']


def items(work):
    for cond in sorted(os.listdir(work)):
        m = os.path.join(work, cond, 'manifest.json')
        if os.path.isfile(m):
            for it in json.load(open(m)):
                yield cond, it


def score(a):
    names = [judges.resolve(j) if j != 'utmos22' else j for j in a.judges.split(',')]
    path = os.path.join(a.work, 'scores-%s%s.json' % ('+'.join(names), '-' + a.conds.replace(',', '+') if a.conds else ''))
    S = json.load(open(path)) if os.path.exists(path) else {}
    todo = [(c, it) for c, it in items(a.work) if not a.conds or c in a.conds.split(',')]
    for name in names:
        model = mos.get('utmos22', threads=a.threads) if name == 'utmos22' else judges.get(name, threads=a.threads)
        n = 0
        for cond, it in todo:
            x = audio.load16k(os.path.join(a.work, cond, it['wav']))
            idx = int(it['id'][1:])
            for aug in (['clean'] if name == 'utmos22' else AUGS):
                key = '|'.join([cond, it['voice'], it['id'], name, aug])
                if key in S:
                    continue
                y = augment.apply(aug, x, rng=idx)
                if name == 'utmos22':
                    S[key] = {'mos': float(model.score(y))}
                else:
                    hyp = model.transcribe(y)
                    S[key] = {'wer': min(2.0, text.wer(it['text'], hyp)), 'hyp': hyp}
                n += 1
                if n % 20 == 0:
                    json.dump(S, open(path, 'w'))
                    print(name, n, flush=True)
        json.dump(S, open(path, 'w'))


def table(a):
    S = {}
    for p in glob.glob(os.path.join(a.work, 'scores-*.json')):
        S.update(json.load(open(p)))
    conds = sorted({k.split('|')[0] for k in S})
    voices = ['man', 'woman']
    ids = sorted({k.split('|')[2] for k in S})
    rng = np.random.default_rng(1)
    draws = rng.integers(0, len(ids), size=(2000, len(ids)))

    def vec(cond, voice, name, aug, field):
        v = [S.get('|'.join([cond, voice, i, name, aug]), {}).get(field) for i in ids]
        return None if any(x is None for x in v) else np.array(v, float)

    def jmean(cond, voice, aug):
        vs = [vec(cond, voice, j, aug, 'wer') for j in JUDGES]
        return None if any(v is None for v in vs) else np.mean(vs, axis=0)

    def diff(x, b):
        d = x - b
        return d.mean(), d[draws].mean(axis=1).std()

    out = []
    hdr = 'cond  voice  | WER clean (d +- SE)      | WER tel (d +- SE)        | UTMOS22 (d +- SE)     | ' + ' '.join(j.split('-')[0][:6] + ' c/t' for j in JUDGES)
    print(hdr)
    for voice in voices:
        for cond in conds:
            row = {'cond': cond, 'voice': voice}
            cells = []
            for aug in AUGS:
                x = jmean(cond, voice, aug)
                b = jmean(a.base, voice, aug)
                if x is None:
                    cells.append('%-24s' % '-')
                    continue
                d, se = diff(x, b) if b is not None else (0, 0)
                row['wer_' + aug] = round(100 * x.mean(), 1)
                row['d_' + aug] = round(100 * d, 1)
                row['se_' + aug] = round(100 * se, 1)
                cells.append('%5.1f%% (%+5.1f +- %4.1f)    ' % (100 * x.mean(), 100 * d, 100 * se))
            m = vec(cond, voice, 'utmos22', 'clean', 'mos')
            mb = vec(a.base, voice, 'utmos22', 'clean', 'mos')
            if m is not None:
                d, se = diff(m, mb) if mb is not None else (0, 0)
                row.update(mos=round(m.mean(), 2), d_mos=round(d, 2), se_mos=round(se, 2))
                cells.append('%4.2f (%+5.2f +- %4.2f)  ' % (m.mean(), d, se))
            else:
                cells.append('%-22s' % '-')
            per = []
            for j in JUDGES:
                c = vec(cond, voice, j, 'clean', 'wer')
                t = vec(cond, voice, j, 'tel', 'wer')
                per.append('%3.0f/%3.0f' % (100 * c.mean(), 100 * t.mean()) if c is not None and t is not None else '   -   ')
                if c is not None and t is not None:
                    row[j] = [round(100 * c.mean(), 1), round(100 * t.mean(), 1)]
            print('%-5s %-6s | %s| %s' % (cond, voice, '| '.join(cells), '  '.join(per)))
            if a.cells and cond != a.base:
                # Four-judge rule: every judge x condition, paired difference to --base and its bootstrap SE.
                cl = []
                for j in JUDGES:
                    for aug in AUGS:
                        x, b = vec(cond, voice, j, aug, 'wer'), vec(a.base, voice, j, aug, 'wer')
                        if x is None or b is None:
                            continue
                        d, se = diff(x, b)
                        row.setdefault('cells', {})[j + '|' + aug] = [round(100 * d, 1), round(100 * se, 1)]
                        cl.append('%s/%s %+.1f+-%.1f%s' % (j.split('-')[0][:5], aug, 100 * d, 100 * se, ' WORSE>2SE' if d > 2 * se and d > 0 else ''))
                print('      cells: ' + '  '.join(cl))
            out.append(row)
    if a.json:
        json.dump(out, open(a.json, 'w'), indent=1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['score', 'table'])
    ap.add_argument('work')
    ap.add_argument('--judges', default=','.join(JUDGES + ['utmos22']))
    ap.add_argument('--threads', type=int, default=2)
    ap.add_argument('--conds', help='only these condition directories (comma list)')
    ap.add_argument('--base', default='A')
    ap.add_argument('--json')
    ap.add_argument('--cells', action='store_true', help='print each judge x condition difference to --base (four-judge rule)')
    a = ap.parse_args()
    score(a) if a.cmd == 'score' else table(a)


if __name__ == '__main__':
    main()
