"""Several rules on one set of sentences: measures of regular.py, loudness in 5 bands against the voice without a rule, level against Kokoro.
  python3 tries.py <out.json> <dev|listen|own> <rec|rule> name:key=value,key=value ...      ('base:' = no rule)"""
import json, os, sys
from say import *
import regular as RG, scipy.signal as ss
from weak import weak
from multiprocessing import get_context
B5 = [(70, 350), (350, 1000), (1000, 2500), (2500, 4500), (4500, 7500)]; S5 = [ss.butter(3, b, 'band', fs=16000, output='sos') for b in B5]
def loud(Y): return np.array([10 * np.log10(np.mean([np.mean(ss.sosfilt(s, y) ** 2) for y in Y]) + 1e-12) for s in S5])
if __name__ == '__main__':
    f, s, inst = sys.argv[1:4]; O = json.load(open(f)) if os.path.exists(f) else {}; V = Voice(); mp = get_context('spawn').Pool(3); N = []; b0 = loud(list(voice(V, s, inst).values()))
    ref = loud([d['x'].astype(float) for d in data(s, 'rec')[0].values()]) if 'own' not in s else None
    for a in sys.argv[4:]:
        n, k = a.split(':', 1); kw = {x.split('=')[0]: float(x.split('=')[1]) for x in k.split(',') if x}; Y = voice(V, s, inst, kw or None); o = RG.measure(list(Y.values()), mp); o['bands'] = (loud(list(Y.values())) - b0).round(2).tolist(); O[n] = o; N.append(n); o['rule'] = kw; o['weak'] = {'%d' % b[0]: [round(float(x), 2) for x in v] for b, v in weak([y for y in Y.values()], mp).items()}
        if 'own' not in s: j = judge(s, Y); o['level'], o['colour'] = [round(float(v), 3) for v in j.mean(0)[:2]]
        if '--wav' in os.environ.get('TRIES', ''): write(s, n, Y)
        json.dump(O, open(f, 'w'), indent=1)
    RG.table({n: O[n] for n in N}, [k for k in RG.KEYS if not k.startswith('beatat')] + (['level', 'colour'] if 'own' not in s else [])); [print('%-10s' % n, 'loudness', O[n]['bands']) for n in N]
    KW = 'n low mid high beatm beath per amp up two'.split(); [print('%-8s' % q + ' '.join('%-10s' % n[:9] + ''.join('%6.1f' % v[KW.index(q)] for v in O[n]['weak'].values()) for n in N)) for q in ('low', 'mid', 'high', 'beath', 'per', 'amp', 'up')]
    if ref is not None: d = ref - b0; print('Kokoro against base, loudness', (d - d[1]).round(1))
