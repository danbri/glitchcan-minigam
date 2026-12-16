"""PocketSphinx phone times of engine renders, with the SAME aligner and phones as the CMU ARCTIC references.
  python3 -I align.py <engine.json> <wavdir> <out.json>
<engine.json>: dur-plan.mjs output (annotation per phone); <wavdir>: its --wav renders (48 kHz, resampled here to 16 kHz).
Writes the engine.json format with t0/t1 from the aligner, so dclass.py compares like with like (the aligner's own
bias at vowel / liquid / nasal boundaries is on both sides). Alignment code: research/coda-d-20261216/cref.py.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from pocketsphinx import Decoder

ann = json.load(open(sys.argv[1]))
wd, outf = sys.argv[2], sys.argv[3]
dec = Decoder(samprate=16000, lm=None, logfn='/dev/null')
dec.add_word('pz', 'SIL', True)
out = []
for r in ann:
    rid = r['id']
    x, fs = sf.read(os.path.join(wd, rid + '.wav'), dtype='float64')
    if fs != 16000:
        x = resample_poly(x, 16000, fs)
    ph = r['phones']
    # words in order
    words = []
    for k, s in enumerate(ph):
        key = (s['phrase'], s['wi'])
        if not words or words[-1][0] != key:
            words.append([key, []])
        words[-1][1].append(k)
    toks = []
    for n, (key, ks) in enumerate(words):
        tok = f'w{rid.replace("-", "")}n{n}x'
        dec.add_word(tok, ' '.join('AH' if ph[k]['p'] == 'AX' else ph[k]['p'] for k in ks), True)
        toks.append(tok)
    raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    gname = 'g' + rid.replace('-', '')
    dec.add_jsgf_string(gname, f'#JSGF V1.0; grammar {gname}; public <s> = [pz] ' + ' [pz] '.join(toks) + ' [pz];')
    dec.activate_search(gname)
    dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
    seq = [s.word for s in (dec.seg() or []) if s.word == 'pz' or s.word in toks]
    if [w for w in seq if w != 'pz'] != toks:
        seq = toks
    dec.set_align_text(' '.join(seq))
    dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
    try:
        dec.set_alignment()
        dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
        al = dec.get_alignment()
        assert al is not None
    except Exception:
        print('skip', rid); continue
    t = [None] * len(ph)
    n = 0
    bad = False
    for wseg in al:
        if wseg.name.startswith('w') and wseg.name.endswith('x'):
            ks = words[n][1]
            segs = list(wseg)
            if len(segs) != len(ks):
                bad = True; break
            for k, s in zip(ks, segs):
                t[k] = (round(s.start * 0.01, 3), round((s.start + s.duration) * 0.01, 3))
            n += 1
    if bad or n != len(words):
        print('skip', rid); continue
    out.append({**r, 'phones': [{**s, 't0': t[k][0], 't1': t[k][1]} for k, s in enumerate(ph)]})
json.dump(out, open(outf, 'w'))
print(len(out), 'aligned')
