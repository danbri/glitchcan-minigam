"""Kokoro-82M as a prosody teacher for Geckopeach: per-segment durations, F0 and effort for OUR phone sequence.

    python3 -I geckopeach/tools/kokoro-prosody.py <outdir> [--sets heldout,heldout2] [--voices man,woman]

Kokoro (hexgrad/Kokoro-82M, Apache-2.0; ONNX onnx-community/Kokoro-82M-v1.0-ONNX `onnx/model_quantized.onnx`, int8)
speaks our CMUdict phones (from `tools/prosody-transfer.mjs phones`), converted to misaki symbols with a fixed table,
so every Kokoro token belongs to one of our segments. Three intermediate tensors are added as graph outputs:
`/encoder/Round_output_0` (frames per token, 600 samples at 24 kHz = 25 ms), `/encoder/F0_proj/Conv_output_0`
(F0 in Hz at 80 Hz) and `/encoder/N_proj/Conv_output_0` (energy N at 80 Hz; StyleTTS 2 log_norm: natural log of the
norm of the mel power, so dB = 4.34 x N). Voices: am_michael (man), af_bella (woman); style row = token count - 1 (as
kokoro.KPipeline). Stress tokens add to the next vowel, word spaces to the word-final segment, punctuation (and the
space after it) is the pause after the phrase, the pad tokens are lead-in and tail.

Silence in a word-final segment (N < SIL_N for SIL_MIN or more) becomes a pause (phrase end) or a phrase
break (inside a phrase). Effort per vowel: mean N over the vowel in dB re the sentence's top-3 vowels, times one
scale per voice fitted so the mean equals the rule's mean syllable effort (plan(), "Prominence").
Writes <outdir>/prosody.json ([{id, text, voice, phones, dur, pause, breaks, f0: {tt, t, hz}, effort, vowel_db}]),
<outdir>/raw.json (Kokoro's per-token durations, F0, N; a rerun reuses it), Kokoro's own audio
<outdir>/kokoro/<id>-<voice>.wav (24 kHz) and <outdir>/kokoro/manifest.json. Consumer: tools/prosody-transfer.mjs.
Method and results: the geckopeach skill, "Prosody from a teacher"; docs/geckopeach-text-to-control-20261215.md, s. 9.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import onnx
import onnxruntime as ort
from huggingface_hub import hf_hub_download
from scipy.io import wavfile

REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX'
VOICE_FILES = {'man': 'am_michael', 'woman': 'af_bella'}
FRAME = 0.025          # s per duration unit
F0_STEP = 0.0125       # s per F0/N frame
VOICED_HZ = 40.0       # Kokoro's unvoiced F0 frames are near 3-12 Hz
NODES = ['/encoder/Round_output_0', '/encoder/F0_proj/Conv_output_0', '/encoder/N_proj/Conv_output_0']
EFFORT_MIN = -10.0     # dB, VOICE_KNOBS prom* range floor
SIL_N = -1.0           # N under this is silence (speech frames are about 2-8, fricatives dip to -2)
CLOSURE = 0.06         # s of a word-final stop's silent run that is its closure, not a pause
STOPS = {'P', 'T', 'K', 'B', 'D', 'G', 'CH', 'JH'}
SIL_MIN = 0.05         # s: a shorter silence stays in the segment
MIN_SEG = 0.03         # s: shortest segment after a cut

# ARPAbet -> misaki (American). AH and ER depend on stress.
VOWEL = {'AA': 'ɑ', 'AE': 'æ', 'AO': 'ɔ', 'AW': 'W', 'AY': 'I', 'EH': 'ɛ', 'EY': 'A', 'IH': 'ɪ', 'IY': 'i',
         'OW': 'O', 'OY': 'Y', 'UH': 'ʊ', 'UW': 'u', 'AX': 'ə'}
CONS = {'B': 'b', 'CH': 'ʧ', 'D': 'd', 'DH': 'ð', 'F': 'f', 'G': 'ɡ', 'HH': 'h', 'JH': 'ʤ', 'K': 'k', 'L': 'l',
        'M': 'm', 'N': 'n', 'NG': 'ŋ', 'P': 'p', 'R': 'ɹ', 'S': 's', 'SH': 'ʃ', 'T': 't', 'TH': 'θ', 'V': 'v',
        'W': 'w', 'Y': 'j', 'Z': 'z', 'ZH': 'ʒ'}


def misaki(p, stress):
    """Symbols for one of our phones (a list: ER is two)."""
    if p == 'AH':
        return ['ʌ'] if stress else ['ə']
    if p == 'ER':
        return ['ɜ', 'ɹ'] if stress else ['ə', 'ɹ']
    if p in VOWEL:
        return [VOWEL[p]]
    return [CONS[p]]


def tokens_for(phrases, vocab):
    """Token ids and, per token, (kind, segment index). Kinds: pad, seg, stress, space, punct."""
    toks = [(0, 'pad', None)]
    k = 0
    for pi, ph in enumerate(phrases):
        for wi, w in enumerate(ph['words']):
            if wi:
                toks.append((vocab[' '], 'space', k - 1))
            for p, st in w['phones']:
                if p in VOWEL or p in ('AH', 'ER'):
                    if st == 1:
                        toks.append((vocab['ˈ'], 'stress', k))
                    elif st == 2:
                        toks.append((vocab['ˌ'], 'stress', k))
                for sym in misaki(p, st):
                    toks.append((vocab[sym], 'seg', k))
                k += 1
        toks.append((vocab[ph['end'] if ph['end'] in vocab else '.'], 'punct', k - 1))
        if pi < len(phrases) - 1:
            toks.append((vocab[' '], 'punct', k - 1))
    toks.append((0, 'pad', None))
    return toks, k


def session(threads):
    path = hf_hub_download(REPO, 'onnx/model_quantized.onnx')
    m = onnx.load(path)
    have = {o.name for o in m.graph.output}
    for n in NODES:
        if n not in have:
            m.graph.output.append(onnx.helper.make_empty_tensor_value_info(n))
    so = ort.SessionOptions()
    so.intra_op_num_threads = threads
    so.inter_op_num_threads = 1
    return ort.InferenceSession(m.SerializeToString(), so, providers=['CPUExecutionProvider'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('outdir')
    ap.add_argument('--sets', default='heldout,heldout2')
    ap.add_argument('--voices', default='man,woman')
    ap.add_argument('--threads', type=int, default=2)
    a = ap.parse_args()
    here = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, os.path.dirname(os.path.dirname(here)))
    from geckopeach.harness import sentences
    texts = [t for s in a.sets.split(',') for t in sentences.resolve(s)]
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        json.dump(texts, f)
    got = json.loads(subprocess.check_output(['node', os.path.join(here, 'prosody-transfer.mjs'), 'phones', f.name]))
    os.unlink(f.name)
    phr, prom = got['phrases'], got['prom']
    vocab = json.load(open(hf_hub_download(REPO, 'tokenizer.json')))['model']['vocab']
    inv = {v: k for k, v in vocab.items()}
    os.makedirs(os.path.join(a.outdir, 'kokoro'), exist_ok=True)
    rawp = os.path.join(a.outdir, 'raw.json')
    raw = json.load(open(rawp)) if os.path.exists(rawp) else {}
    sess = None
    out, man = [], []
    for voice in a.voices.split(','):
        pack = np.fromfile(hf_hub_download(REPO, f'voices/{VOICE_FILES[voice]}.bin'), dtype=np.float32).reshape(-1, 1, 256)
        for i, (text, phrases) in enumerate(zip(texts, phr)):
            sid = f's{i:02d}'
            toks, nseg = tokens_for(phrases, vocab)
            key = f'{voice}|{text}'
            if key not in raw:
                sess = sess or session(a.threads)
                ids = np.array([[t[0] for t in toks]], dtype=np.int64)
                style = pack[min(len(toks) - 3, len(pack) - 1)]
                wav, dur, F0, N = sess.run(['waveform'] + NODES, {'input_ids': ids, 'style': style, 'speed': np.array([1.0], dtype=np.float32)})
                raw[key] = {'dur': np.asarray(dur).reshape(-1).astype(int).tolist(), 'F0': np.asarray(F0).reshape(-1).round(2).tolist(),
                            'N': np.asarray(N).reshape(-1).round(3).tolist()}
                w = np.asarray(wav).reshape(-1)
                wavfile.write(os.path.join(a.outdir, 'kokoro', f'{sid}-{voice}.wav'), 24000,
                              (np.clip(w / max(1e-9, np.abs(w).max()) * 0.7, -1, 1) * 32767).astype(np.int16))
                json.dump(raw, open(rawp, 'w'))
            r = raw[key]
            man.append({'id': sid, 'voice': voice, 'text': text, 'wav': f'{sid}-{voice}.wav', 'seconds': round(sum(r['dur']) * FRAME, 3)})
            item = derive(toks, nseg, phrases, np.array(r['dur']), np.array(r['F0']), np.array(r['N']))
            item.update(id=sid, text=text, voice=voice, misaki=''.join(inv[t[0]] if t[0] else '$' for t in toks))
            out.append(item)
            print(voice, sid, item['misaki'], 'breaks', item['breaks'], flush=True)
    # Effort: the teacher's vowel levels (dB re the sentence's top 3) scaled per voice so that their mean equals the
    # rule's mean syllable effort over the same vowels (the rule's overall effort is kept; the teacher distributes it).
    for voice in a.voices.split(','):
        its = [it for it in out if it['voice'] == voice]
        t_db = [d for it in its for d in it['vowel_db'] if d is not None]
        r_db = [rule_e(prom, *it['vowel_rule'][k]) for it in its for k, d in enumerate(it['vowel_db']) if d is not None]
        scale = float(np.mean(r_db) / np.mean(t_db)) if np.mean(t_db) < 0 else 1.0
        for it in its:
            it['effort_scale'] = round(scale, 4)
            it['effort'] = [None if d is None else round(max(EFFORT_MIN, min(0.0, d * scale)), 2) for d in it['vowel_db']]
        print(voice, 'effort scale', round(scale, 3), 'teacher mean dB', round(float(np.mean(t_db)), 2), 'rule mean dB', round(float(np.mean(r_db)), 2))
    json.dump(out, open(os.path.join(a.outdir, 'prosody.json'), 'w'))
    json.dump(man, open(os.path.join(a.outdir, 'kokoro', 'manifest.json'), 'w'))


def rule_e(prom, stress, func):
    """The planner's rule effort (dB) of a vowel (plan(), "Prominence")."""
    return prom['func'] if func else 0.0 if stress == 1 else prom['s2'] if stress == 2 else prom['s0']


def derive(toks, nseg, phrases, dur, F0, N):
    """Per-segment teacher prosody from per-token durations and the 80 Hz F0 and N tracks."""
    start = np.concatenate([[0], np.cumsum(dur)]) * FRAME
    ft = (np.arange(len(F0)) + 0.5) * F0_STEP
    # Segment intervals in teacher time: all tokens a segment owns (seg, stress before it, space after it).
    tt = [[None, None] for _ in range(nseg)]
    pause = [None] * nseg
    for j, (_, kind, k) in enumerate(toks):
        if kind in ('seg', 'stress', 'space'):
            t0, t1 = start[j], start[j + 1]
            tt[k][0] = t0 if tt[k][0] is None else min(tt[k][0], t0)
            tt[k][1] = t1 if tt[k][1] is None else max(tt[k][1], t1)
        elif kind == 'punct':
            pause[k] = (pause[k] or 0) + dur[j] * FRAME
    flat = [(p, st, w['func']) for ph in phrases for w in ph['words'] for p, st in w['phones']]
    wordfinal, phrasefinal = set(), set()
    k = 0
    for ph in phrases:
        for w in ph['words']:
            k += len(w['phones'])
            wordfinal.add(k - 1)
        phrasefinal.add(k - 1)
    # Silence in a word-final segment (the longest run of N under SIL_N, at least SIL_MIN) is a pause, not the segment:
    # moved to the phrase's pause, or, inside a phrase, a phrase break. Kokoro put the final silence into the last
    # phone (a 375 ms /k/ in "sock.") and paused after "twisted" inside a phrase.
    breaks = []
    for k in sorted(wordfinal):
        a_, b = tt[k]
        m = np.where((ft >= a_) & (ft < b))[0]
        n = run = 0
        for j in m:  # longest silent run: Kokoro puts a pause inside a final stop (closure, pause, release)
            run = run + 1 if N[j] < SIL_N else 0
            n = max(n, run)
        sil = n * F0_STEP - (CLOSURE if flat[k][0] in STOPS else 0)
        if sil < SIL_MIN:
            continue
        keep = max(MIN_SEG, (b - a_) - sil)
        cut = (b - a_) - keep
        tt[k][1] = a_ + keep
        if k in phrasefinal:
            pause[k] = (pause[k] or 0) + cut
        else:
            breaks.append(k)
            pause[k] = cut
    pause[nseg - 1] = None  # the last phrase's pause is trailing silence: keep the rule's
    segdur = [round(max(MIN_SEG, b - a_), 4) for a_, b in tt]
    # Voiced: over VOICED_HZ and over 0.6 x the sentence's voiced median (drops the onset and offset edge frames).
    med = np.median(F0[F0 > VOICED_HZ]) if (F0 > VOICED_HZ).any() else 0
    hz = np.where(F0 > max(VOICED_HZ, 0.6 * med), F0, 0.0)
    vowel_db, vowel_rule = [None] * nseg, [None] * nseg
    vn = {}
    for k, (p, st, fn) in enumerate(flat):
        if p in VOWEL or p in ('AH', 'ER'):
            vowel_rule[k] = [st, fn]
            m = (ft >= tt[k][0]) & (ft < tt[k][1])
            if m.any():
                vn[k] = float(N[m].mean())
    top = float(np.mean(sorted(vn.values())[-3:])) if vn else 0.0
    for k, v in vn.items():
        vowel_db[k] = round(10 / np.log(10) * (v - top), 2)   # N is ln(mel power norm): dB = 4.34 N
    return {'phones': [p for p, _, _ in flat], 'dur': segdur, 'pause': [None if x is None else round(float(x), 4) for x in pause],
            'breaks': breaks, 'f0': {'tt': [[round(float(x), 4) for x in t] for t in tt], 't': [round(float(x), 4) for x in ft],
                                     'hz': [round(float(x), 1) for x in hz]},
            'vowel_db': vowel_db, 'vowel_rule': vowel_rule}


if __name__ == '__main__':
    main()
