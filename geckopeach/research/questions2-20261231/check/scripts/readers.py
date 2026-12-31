"""C2 of ../../check.md: very short questions (1 to 3 words) of readers that the record did not use for this: loudness, start, end.   python3 readers.py <file of collect.py> ...
Loudness: his numbers for each 10 ms (60 to 4000 Hz), mean of the frames within 25 dB of the loudest, less the middle of the statements of 4 words or more of the same reader. Pitch: semitones over the middle pitch of the reader; low: lowest 30 ms (middle of three frames); end: last 60 ms of voice."""
import pickle, re, sys, numpy as np; from kinds import kind
R = {}
for f in sys.argv[1:]:
    for r in pickle.load(open(f, 'rb')):
        w = [v for v in r['text'].split() if re.search('[A-Za-z]', v)]; a = 0; R.setdefault(r['reader'], []).append(('voice', r['st'][np.isfinite(r['st'].astype(float))].astype(float)))
        if len(w) != len(r['words']): continue
        for i, v in enumerate(w):
            if v.rstrip('"\')')[-1] in '.?!;:' or i == len(w) - 1:
                t0, t1 = r['words'][a][0], r['words'][i][1]; c = lambda x: x[max(0, int((t0 - r['t0']) / .01)):int((t1 - r['t0']) / .01) + 1].astype(float); d, s, u = c(r['db']), c(r['st']), w[a:i + 1]; a = i + 1
                if len(d) < 8: continue
                e = [re.sub(r'[^,.?!;:]', '', x)[-1:] for x in u]; b = [re.sub(r"[^A-Za-z']", '', x) for x in u]; k = kind(b, e) if e[-1] == '?' else '.' if e[-1] == '.' else '!'; R[r['reader']].append((k, len(u), 10 * np.log10(np.mean(10 ** (d[d > d.max() - 25] / 10))), s[np.isfinite(s)], ' '.join(u)))
O = []
for r, L in R.items():
    m = np.median(np.concatenate([v[1] for v in L if v[0] == 'voice'])); L = [v for v in L if v[0] != 'voice']; b = np.median([v[2] for v in L if v[1] >= 4 and v[0] == '.'])
    for k, n, l, s, t in L:
        if k in ('.', 'wh', '!', 'tag', 'choice') or n > 3 or len(s) < 6: continue
        s = s - m; z = np.convolve(s, np.ones(3) / 3, 'valid'); O.append((l - b, np.median(s[:5]), z.min(), np.median(s[-6:]), np.median(s[-6:]) - z.min(), r, n, 'M' if m < 12 * np.log2(1.55) else 'F', t))
P = lambda v: np.round(np.percentile(v, [10, 25, 50, 75, 90]), 1)
for name, S in (('all', O), ('women', [o for o in O if o[7] == 'F']), ('men', [o for o in O if o[7] == 'M']), ('that go up', [o for o in O if o[4] >= 2 and o[3] > o[1]])):
    if len(S) < 4: continue
    print(f'{name}: {len(S)} questions, {len({o[5] for o in S})} readers | loudness {P([o[0] for o in S])} | start {P([o[1] for o in S])} | low {P([o[2] for o in S])} | end {P([o[3] for o in S])}')
print('goes up by 2 or more over the start:', sum(o[3] - o[1] >= 2 for o in O), 'of', len(O)); print([o[8] for o in O])
