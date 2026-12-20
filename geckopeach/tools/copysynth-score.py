"""Judge the copy-synthesis renders (tools/copysynth.mjs, ceiling.mjs) with the harness judges and UTMOS22.
  python3 -I geckopeach/tools/copysynth-score.py score <dir> <cond>[,<cond>...] [--judges a,b] [--augments clean,phone]
  python3 -I geckopeach/tools/copysynth-score.py table <dir> <cond>[,<cond>...] [--base A] [--out table.md]
<dir>: from tools/ceiling-ref.py. Condition 'rec' is the recordings; any other condition reads <dir>/<cond>/<id>.wav.
score: writes <dir>/hyp-<cond>.json (per judge x augment: one hypothesis per sentence; 'utmos22': one score per
sentence, clean). Existing cells are kept, so a later call only adds what is missing.
table: corpus WER per judge x augment, four-judge mean, UTMOS22, and paired-bootstrap SE of the difference to --base
(resampling sentences). Method: docs/geckopeach-copysynth-20261220.md; skill "Copy synthesis"."""
import argparse, json, os, sys
import numpy as np

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
from geckopeach.harness import judges, augment, mos, text  # noqa: E402
from geckopeach.harness.audio import load16k  # noqa: E402

JUDGES = 'parakeet-tdt,whisper-small.en,moonshine-base,hubert-large'


def wav(d, cond, r):
    return os.path.join(d, r['wav']) if cond == 'rec' else os.path.join(d, cond, r['id'] + '.wav')


def score(a):
    refs = json.load(open(os.path.join(a.dir, 'ref.json')))
    for cond in a.conds.split(','):
        f = os.path.join(a.dir, f'hyp-{cond}.json')
        H = json.load(open(f)) if os.path.exists(f) else {}
        audio = [load16k(wav(a.dir, cond, r)) for r in refs]
        ids = [r['id'] for r in refs]
        for jn in a.judges.split(','):
            J = None
            for aug in a.augments.split(','):
                key = f'{jn}|{aug}'
                if key in H and H[key]['ids'] == ids:
                    continue
                J = J or judges.get(jn, threads=a.threads)
                hyps = [J.transcribe(augment.apply(aug, x, rng=i)) for i, x in enumerate(audio)]
                H[key] = {'ids': ids, 'hyp': hyps}
                json.dump(H, open(f, 'w'), indent=0)
                w = text.corpus_wer([r['text'] for r in refs], hyps)
                print(cond, key, f'{100 * w:.1f}', flush=True)
        if 'utmos22' not in H or H['utmos22']['ids'] != ids:
            P = mos.get('utmos22', threads=a.threads)
            H['utmos22'] = {'ids': ids, 'score': [float(P.score(x)) for x in audio]}
            json.dump(H, open(f, 'w'), indent=0)
            print(cond, 'utmos22', f"{np.mean(H['utmos22']['score']):.3f}", flush=True)


def errs(refs, hyps):
    e, n = [], []
    for r, h in zip(refs, hyps):
        rw = text.normalise(r)
        e.append(text.edits(rw, text.normalise(h)))
        n.append(len(rw))
    return np.array(e, float), np.array(n, float)


def table(a):
    refs = json.load(open(os.path.join(a.dir, 'ref.json')))
    T = [r['text'] for r in refs]
    conds = a.conds.split(',')
    H = {c: json.load(open(os.path.join(a.dir, f'hyp-{c}.json'))) for c in conds}
    cells = [f'{j}|{g}' for j in a.judges.split(',') for g in a.augments.split(',')]
    rng = np.random.default_rng(0)
    B = rng.integers(0, len(refs), (2000, len(refs)))
    per = {}  # cond -> cell -> (e, n)
    for c in conds:
        per[c] = {k: errs(T, H[c][k]['hyp']) for k in cells if k in H[c]}
    lines = []
    head = '| condition | ' + ' | '.join(k.replace('|', ' ') for k in cells) + ' | four-judge mean | UTMOS22 |'
    lines += [head, '|' + '---|' * (len(cells) + 3)]
    summary = {}
    for c in conds:
        row, mean_e = [], []
        for k in cells:
            if k not in per[c]:
                row.append('-'); continue
            e, n = per[c][k]
            w = 100 * e.sum() / n.sum()
            cellt = f'{w:.1f}'
            if a.base and a.base != c and k in per[a.base]:
                eb, _ = per[a.base][k]
                d = 100 * ((e - eb)[B].sum(1) / n[B].sum(1))
                cellt += f' ({w - 100 * eb.sum() / n.sum():+.1f} ± {d.std(ddof=1):.1f})'
            row.append(cellt)
            mean_e.append(e / n.sum() * 100)
        m = float(np.sum(np.mean(mean_e, 0))) if mean_e else float('nan')
        u = H[c].get('utmos22', {}).get('score')
        um = f'{np.mean(u):.2f}' if u else '-'
        summary[c] = {'mean': m, 'utmos22': float(np.mean(u)) if u else None,
                      'cells': {k: 100 * per[c][k][0].sum() / per[c][k][1].sum() for k in per[c]}}
        lines.append(f'| {c} | ' + ' | '.join(row) + f' | {m:.1f} | {um} |')
    out = '\n'.join(lines)
    print(out)
    if a.out:
        open(a.out, 'w').write(out + '\n')
        json.dump(summary, open(a.out.rsplit('.', 1)[0] + '.json', 'w'), indent=1)


CLASS = {'vowel': 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX', 'liquid': 'L R', 'glide': 'W Y', 'nasal': 'M N NG',
         'vstop': 'B D G', 'ustop': 'P T K', 'vfric': 'V DH Z ZH', 'ufric': 'F TH S SH HH', 'affr': 'CH JH'}
CLASS_OF = {p: k for k, v in CLASS.items() for p in v.split()}


def hit_words(ref, hyp):
    """Per reference word: 1 if the edit alignment keeps it unchanged, else 0."""
    r, h = text.normalise(ref), text.normalise(hyp)
    n, m = len(r), len(h)
    C = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): C[i][0] = i
    for j in range(m + 1): C[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            C[i][j] = min(C[i - 1][j] + 1, C[i][j - 1] + 1, C[i - 1][j - 1] + (r[i - 1] != h[j - 1]))
    hit = [0] * n
    i, j = n, m
    while i > 0 and j > 0:
        if C[i][j] == C[i - 1][j - 1] + (r[i - 1] != h[j - 1]):
            hit[i - 1] = int(r[i - 1] == h[j - 1]); i -= 1; j -= 1
        elif C[i][j] == C[i - 1][j] + 1: i -= 1
        else: j -= 1
    return r, hit


def words(a):
    """Word misses per phone class: for each class, the share of reference words that contain it and that the
    judges (all judge x augment cells) did not get right. A word counts once per class it contains."""
    refs = json.load(open(os.path.join(a.dir, 'ref.json')))
    conds = a.conds.split(',')
    cells = [f'{j}|{g}' for j in a.judges.split(',') for g in a.augments.split(',')]
    res = {}
    for c in conds:
        H = json.load(open(os.path.join(a.dir, f'hyp-{c}.json')))
        acc = {}
        missed = {}
        for si, rf in enumerate(refs):
            # Words with their phones, from the alignment (one entry per word, in order).
            # A new word starts where the word label changes (two equal neighbours, e.g. 'and and', merge: rare).
            pw = []
            for k, ph in enumerate(rf['phones']):
                if k == 0 or ph['word'] != rf['phones'][k - 1]['word']:
                    pw.append([ph['word'], []])
                pw[-1][1].append(ph['p'])
            for cell in cells:
                rw, hit = hit_words(rf['text'], H[cell]['hyp'][si])
                if len(rw) != len(pw):
                    continue
                for (w, phs), h in zip(pw, hit):
                    for cl in set(CLASS_OF.get(p, 'other') for p in phs) | {'all'}:
                        x = acc.setdefault(cl, [0, 0]); x[0] += 1 - h; x[1] += 1
                    if not h: missed[w.lower()] = missed.get(w.lower(), 0) + 1
        res[c] = {'miss': {k: round(100 * v[0] / v[1], 1) for k, v in acc.items()}, 'n': {k: v[1] for k, v in acc.items()},
                  'top_missed': sorted(missed.items(), key=lambda x: -x[1])[:25]}
        print(c, ' '.join(f'{k} {v}' for k, v in sorted(res[c]['miss'].items())))
    if a.out:
        json.dump(res, open(a.out, 'w'), indent=1)


ap = argparse.ArgumentParser()
ap.add_argument('cmd')
ap.add_argument('dir')
ap.add_argument('conds')
ap.add_argument('--judges', default=JUDGES)
ap.add_argument('--augments', default='clean,phone')
ap.add_argument('--threads', type=int, default=1)
ap.add_argument('--base', default=None)
ap.add_argument('--out', default=None)
a = ap.parse_args()
{'score': score, 'table': table, 'words': words}[a.cmd](a)
