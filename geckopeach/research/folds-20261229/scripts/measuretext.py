"""The measures of measure.py for renders from text (no recording of the same text): against the recordings of bdl.   python3 measuretext.py <folder with one folder for each form> <out.json> <form> ..."""
from measure import *
root, out, *names = sys.argv[1:]; O = {}; D = data(); ids = [f'{c}{n}' for c, m in (('t', 9), ('k', 7), ('f', 25)) for n in range(1, m)]
def tab(items):
    R, C = [], []
    for x, d, L in items:
        P = good(d); r = one(x, d['gci'], P, L)
        if len(r) < 20: continue
        m = np.mean([v['y'] / np.linalg.norm(v['y']) for v in r.values()], 0); T = np.median([v['T'] for v in r.values()]); L += (np.argmin(m) / 128 - .35) * T * FS; R.append(one(x, d['gci'], P, L)); cells.B = [sosfiltfilt(s, x) for s in SOS]; c = cells(x, d['gci'], P, L); C.append(c) if len(c) else None
    t = table(R); t['cells regular dB'], t['cells irregular dB'] = celltab(C).tolist(); return t
O['person'] = tab((sosfiltfilt(HP, D[i]['x'].astype(float)), D[i], 0) for i in list(D)[:60])
for n in names:
    def it():
        for i in ids:
            q = json.load(open(f'{root}/{n}/{i}.json')); yield wav(f'{root}/{n}/{i}.wav'), dict(gci=np.array(q['gci']), vo=(np.array(q['logA']) > -4).astype(float), al=[[p, [a, b]] for p, a, b in q['phones']]), LAG
    O[n] = tab(it())
json.dump(O, open(out, 'w'), indent=1); K = [k for k in O['person'] if not isinstance(O['person'][k], dict) and not k.startswith('cells')]; print('%-26s' % '' + ''.join('%9s' % n[:8] for n in O))
for k in K: print('%-26s' % k + ''.join('%9.2f' % O[n].get(k, np.nan) for n in O))
for n in O: print(n, json.dumps(O[n]['vowels']))
for w in ('cells regular dB', 'cells irregular dB'):
    for b, (lo, hi) in enumerate(BA):
        if b < 2: continue
        print(w, lo, hi); [print('   %-9s' % n[:9], ' '.join('%6.1f' % v for v in O[n][w][b])) for n in O]
