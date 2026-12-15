"""Score Geckopeach intelligibility WAVs (tools/intelligibility.mjs) with
PocketSphinx, the recogniser restricted to the words of each list (JSGF).
Usage: python3 -I geckopeach/tools/asr-score.py <outdir>
Prints accuracy per engine and list, and the confusions."""
import json, sys, wave, collections
import numpy as np
from scipy.signal import resample_poly
from pocketsphinx import Decoder

out = sys.argv[1]
man = json.load(open(out + '/manifest.json'))
lists = collections.defaultdict(set)
for m in man:
    lists[m['list']].add(m['word'])

dec = Decoder(samprate=16000, lm=None, logfn='/dev/null')
# h-V-d words missing from the PocketSphinx dictionary.
for w, ph in [('hayed', 'HH EY D'), ('hod', 'HH AA D'), ('hawed', 'HH AO D'), ('hoed', 'HH OW D')]:
    if dec.lookup_word(w) is None:
        dec.add_word(w, ph, True)
for name, words in lists.items():
    dec.add_jsgf_string(name, '#JSGF V1.0; grammar %s; public <w> = %s;' % (name, ' | '.join(sorted(words))))

def load16k(path):
    with wave.open(path) as w:
        fs = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64)
    from math import gcd
    g = gcd(16000, fs)
    y = resample_poly(x, 16000 // g, fs // g)
    pad = np.zeros(4000)
    y = np.concatenate([pad, y, pad])
    return np.clip(y, -32767, 32767).astype(np.int16).tobytes()

score = collections.defaultdict(lambda: [0, 0])
conf = collections.defaultdict(list)
for m in man:
    dec.activate_search(m['list'])
    dec.start_utt(); dec.process_raw(load16k(m['file']), full_utt=True); dec.end_utt()
    hyp = dec.hyp().hypstr.strip() if dec.hyp() else ''
    ok = hyp == m['word']
    s = score[(m['engine'], m['list'])]; s[0] += ok; s[1] += 1
    if not ok: conf[(m['engine'], m['list'])].append('%s>%s' % (m['word'], hyp or '?'))

engines = sorted({e for e, _ in score})
print('engine'.ljust(12) + ''.join(l.rjust(10) for l in lists) + '     all')
for e in engines:
    row = [score[(e, l)] for l in lists]
    tot = [sum(r[0] for r in row), sum(r[1] for r in row)]
    print(e.ljust(12) + ''.join(('%d/%d' % tuple(r)).rjust(10) for r in row) + ('%5.0f%%' % (100 * tot[0] / tot[1])).rjust(8))
for k, v in sorted(conf.items()):
    print(k[0], k[1], ' '.join(v))
