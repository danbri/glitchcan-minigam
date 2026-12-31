"""Wrong words of hear.py, form minus base, by noise and by recogniser.   python3 count.py <heard.json> <texts.json> <base> <form,form>     Error: standard error over the texts, paired. A text has at most as many wrong words as words."""
import json, sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../clear-words-20261231/scripts'); from words import load, wrong
f, t, B, F = sys.argv[1:]; J, T = load(f, t); R = {n: wrong(J, T, n) for n in [B, *F.split(',')]}; ids, C, _, w = R[B]; N = [k for k, c in enumerate(C) if 'clear' not in c]; Q = [('at 0 dB', N, (0, 1))] + [(g, [k for k in N if C[k].startswith(g)], (0, 1)) for g in sorted({C[k].split('_')[0] for k in N})] + [('Whisper', N, (0,)), ('Parakeet', N, (1,)), ('clear', [k for k, c in enumerate(C) if 'clear' in c], (0, 1))]
P = lambda n, k, r: R[n][2][:, k][:, :, list(r)].mean((1, 2)); print(len(ids), 'texts,', w.sum(), 'words,', len(N) * 2 * w.sum(), 'words in noise for each form\n| form | ' + ' | '.join(q[0] for q in Q) + ' |\n|---|' + '---|' * len(Q))
for n in R: print(f'| {n} | ' + ' | '.join('%.1f %%' % (100 * P(n, k, r).sum() / w.sum()) for _, k, r in Q) + ' |')
for n in R:
    if n != B: print(f'| {n} - {B} | ' + ' | '.join('%+.1f (%.1f)' % (100 * d.sum() / w.sum(), 100 * d.std(ddof=1) / len(d) ** .5 / w.mean()) for d in (P(n, k, r) - P(B, k, r) for _, k, r in Q)) + ' |')
