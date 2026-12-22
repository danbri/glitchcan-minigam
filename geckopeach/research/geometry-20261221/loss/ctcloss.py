#!/usr/bin/env python3
"""[Copy from branch wip/geckopeach-loss, 25b45651.] CTC loss of the CORRECT text: a smooth score of intelligibility, in place of the word error rate of one decoded text.

    python3 -I geckopeach/tools/ctcloss.py selftest                      # forward pass against brute force, no model
    python3 geckopeach/tools/ctcloss.py score --judges w2v2-base,hubert-large --conds clean,tel \
        --text "The birch canoe slid on the smooth planks." a.wav         # one clip -> nats per character
    python3 geckopeach/tools/ctcloss.py score --manifest m.json --out o.json   # m.json: [{"file": ..., "text": ...}, ...]

Library: L = Loss('w2v2-base', threads=1); L.loss(audio16k, text, 'clean') -> dict(loss, nll, chars, hyp).
loss = -log P(text | audio) / characters, summed over all CTC alignments (Graves et al. 2006), from the character
logits of the two CTC judges of harness/judges.py (hubert-large, w2v2-base; the same input preparation). The text is
upper case with "|" between words, the apostrophe kept, numbers in words; both endings (with and without a last "|")
count. hyp is the judge's greedy text, so one model pass gives the loss and the WER of that judge.
Why, validation against WER and the knob map: docs/geckopeach-loss-20261221.md; the geckopeach skill, "CTC loss"."""
import argparse, itertools, json, os, re, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..'))
from harness import augment, judges  # noqa: E402
from harness.text import num2words  # noqa: E402


def log_softmax(z):
    z = np.asarray(z, np.float64)
    z = z - z.max(-1, keepdims=True)
    return z - np.log(np.exp(z).sum(-1, keepdims=True))


def ctc_nll(logp, labels, blank=0):
    """-log P(labels | logp), logp: (T, V) log probabilities, labels: token ids without blanks. inf if impossible.
    Forward variables in the log domain over the extended sequence blank, l1, blank, l2, ..., blank."""
    T = len(logp)
    ext = np.full(2 * len(labels) + 1, blank)
    ext[1::2] = labels
    n = len(ext)
    e = logp[:, ext]
    # a step of 2 states is allowed onto a label that differs from the label before it
    skip = np.zeros(n, bool)
    skip[3::2] = ext[3::2] != ext[1:-2:2]
    a = np.full(n, -np.inf)
    a[0] = e[0, 0]
    if n > 1: a[1] = e[0, 1]
    b1 = np.full(n, -np.inf); b2 = np.full(n, -np.inf)
    for t in range(1, T):
        b1[1:] = a[:-1]
        b2[2:] = np.where(skip[2:], a[:-2], -np.inf)
        a = np.logaddexp(np.logaddexp(a, b1), b2) + e[t]
    return -float(np.logaddexp(a[-1], a[-2]) if n > 1 else a[-1])


def brute_nll(logp, labels, blank=0):
    """The same by enumeration of every path (tiny cases only)."""
    T, V = logp.shape
    tot = -np.inf
    for path in itertools.product(range(V), repeat=T):
        out = [k for k, _ in itertools.groupby(path) if k != blank]
        if out == list(labels): tot = np.logaddexp(tot, sum(logp[t, k] for t, k in enumerate(path)))
    return -float(tot)


def ctc_text(s):
    """Upper case A-Z and ', one '|' between words, digits in words, every other mark to a space."""
    s = s.replace('\u2019', "'").lower()
    s = re.sub(r'(\d),(\d)', r'\1\2', s)
    s = re.sub(r'\d+', lambda m: ' ' + num2words(int(m.group())) + ' ', s)
    s = re.sub(r"[^a-z' ]+", ' ', s)
    return '|'.join(w for w in (w.strip("'") for w in s.split()) if w).upper()


class Loss:
    def __init__(self, judge='w2v2-base', threads=1):
        self.j = judges.get(judge, threads=threads)
        self.stoi = {s: i for i, s in self.j.itos.items()}

    def logits(self, audio):
        x = self.j.prepare(audio)
        x = (x - x.mean()) / np.sqrt(x.var() + 1e-7)
        feed = {'input_values': x[None, :].astype(np.float32)}
        if 'attention_mask' in self.j.inputs: feed['attention_mask'] = np.ones((1, len(x)), np.int64)
        return self.j.sess.run(None, feed)[0][0]

    def greedy(self, logits):
        ids = logits.argmax(-1)
        out = [self.j.itos.get(int(i), '') for i, _ in itertools.groupby(ids) if i != self.j.blank]
        return ' '.join(''.join(t for t in out if not t.startswith('<')).replace('|', ' ').split())

    def loss(self, audio, text, cond='clean', rng=0):
        z = self.logits(audio if cond == 'clean' else augment.apply(cond, audio, rng=rng))
        t = ctc_text(text)
        ids = [self.stoi[c] for c in t]
        lp = log_softmax(z)
        nll = -np.logaddexp(-ctc_nll(lp, ids, self.j.blank), -ctc_nll(lp, ids + [self.stoi['|']], self.j.blank))
        return {'loss': float(nll / len(ids)), 'nll': float(nll), 'chars': len(ids), 'hyp': self.greedy(z)}


def selftest():
    rng = np.random.default_rng(0)
    worst = 0
    n = 0
    for T, V, lab in [(1, 3, [1]), (2, 3, [1, 1]), (3, 3, [1, 1]), (4, 3, [1, 2]), (5, 3, [1, 1, 2]), (6, 3, [2, 2, 1]), (6, 4, [1, 2, 3]),
                      (7, 3, [1, 2, 1, 1]), (4, 4, []), (6, 4, [3])]:
        for _ in range(5):
            lp = log_softmax(rng.standard_normal((T, V)) * 3)
            a, b = ctc_nll(lp, lab), brute_nll(lp, lab)
            n += 1
            if np.isinf(b): assert np.isinf(a), (T, lab)
            else: worst = max(worst, abs(a - b))
    # total probability: the sum over all label sequences is 1
    lp = log_softmax(rng.standard_normal((4, 3)))
    tot = sum(np.exp(-ctc_nll(lp, list(l))) for k in range(5) for l in itertools.product([1, 2], repeat=k))
    assert ctc_text("It's 12 o\u2019clock, Mr. Fox-Hunt!") == "IT'S|TWELVE|O'CLOCK|MR|FOX|HUNT"
    assert worst < 1e-9 and abs(tot - 1) < 1e-9, (worst, tot)
    print('ctc_nll = brute force on %d cases, worst difference %.1e; sum over all texts %.12f' % (n, worst, tot))


def read16k(p):
    import soundfile as sf
    from math import gcd
    from scipy.signal import resample_poly
    x, fs = sf.read(p, dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if fs != 16000:
        g = gcd(fs, 16000); x = resample_poly(x, 16000 // g, fs // g).astype(np.float32)
    return x


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('cmd', choices=['selftest', 'score'])
    ap.add_argument('files', nargs='*')
    ap.add_argument('--text'); ap.add_argument('--manifest'); ap.add_argument('--out')
    ap.add_argument('--judges', default='w2v2-base,hubert-large'); ap.add_argument('--conds', default='clean,tel')
    ap.add_argument('--threads', type=int, default=1)
    a = ap.parse_args()
    if a.cmd == 'selftest': selftest(); sys.exit(0)
    items = json.load(open(a.manifest)) if a.manifest else [{'file': f, 'text': a.text} for f in a.files]
    res = []
    for jn in a.judges.split(','):
        L = Loss(jn, a.threads)
        for c in a.conds.split(','):
            for i, it in enumerate(items):
                res.append({'judge': jn, 'cond': c, 'file': it['file'], **L.loss(read16k(it['file']), it['text'], c, i)})
                if not a.out: print('%-12s %-5s %.4f  %s  %s' % (jn, c, res[-1]['loss'], os.path.basename(it['file']), res[-1]['hyp']))
            print('%-12s %-5s mean %.4f nats per character (%d clips)' % (jn, c, np.mean([r['loss'] for r in res if r['judge'] == jn and r['cond'] == c]), len(items)))
    if a.out: json.dump(res, open(a.out, 'w'), indent=0)
